import streamDeck, { SingletonAction } from "@elgato/streamdeck";
import path from "node:path";
import { APPS, DEFAULT_PROJECT, gh, launchApp, openInEditor, openTerminal, openUrl, runCommand } from "./system.js";
import { counterKey, labelKey } from "./render.js";
import { fetchQuota, formatReset, PROVIDERS, quotaColor } from "./quota.js";

const ACCENT = {
	"github-copilot": "#a371f7",
	claude: "#d97757",
	vscode: "#3794ff",
	"vscode-insiders": "#24bfa5",
	terminal: "#3fb950",
	custom: "#f0b72f",
};

const log = streamDeck.logger;

async function guarded(ev, work) {
	try {
		await work();
		await ev.action.showOk();
	} catch (error) {
		log.error(error);
		await ev.action.showAlert();
	}
}

class LaunchApp extends SingletonAction {
	manifestId = "com.kasuken.agentdeck.launch-app";

	async render(action, settings) {
		const app = settings.app ?? "github-copilot";
		const label = app === "custom" ? settings.label || "Run" : APPS[app]?.name ?? app;
		await action.setImage(labelKey({ label, sub: app === "custom" ? "command" : "launch", accent: ACCENT[app] ?? ACCENT.custom }));
	}

	onWillAppear(ev) {
		return this.render(ev.action, ev.payload.settings);
	}

	onDidReceiveSettings(ev) {
		return this.render(ev.action, ev.payload.settings);
	}

	onKeyDown(ev) {
		const { app = "github-copilot", command = "" } = ev.payload.settings;
		return guarded(ev, () => {
			if (app !== "custom") return launchApp(app);
			if (!command.trim()) throw new Error("No custom command configured");
			return runCommand(command);
		});
	}
}

class OpenProject extends SingletonAction {
	manifestId = "com.kasuken.agentdeck.open-project";

	async render(action, settings) {
		const folder = settings.folder || DEFAULT_PROJECT;
		const editor = settings.editor ?? "code";
		const sub = editor === "explorer" ? "explorer" : editor === "code-insiders" ? "insiders" : "vs code";
		await action.setImage(labelKey({ label: path.basename(folder) || folder, sub, accent: ACCENT.vscode }));
	}

	onWillAppear(ev) {
		return this.render(ev.action, ev.payload.settings);
	}

	onDidReceiveSettings(ev) {
		return this.render(ev.action, ev.payload.settings);
	}

	onKeyDown(ev) {
		const { folder, editor } = ev.payload.settings;
		return guarded(ev, () => openInEditor(folder, editor));
	}
}

class ProjectTerminal extends SingletonAction {
	manifestId = "com.kasuken.agentdeck.terminal";

	async render(action, settings) {
		const folder = settings.folder || DEFAULT_PROJECT;
		const startup = (settings.startup || "").trim();
		await action.setImage(labelKey({ label: path.basename(folder) || folder, sub: startup ? `> ${startup.split(" ")[0]}` : "terminal", accent: ACCENT.terminal }));
	}

	onWillAppear(ev) {
		return this.render(ev.action, ev.payload.settings);
	}

	onDidReceiveSettings(ev) {
		return this.render(ev.action, ev.payload.settings);
	}

	onKeyDown(ev) {
		const { folder, startup = "" } = ev.payload.settings;
		return guarded(ev, () => openTerminal(folder, startup));
	}
}

class OpenDashboard extends SingletonAction {
	manifestId = "com.kasuken.agentdeck.dashboard";

	async render(action, settings) {
		await action.setImage(labelKey({ label: settings.label || "Dashboard", sub: "open", accent: "#f0b72f" }));
	}

	onWillAppear(ev) {
		return this.render(ev.action, ev.payload.settings);
	}

	onDidReceiveSettings(ev) {
		return this.render(ev.action, ev.payload.settings);
	}

	onKeyDown(ev) {
		const url = ev.payload.settings.url || "https://github.com/pulls/review-requested";
		return guarded(ev, () => openUrl(url));
	}
}

class DailyKickoff extends SingletonAction {
	manifestId = "com.kasuken.agentdeck.kickoff";

	onWillAppear(ev) {
		return ev.action.setImage(labelKey({ label: "Kickoff", sub: "start my day", accent: ACCENT["github-copilot"] }));
	}

	onKeyDown(ev) {
		const s = { copilot: true, claude: false, vscode: true, terminal: true, dashboard: true, ...ev.payload.settings };
		return guarded(ev, async () => {
			const steps = [];
			if (s.copilot) steps.push(launchApp("github-copilot"));
			if (s.claude) steps.push(launchApp("claude"));
			if (s.vscode) steps.push(openInEditor(s.folder));
			if (s.terminal) steps.push(openTerminal(s.folder));
			if (s.dashboard) steps.push(openUrl(s.url || "https://github.com/pulls/review-requested"));
			const results = await Promise.allSettled(steps);
			const failed = results.filter((r) => r.status === "rejected");
			if (failed.length) throw new Error(failed.map((r) => r.reason.message).join("; "));
		});
	}
}

const MONITORS = {
	review: { label: "Reviews", q: "is:pr is:open review-requested:@me archived:false", url: "https://github.com/pulls/review-requested", accent: "#f0b72f" },
	mine: { label: "My PRs", q: "is:pr is:open author:@me archived:false", url: "https://github.com/pulls", accent: "#3794ff" },
	failing: { label: "CI fails", q: "is:pr is:open author:@me archived:false status:failure", url: "https://github.com/pulls?q=is%3Apr+is%3Aopen+author%3A%40me+status%3Afailure", accent: "#f85149" },
	assigned: { label: "Issues", q: "is:issue is:open assignee:@me archived:false", url: "https://github.com/issues/assigned", accent: "#3fb950" },
	notifications: { label: "Inbox", url: "https://github.com/notifications", accent: "#a371f7" },
};

