<p align="center">
  <img src="docs/screenshots/hero.png" alt="AgentDeck on a 15-key Stream Deck: launch keys, live GitHub counters and AI quota gauges. Sample data." width="100%">
</p>

<h1 align="center">AgentDeck</h1>

<p align="center">
  <strong>Your AI engineer cockpit for the Elgato Stream Deck.</strong><br>
  Launch your agents in one press. Keep your GitHub dailies in sight. Never get surprised by an AI quota again.
</p>

<p align="center">
  <a href="https://github.com/kasuken/AgentDeck/releases/latest"><img src="https://img.shields.io/github/v/release/kasuken/AgentDeck?label=download&color=a371f7" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Stream%20Deck-7.1%2B-0b0d12" alt="Stream Deck 7.1+">
  <img src="https://img.shields.io/badge/platform-Windows-3794ff" alt="Windows">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/kasuken/AgentDeck?color=3fb950" alt="MIT license"></a>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#actions">Actions</a> ·
  <a href="#ai-quota">AI Quota</a> ·
  <a href="#github-monitor">GitHub Monitor</a> ·
  <a href="#development">Development</a>
</p>

---

## Why

An AI engineer's morning looks the same every day: open the Copilot app, open the repo, start a terminal with an agent, check which PRs wait for review, see whether CI broke overnight, and wonder how much Copilot, Claude and Codex quota is left before the next deep task.

AgentDeck turns that routine into physical keys. **Launch** keys do one thing instantly. **Live** keys refresh in the background and change colour when something needs you, so a glance at the deck replaces five browser tabs.

- **No API keys to paste.** Reuses the logins you already have: `gh`, Claude Code and Codex CLI.
- **No telemetry.** Data goes straight from your machine to GitHub, Anthropic or OpenAI, and nowhere else.
- **Designed for a glance.** High-contrast tiles with one number, one label and one status colour.

## Install

