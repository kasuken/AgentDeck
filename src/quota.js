// Quota sources ported from kasuken/vscode-aiquota: reuse the CLI logins already on this machine.
import { readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { gh } from "./system.js";

export const PROVIDERS = {
	copilot: { name: "Copilot", url: "https://github.com/settings/copilot/features" },
	claude: { name: "Claude", url: "https://claude.ai/settings/usage" },
	codex: { name: "Codex", url: "https://chatgpt.com/codex/settings/usage" },
};

export class QuotaError extends Error {
	constructor(message, state = "error") {
		super(message);
		this.state = state;
	}
}

const ALLOWED_HOSTS = new Set(["api.github.com", "api.anthropic.com", "chatgpt.com"]);

async function request(url, token, headers = {}) {
	const target = new URL(url);
	if (target.protocol !== "https:" || !ALLOWED_HOSTS.has(target.hostname)) throw new QuotaError("Unrecognized endpoint");
	const response = await fetch(url, {
		redirect: "error",
		signal: AbortSignal.timeout(15000),
		headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "User-Agent": "AgentDeck-StreamDeck", ...headers },
	});
	if (response.status === 401 || response.status === 403) throw new QuotaError("Login rejected", "auth");
	if (!response.ok) throw new QuotaError(`HTTP ${response.status}`);
	return response.json();
}

async function readJson(file) {
	try {
		return JSON.parse(await readFile(file, "utf8"));
	} catch (error) {
		if (error.code === "ENOENT") throw new QuotaError("Not signed in", "auth");
		throw error;
	}
}

const toMs = (value) => {
	if (value === undefined || value === null || value === "") return undefined;
	if (typeof value === "number") return value < 1e12 ? value * 1000 : value;
	const parsed = Date.parse(value);
	return Number.isNaN(parsed) ? undefined : parsed;
};

const windowLabel = (seconds) => (seconds >= 6 * 86400 ? "7d" : seconds >= 86400 ? `${Math.round(seconds / 86400)}d` : `${Math.round(seconds / 3600)}h`);

function window(label, usedPercent, resetsAt) {
	const used = Number(usedPercent);
	if (!Number.isFinite(used)) return undefined;
	return { label, left: Math.max(0, Math.min(100, Math.round(100 - used))), resetsAt: toMs(resetsAt) };
}

async function copilot() {
	const token = process.env.GH_TOKEN || (await gh(["auth", "token", "-h", "github.com"]));
	const data = await request("https://api.github.com/copilot_internal/user", token);
	if (data.access_type_sku === "no_access") throw new QuotaError("No Copilot plan", "auth");
	const reset = data.quota_reset_date_utc || data.quota_reset_date;
	const windows = ["premium_interactions", "chat"]
		.filter((key) => data.quota_snapshots?.[key] && data.quota_snapshots[key].unlimited !== true)
		.map((key) => window(key === "chat" ? "Chat" : "Premium", 100 - Number(data.quota_snapshots[key].percent_remaining), reset));
	return windows.filter(Boolean);
}

// Same OAuth client Claude Code uses; refresh tokens rotate, so the new pair is written back for Claude Code to keep using.
const CLAUDE_TOKEN_URL = "https://platform.claude.com/v1/oauth/token";
const CLAUDE_CLIENT_ID = "9d1c250a-e61b-44d9-88ed-5944d1962f5e";
let claudeRefresh;

