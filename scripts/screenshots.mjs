// Renders README screenshots from the plugin's own key renderer, using sample data: npm run screenshots
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { counterKey, labelKey } from "../src/render.js";
import { quotaColor } from "../src/quota.js";

const out = resolve("docs/screenshots");
mkdirSync(out, { recursive: true });

const edge = process.env.EDGE_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

const quota = (label, left, footer) => counterKey({ label, value: `${left}%`, accent: quotaColor(left), progress: left, footer });
const keys = {
	kickoff: labelKey({ label: "Kickoff", sub: "start my day", accent: "#a371f7" }),
	copilot: labelKey({ label: "Copilot", sub: "launch", accent: "#a371f7" }),
	claude: labelKey({ label: "Claude", sub: "launch", accent: "#d97757" }),
	vscode: labelKey({ label: "_GITHUB_", sub: "vs code", accent: "#3794ff" }),
	terminal: labelKey({ label: "_GITHUB_", sub: "terminal", accent: "#3fb950" }),
	reviews: counterKey({ label: "Reviews", value: 7, accent: "#f0b72f", footer: "09:24" }),
	mine: counterKey({ label: "My PRs", value: 4, accent: "#3794ff", footer: "09:24" }),
	failing: counterKey({ label: "CI fails", value: 0, accent: "#3fb950", footer: "all clear" }),
	issues: counterKey({ label: "Issues", value: 12, accent: "#3fb950", footer: "09:24" }),
	inbox: counterKey({ label: "Inbox", value: "23", accent: "#a371f7", footer: "09:24" }),
	qCopilot: quota("Copilot", 81, "Premium · 24d"),
	qCodex: quota("Codex", 46, "5h · 3h"),
	qClaude: quota("Claude", 14, "5h · 52m"),
	copilotCli: labelKey({ label: "_GITHUB_", sub: "> copilot", accent: "#3fb950" }),
	dashboard: labelKey({ label: "GitHub", sub: "open", accent: "#f0b72f" }),
	login: counterKey({ label: "Claude", value: "login", accent: "#f85149", footer: "login expired" }),
	error: counterKey({ label: "Reviews", value: "!", accent: "#f85149", footer: "gh auth?" }),
	busy: counterKey({ label: "My PRs", value: 128, accent: "#3794ff", footer: "09:24" }),
};

const css = `
* { box-sizing: border-box; margin: 0; }
body { background: #010409; font-family: "Segoe UI", system-ui, sans-serif; color: #f5f7fa; display: grid; place-items: center; height: 100vh; }
.deck { background: linear-gradient(160deg, #1b1f27, #0d1015); border-radius: 44px; padding: 44px; box-shadow: 0 40px 90px #000c, inset 0 1px 0 #ffffff14; }
.grid { display: grid; grid-template-columns: repeat(5, 144px); gap: 26px; }
.key { width: 144px; height: 144px; border-radius: 18px; overflow: hidden; box-shadow: 0 0 0 2px #000, 0 6px 14px #0009; }
.key img { width: 100%; height: 100%; display: block; }
.caption { margin-top: 28px; text-align: center; color: #8b949e; font-size: 15px; letter-spacing: .4px; }
.row { display: flex; gap: 26px; }
.item { text-align: center; }
.item p { margin-top: 14px; color: #8b949e; font-size: 15px; }
h1 { font-size: 64px; letter-spacing: -2px; } h1 span { color: #a371f7; }
.hero { display: flex; align-items: center; gap: 70px; }
.hero p { color: #8b949e; font-size: 24px; margin-top: 14px; max-width: 460px; line-height: 1.4; }
`;

const key = (src) => `<div class="key"><img src="${src}"></div>`;
const deck = (order, caption) =>
	`<div class="deck"><div class="grid">${order.map((k) => key(keys[k])).join("")}</div>${caption ? `<p class="caption">${caption}</p>` : ""}</div>`;
const layout = ["kickoff", "copilot", "claude", "vscode", "terminal", "reviews", "mine", "failing", "issues", "inbox", "qCopilot", "qCodex", "qClaude", "copilotCli", "dashboard"];

const shots = {
	"deck.png": { size: [1100, 720], body: deck(layout, "Default AgentDeck profile on a 15-key Stream Deck · sample data") },
	"hero.png": {
		size: [1600, 760],
		body: `<div class="hero"><div><h1>Agent<span>Deck</span></h1><p>Your AI engineer cockpit for the Elgato Stream Deck. Launch agents, watch your GitHub dailies, never get surprised by a quota.</p></div>${deck(layout)}</div>`,
	},
	"quota.png": {
		size: [900, 340],
		body: `<div class="row">${[
			["qCopilot", "Plenty left"],
			["qCodex", "Getting close"],
			["qClaude", "Low quota"],
			["login", "Needs sign-in"],
		]
			.map(([k, t]) => `<div class="item">${key(keys[k])}<p>${t}</p></div>`)
			.join("")}</div>`,
	},
	"monitor.png": {
		size: [1060, 340],
		body: `<div class="row">${[
			["reviews", "Needs attention"],
			["failing", "All clear"],
			["busy", "Big numbers fit"],
			["inbox", "Notifications"],
			["error", "gh not signed in"],
		]
			.map(([k, t]) => `<div class="item">${key(keys[k])}<p>${t}</p></div>`)
			.join("")}</div>`,
	},
};

for (const [name, { size, body }] of Object.entries(shots)) {
	const html = resolve(out, `${name}.html`);
	writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`);
	execFileSync(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${size.join(",")}`, `--screenshot=${resolve(out, name)}`, `file:///${html.replace(/\\/g, "/")}`], { stdio: "ignore" });
	rmSync(html);
	console.log(`docs/screenshots/${name}`);
}