1. Download `com.kasuken.agentdeck.streamDeckPlugin` from the [latest release](https://github.com/kasuken/AgentDeck/releases/latest).
2. Double-click it. Stream Deck installs the plugin and the **AgentDeck** category appears in the actions list.
3. Drag actions onto your keys, or [add the ready-made profile](#ready-made-profile).

**Requirements:** Windows 10 or later, Stream Deck 7.1 or later, and the [GitHub CLI](https://cli.github.com/) signed in (`gh auth login`) for GitHub and Copilot keys.

## Actions

| | Action | What it does |
| --- | --- | --- |
| ▶ | **Daily Kickoff** | One press starts your day: GitHub Copilot app, VS Code and a terminal in your project, and your review queue. Each step can be switched off. |
| ⧉ | **Launch App** | GitHub Copilot app, Claude, VS Code, VS Code Insiders, Windows Terminal, or any custom command. |
| 📁 | **Open Project** | Opens a repository folder in VS Code, VS Code Insiders or File Explorer. The key shows the folder name. |
| `>_` | **Project Terminal** | A Windows Terminal tab in your repo, optionally starting `copilot`, `claude`, `git status` or `dotnet watch`. |
| ↗ | **Open Dashboard** | Any http(s) URL: your board, a release page, a status page. |
| 〰 | **GitHub Monitor** | A live counter for reviews, PRs, failing CI, issues or notifications. [Details](#github-monitor) |
| ◔ | **AI Quota** | Remaining GitHub Copilot, Claude or Codex quota with its reset time. [Details](#ai-quota) |

Every action is configured in the Stream Deck property inspector. Successful presses flash a check mark; failures flash an alert and are written to the plugin log.

## AI Quota

<p align="center">
  <img src="docs/screenshots/quota.png" alt="AI Quota keys: Copilot 81% left in green, Codex 46% in amber, Claude 14% in red, and a key asking to sign in. Sample data." width="760">
</p>

Know which agent you can use next before you hit the limit. Each key shows the **percentage left**, a **progress bar**, the **quota window** and the **time until reset**.

| Provider | Quota windows | Login it reuses |
| --- | --- | --- |
| GitHub Copilot | Premium requests and chat (unlimited pools are hidden) | `gh auth login` |
| Claude | 5-hour and 7-day | Claude Code (`~/.claude/.credentials.json`) |
| ChatGPT / Codex | 5-hour and weekly | Codex CLI with ChatGPT sign-in (`~/.codex/auth.json`) |

- **Green** above 50%, **amber** above 20%, **red** below.
- **Press** to cycle between windows (for example 5h → 7d) and refresh immediately.
- **Network hiccups** keep the last known value; only sign-in problems replace it with `login`.
- **Claude stays signed in** even if you mostly use the Claude desktop app: an expired Claude Code token is refreshed automatically, and the new token is written back so `claude` keeps working.
- `CLAUDE_CONFIG_DIR` and `CODEX_HOME` are respected.

The quota logic is ported from [AI Quota for VS Code](https://github.com/kasuken/vscode-aiquota). Credentials are read locally and sent only to their own provider over HTTPS; requests to any other host are refused.

## GitHub Monitor

<p align="center">
  <img src="docs/screenshots/monitor.png" alt="GitHub Monitor keys: 7 reviews, CI all clear, 128 PRs, 23 notifications, and an error key asking to check gh auth. Sample data." width="900">
</p>

| Watch | Query | Press opens |
| --- | --- | --- |
| Reviews | Open PRs requesting your review | Review requests |
| My PRs | Your open PRs | Your pull requests |
| CI fails | Your open PRs with failing checks | Filtered PR list |
| Issues | Open issues assigned to you | Assigned issues |
| Inbox | Unread notifications (shows `50+` above 50) | Notifications |

Counts refresh on a configurable interval (default 5 minutes) and whenever you press the key. A zero turns the key green with **all clear**; the footer shows the time of the last refresh.

## Ready-made profile

<p align="center">
  <img src="docs/screenshots/deck.png" alt="The default AgentDeck profile on a 15-key Stream Deck. Sample data." width="760">
</p>

| | | | | |
| --- | --- | --- | --- | --- |
| Daily Kickoff | Copilot app | Claude | VS Code | Terminal |
| Reviews | My PRs | CI fails | Issues | Inbox |
| Copilot quota | Codex quota | Claude quota | Terminal + `copilot` | GitHub dashboard |

To add it, close Stream Deck and run from a clone of this repository:

```powershell
npm run profile
```

It creates a new **AgentDeck** profile for your connected deck and never modifies existing profiles. Project keys point to `C:\_GITHUB_` by default; change the folder in each key's settings.

## Development

Requires Node.js 24 and Stream Deck 7.1+.

```powershell
git clone https://github.com/kasuken/AgentDeck
cd AgentDeck
npm install
npm run build      # bundle src/ into com.kasuken.agentdeck.sdPlugin/bin
npm run link       # install into Stream Deck as a symlink
npm run restart    # reload the plugin after each build
```

| Script | Purpose |
| --- | --- |
| `npm run smoke` | Query every GitHub and quota source from the terminal, without Stream Deck |
| `npm run validate` | Validate the plugin manifest with the Elgato CLI |
| `npm run screenshots` | Regenerate `docs/screenshots` from the real key renderer with sample data |
| `npm run profile` | Add the ready-made profile (close Stream Deck first) |
| `npm run pack` | Build `dist/com.kasuken.agentdeck.streamDeckPlugin` |

### Project layout

```text
src/
  plugin.js     actions and their lifecycles
  quota.js      Copilot, Claude and Codex quota clients
  render.js     SVG key tiles
  system.js     app, editor, terminal and gh helpers
com.kasuken.agentdeck.sdPlugin/
  manifest.json actions, icons and property inspectors
  ui/           property inspectors (sdpi-components)
scripts/        build, smoke test, screenshots, profile installer
```

Built on the official [`@elgato/streamdeck`](https://github.com/elgatosf/streamdeck) SDK and bundled with esbuild.

## Troubleshooting

| Key shows | Fix |
| --- | --- |
| `!` and `gh auth?` | Run `gh auth status`, then `gh auth login` if needed. |
| `login` on a quota key | The sign-in is missing, expired or revoked. Run `claude` or `codex` once and sign in again. |
| A launch key flashes an alert | Check the app is installed and the folder exists. Details are in the plugin log. |

Plugin logs: `%APPDATA%\Elgato\StreamDeck\Plugins\com.kasuken.agentdeck.sdPlugin\logs`.

## License

[MIT](LICENSE) © AgentDeck contributors. Screenshots use sample data. Not affiliated with Elgato, GitHub, Anthropic or OpenAI.
