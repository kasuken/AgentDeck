import { spawn, execFile } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export const DEFAULT_PROJECT = "C:\\_GITHUB_";

// Windows AppUserModelIDs, launched through shell:AppsFolder so Store/MSIX apps work too.
export const APPS = {
	"github-copilot": { name: "Copilot", aumid: "com.github.githubapp" },
	claude: { name: "Claude", aumid: "Claude_pzs8sxrjxfjjc!Claude" },
	vscode: { name: "VS Code", aumid: "Microsoft.VisualStudioCode" },
	"vscode-insiders": { name: "Insiders", aumid: "Microsoft.VisualStudioCodeInsiders" },
	terminal: { name: "Terminal", aumid: "Microsoft.WindowsTerminal_8wekyb3d8bbwe!App" },
};

function detached(file, args, options = {}) {
	return new Promise((resolve, reject) => {
		const child = spawn(file, args, { detached: true, stdio: "ignore", windowsHide: true, ...options });
		child.once("error", reject);
		child.once("spawn", () => {
			child.unref();
			resolve();
		});
	});
}

export function launchApp(key) {
	const app = APPS[key];
	if (!app) throw new Error(`Unknown app: ${key}`);
	return detached("explorer.exe", [`shell:AppsFolder\\${app.aumid}`]);
}

export function runCommand(command) {
	return detached("cmd.exe", ["/d", "/c", `start "" ${command}`], { windowsVerbatimArguments: true });
}

export function openUrl(url) {
	if (!/^https?:\/\//i.test(url)) throw new Error(`Not an http(s) URL: ${url}`);
	return detached("explorer.exe", [url]);
}

export function resolveFolder(folder) {
	const resolved = path.resolve(folder || DEFAULT_PROJECT);
	if (!existsSync(resolved)) throw new Error(`Folder not found: ${resolved}`);
	return resolved;
}

export function openInEditor(folder, editor = "code") {
	const dir = resolveFolder(folder);
	if (editor === "explorer") return detached("explorer.exe", [dir]);
	const cli = editor === "code-insiders" ? "code-insiders" : "code";
	return detached("cmd.exe", ["/d", "/s", "/c", `"${cli} "${dir}""`], { windowsVerbatimArguments: true });
}

export function openTerminal(folder, startup = "") {
	const dir = resolveFolder(folder);
	const args = ["-w", "0", "new-tab", "-d", dir, "--title", path.basename(dir)];
	if (startup.trim()) args.push("pwsh", "-NoExit", "-Command", startup.trim());
	return detached("wt.exe", args);
}

export function gh(args, timeout = 20000) {
	return new Promise((resolve, reject) => {
		execFile("gh", args, { windowsHide: true, timeout }, (error, stdout, stderr) => {
			if (error) reject(new Error((stderr || error.message).trim()));
			else resolve(stdout.trim());
		});
	});
}