async function refreshClaude(file, oauth) {
	if (!oauth.refreshToken) throw new QuotaError("Login expired", "auth");
	const body = { grant_type: "refresh_token", refresh_token: oauth.refreshToken, client_id: CLAUDE_CLIENT_ID };
	if (Array.isArray(oauth.scopes) && oauth.scopes.length) body.scope = oauth.scopes.join(" ");
	const response = await fetch(CLAUDE_TOKEN_URL, {
		method: "POST",
		redirect: "error",
		signal: AbortSignal.timeout(15000),
		headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "AgentDeck-StreamDeck" },
		body: JSON.stringify(body),
	});
	if (response.status === 400 || response.status === 401) throw new QuotaError("Login expired", "auth");
	if (!response.ok) throw new QuotaError(`Refresh HTTP ${response.status}`);
	const data = await response.json();
	if (!data.access_token || !Number.isFinite(data.expires_in)) throw new QuotaError("Refresh failed");

	const current = await readJson(file);
	if (current.claudeAiOauth?.refreshToken !== oauth.refreshToken) return current.claudeAiOauth; // Claude Code refreshed meanwhile
	const next = {
		...current.claudeAiOauth,
		accessToken: data.access_token,
		refreshToken: data.refresh_token || oauth.refreshToken,
		expiresAt: Date.now() + data.expires_in * 1000,
		...(Number.isFinite(data.refresh_token_expires_in) && { refreshTokenExpiresAt: Date.now() + data.refresh_token_expires_in * 1000 }),
		...(typeof data.scope === "string" && data.scope && { scopes: data.scope.split(" ") }),
	};
	const temp = `${file}.agentdeck.tmp`;
	await writeFile(temp, JSON.stringify({ ...current, claudeAiOauth: next }), { encoding: "utf8", mode: 0o600 });
	await rename(temp, file);
	return next;
}

async function claude() {
	const dir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
	const file = join(dir, ".credentials.json");
	let oauth = (await readJson(file)).claudeAiOauth;
	if (!oauth?.accessToken) throw new QuotaError("Not signed in", "auth");
	const refresh = () => (claudeRefresh ??= refreshClaude(file, oauth).finally(() => (claudeRefresh = undefined)));
	if (oauth.expiresAt && oauth.expiresAt <= Date.now() + 60_000) oauth = await refresh();
	const usage = (token) => request("https://api.anthropic.com/api/oauth/usage", token, { "anthropic-beta": "oauth-2025-04-20" });
	let data;
	try {
		data = await usage(oauth.accessToken);
	} catch (error) {
		if (error.state !== "auth") throw error;
		oauth = await refresh();
		data = await usage(oauth.accessToken);
	}
	return [window("5h", data.five_hour?.utilization, data.five_hour?.resets_at), window("7d", data.seven_day?.utilization, data.seven_day?.resets_at)].filter(Boolean);
}

async function codex() {
	const dir = process.env.CODEX_HOME || join(homedir(), ".codex");
	const auth = await readJson(join(dir, "auth.json"));
	if (auth.auth_mode && auth.auth_mode !== "chatgpt") throw new QuotaError("API key mode", "auth");
	const token = auth.tokens?.access_token;
	if (!token) throw new QuotaError("Not signed in", "auth");
	const data = await request("https://chatgpt.com/backend-api/wham/usage", token, auth.tokens.account_id ? { "ChatGPT-Account-Id": auth.tokens.account_id } : {});
	return ["primary_window", "secondary_window"]
		.map((key) => data.rate_limit?.[key])
		.filter(Boolean)
		.map((w) => window(windowLabel(w.limit_window_seconds), w.used_percent, w.reset_at))
		.filter(Boolean);
}

const FETCHERS = { copilot, claude, codex };

export async function fetchQuota(provider) {
	const fetcher = FETCHERS[provider];
	if (!fetcher) throw new QuotaError(`Unknown provider ${provider}`);
	const windows = await fetcher();
	if (!windows.length) throw new QuotaError("No quota data");
	return windows;
}

export function formatReset(resetsAt, now = Date.now()) {
	if (!resetsAt) return "";
	const minutes = Math.max(0, Math.round((resetsAt - now) / 60000));
	if (minutes < 60) return `${minutes}m`;
	if (minutes < 48 * 60) return `${Math.round(minutes / 60)}h`;
	return `${Math.round(minutes / 1440)}d`;
}

export const quotaColor = (left) => (left > 50 ? "#3fb950" : left > 20 ? "#f0b72f" : "#f85149");