export async function countFor(kind) {
	const monitor = MONITORS[kind] ?? MONITORS.review;
	if (kind === "notifications") {
		const n = Number(await gh(["api", "notifications?per_page=50", "--jq", "length"]));
		return n >= 50 ? "50+" : n;
	}
	return Number(await gh(["api", "-X", "GET", "search/issues", "-f", `q=${monitor.q}`, "-f", "per_page=1", "--jq", ".total_count"]));
}

class GitHubMonitor extends SingletonAction {
	manifestId = "com.kasuken.agentdeck.github-monitor";
	timers = new Map();

	async refresh(action, settings) {
		const kind = settings.kind ?? "review";
		const monitor = MONITORS[kind] ?? MONITORS.review;
		try {
			const count = await countFor(kind);
			const quiet = count === 0;
			const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
			await action.setImage(counterKey({ label: monitor.label, value: count, accent: quiet ? "#3fb950" : monitor.accent, footer: quiet ? "all clear" : time }));
		} catch (error) {
			log.error(`GitHub monitor (${kind}) failed: ${error.message}`);
			await action.setImage(counterKey({ label: monitor.label, value: "!", accent: "#f85149", footer: "gh auth?" }));
		}
	}

	schedule(action, settings) {
		clearInterval(this.timers.get(action.id));
		const minutes = Math.max(1, Number(settings.interval) || 5);
		this.timers.set(action.id, setInterval(() => this.refresh(action, settings), minutes * 60_000));
		return this.refresh(action, settings);
	}

	onWillAppear(ev) {
		return this.schedule(ev.action, ev.payload.settings);
	}

	onDidReceiveSettings(ev) {
		return this.schedule(ev.action, ev.payload.settings);
	}

	onWillDisappear(ev) {
		clearInterval(this.timers.get(ev.action.id));
		this.timers.delete(ev.action.id);
	}

	async onKeyDown(ev) {
		const monitor = MONITORS[ev.payload.settings.kind] ?? MONITORS.review;
		await guarded(ev, () => openUrl(monitor.url));
		await this.refresh(ev.action, ev.payload.settings);
	}
}

class AiQuota extends SingletonAction {
	manifestId = "com.kasuken.agentdeck.ai-quota";
	timers = new Map();
	cache = new Map();

	draw(action, settings) {
		const provider = PROVIDERS[settings.provider] ? settings.provider : "copilot";
		const name = PROVIDERS[provider].name;
		const entry = this.cache.get(action.id);
		if (!entry) return action.setImage(counterKey({ label: name, value: "…", accent: "#8b949e" }));
		if (entry.error) {
			const auth = entry.error.state === "auth";
			return action.setImage(counterKey({ label: name, value: auth ? "login" : "!", accent: "#f85149", footer: auth ? entry.error.message.toLowerCase() : "retrying" }));
		}
		const w = entry.windows[entry.index % entry.windows.length];
		const reset = formatReset(w.resetsAt);
		return action.setImage(counterKey({ label: name, value: `${w.left}%`, accent: quotaColor(w.left), progress: w.left, footer: reset ? `${w.label} · ${reset}` : w.label }));
	}

	async refresh(action, settings) {
		const provider = PROVIDERS[settings.provider] ? settings.provider : "copilot";
		const previous = this.cache.get(action.id);
		try {
			const windows = await fetchQuota(provider);
			this.cache.set(action.id, { windows, index: previous?.windows ? previous.index : 0 });
		} catch (error) {
			log.warn(`AI quota (${provider}) failed: ${error.message}`);
			// Keep showing the last good values on transient errors; only surface auth problems or a first failure.
			if (!previous?.windows || error.state === "auth") this.cache.set(action.id, { error });
		}
		await this.draw(action, settings);
	}

	schedule(action, settings) {
		clearInterval(this.timers.get(action.id));
		const minutes = Math.max(1, Number(settings.interval) || 5);
		this.timers.set(action.id, setInterval(() => this.refresh(action, settings), minutes * 60_000));
		return this.refresh(action, settings);
	}

	onWillAppear(ev) {
		return this.schedule(ev.action, ev.payload.settings);
	}

	onDidReceiveSettings(ev) {
		this.cache.delete(ev.action.id);
		return this.schedule(ev.action, ev.payload.settings);
	}

	onWillDisappear(ev) {
		clearInterval(this.timers.get(ev.action.id));
		this.timers.delete(ev.action.id);
		this.cache.delete(ev.action.id);
	}

	async onKeyDown(ev) {
		const entry = this.cache.get(ev.action.id);
		if (entry?.windows?.length > 1) {
			entry.index = (entry.index + 1) % entry.windows.length;
			await this.draw(ev.action, ev.payload.settings);
		}
		await this.refresh(ev.action, ev.payload.settings);
	}
}

if (process.env.AGENTDECK_NO_CONNECT !== "1") {
	streamDeck.logger.setLevel("info");
	for (const ActionType of [LaunchApp, OpenProject, ProjectTerminal, OpenDashboard, DailyKickoff, GitHubMonitor, AiQuota]) {
		streamDeck.actions.registerAction(new ActionType());
	}
	streamDeck.connect();
}
