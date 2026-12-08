// Writes a new "AgentDeck" Stream Deck profile (15-key layout) next to existing ones.
// Stream Deck must be closed while this runs; existing profiles are never modified.
import { randomUUID } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] || join(process.env.APPDATA, "Elgato", "StreamDeck", "ProfilesV3");
const projects = "C:\\_GITHUB_";

for (const dir of readdirSync(root)) {
	const manifest = join(root, dir, "manifest.json");
	if (existsSync(manifest) && JSON.parse(readFileSync(manifest, "utf8")).Name === "AgentDeck") {
		console.log(`AgentDeck profile already exists (${dir}); nothing to do.`);
		process.exit(0);
	}
}

// Reuse the device identity of an existing profile so the new profile lands on the same deck.
const existing = readdirSync(root).map((d) => join(root, d, "manifest.json")).find(existsSync);
const device = existing ? JSON.parse(readFileSync(existing, "utf8")).Device : { Model: "20GAA9902", UUID: "" };

const key = (uuid, name, settings = {}) => ({
	ActionID: randomUUID(),
	LinkedTitle: true,
	Name: name,
	Resources: null,
	Settings: settings,
	State: 0,
	States: [{}],
	UUID: `com.kasuken.agentdeck.${uuid}`,
});

// "column,row" on a 5x3 Stream Deck
const layout = {
	"0,0": key("kickoff", "Daily Kickoff", { folder: projects }),
	"1,0": key("launch-app", "Launch App", { app: "github-copilot" }),
	"2,0": key("launch-app", "Launch App", { app: "claude" }),
	"3,0": key("open-project", "Open Project", { folder: projects, editor: "code" }),
	"4,0": key("terminal", "Project Terminal", { folder: projects }),
	"0,1": key("github-monitor", "GitHub Monitor", { kind: "review", interval: 5 }),
	"1,1": key("github-monitor", "GitHub Monitor", { kind: "mine", interval: 5 }),
	"2,1": key("github-monitor", "GitHub Monitor", { kind: "failing", interval: 5 }),
	"3,1": key("github-monitor", "GitHub Monitor", { kind: "assigned", interval: 15 }),
	"4,1": key("github-monitor", "GitHub Monitor", { kind: "notifications", interval: 5 }),
	"0,2": key("ai-quota", "AI Quota", { provider: "copilot", interval: 10 }),
	"1,2": key("ai-quota", "AI Quota", { provider: "codex", interval: 5 }),
	"2,2": key("ai-quota", "AI Quota", { provider: "claude", interval: 5 }),
	"3,2": key("terminal", "Project Terminal", { folder: projects, startup: "copilot" }),
	"4,2": key("dashboard", "Open Dashboard", { label: "GitHub", url: "https://github.com/dashboard" }),
};

const profileId = randomUUID().toUpperCase();
const mainPage = randomUUID();
const defaultPage = randomUUID();
const profileDir = join(root, `${profileId}.sdProfile`);

const writePage = (id, actions) => {
	const dir = join(profileDir, "Profiles", id.toUpperCase());
	mkdirSync(join(dir, "Images"), { recursive: true });
	writeFileSync(join(dir, "manifest.json"), JSON.stringify({ Controllers: [{ Actions: actions, Type: "Keypad" }], Icon: "", Name: "" }));
};

mkdirSync(join(profileDir, "Images"), { recursive: true });
writePage(mainPage, layout);
writePage(defaultPage, null);
writeFileSync(
	join(profileDir, "manifest.json"),
	JSON.stringify({ Device: device, Name: "AgentDeck", Pages: { Current: mainPage, Default: defaultPage, Pages: [mainPage] }, Version: "3.0" }),
);
console.log(`Created AgentDeck profile: ${profileDir}`);
