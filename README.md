# AgentDeck

An AI engineer cockpit for the Elgato Stream Deck: launch your agents and tools, and keep your GitHub dailies and AI quotas in sight.

## Actions

| Action | What it does |
| --- | --- |
| **Daily Kickoff** | One press: GitHub Copilot app, VS Code + terminal in a project, and your review queue (each step toggleable). |
| **Launch App** | GitHub Copilot app, Claude, VS Code (or Insiders), Windows Terminal, or a custom command. |
| **Open Project** | Opens a repository folder in VS Code, Insiders or File Explorer. |
| **Project Terminal** | Windows Terminal tab in a folder, optionally running `copilot`, `claude`, `git status` or `dotnet watch`. |
| **Open Dashboard** | Opens any http(s) URL. |
| **GitHub Monitor** | Live count of PRs awaiting your review, your open PRs, your PRs with failing CI, assigned issues, or unread notifications. Press to open the list. Uses `gh`. |
| **AI Quota** | Remaining GitHub Copilot, Claude or Codex quota with reset time (ported from [vscode-aiquota](https://github.com/kasuken/vscode-aiquota)). Press to cycle quota windows and refresh. Uses your existing `gh`, Claude Code and Codex CLI logins. |

Keys render as dark, high-contrast tiles: green when clear, amber when attention is needed, red on errors or low quota.

## Default profile (15-key Stream Deck)

| | | | | |
| --- | --- | --- | --- | --- |
| Kickoff | Copilot app | Claude | VS Code | Terminal |
| Reviews | My PRs | CI fails | Issues | Inbox |
| Copilot quota | Codex quota | Claude quota | Copilot CLI | GitHub |

## Development

Requires Node.js 24, Stream Deck 7.1+, and an authenticated `gh` CLI.

```powershell
npm install
npm run build      # bundle src/ into com.kasuken.agentdeck.sdPlugin/bin
npm run smoke      # query GitHub and quota sources without Stream Deck
npm run validate   # validate the plugin manifest
npm run link       # install into Stream Deck (symlink)
npm run restart    # reload the plugin after a build
npm run profile    # add the AgentDeck profile (close Stream Deck first)
npm run pack       # create dist/com.kasuken.agentdeck.streamDeckPlugin
```

Plugin logs: `com.kasuken.agentdeck.sdPlugin/logs`.

## Troubleshooting

- **`!` / `gh auth?` on a GitHub key**: run `gh auth status`.
- **`login` on a quota key**: open that provider's CLI (`claude`, `codex`) to refresh its login.
