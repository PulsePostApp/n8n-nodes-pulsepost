# Ready-to-Import n8n Workflow Templates for PulsePost

Drop-in JSON workflows built for [`n8n-nodes-pulsepost`](https://www.npmjs.com/package/n8n-nodes-pulsepost) and [PulsePost](https://nindzia.com) (18 live social networks + TikTok beta, 14-day free trial).

## How to Import

1. Install `n8n-nodes-pulsepost` in n8n (**Settings → Community Nodes → Install**).
2. Download any template JSON below (click the file → **Raw** → Save).
3. In n8n open a new workflow → **⋯ Menu → Import from File** and select the JSON file.
4. Attach your **PulsePost API** credential (from **Settings → Public API** at [nindzia.com](https://nindzia.com)), pick your connected channels, and activate.

## Templates

| # | Template | Trigger → Flow | File |
|---|---|---|---|
| 1 | **RSS Feed to Multi-Network Scheduled Cross-Post** | RSS Feed Trigger → Format Social Post → PulsePost (`post:create`, `schedule`) | [`01-rss-to-multi-social.json`](./01-rss-to-multi-social.json) |
| 2 | **GitHub Release to Multi-Channel Announcement** | GitHub Release Webhook → Filter Published Releases → Build Announcement & Thread → PulsePost (`post:create`, `now`) | [`02-github-release-to-social.json`](./02-github-release-to-social.json) |
| 3 | **Google Sheets Content Calendar to Scheduler** | Schedule Trigger (15m) → Read `Ready` Rows → Validate → PulsePost (`post:create`, `schedule`) → Mark `Scheduled` | [`03-google-sheets-content-calendar.json`](./03-google-sheets-content-calendar.json) |

## Need Remote MCP Instead of Polling?

Connect Claude, Cursor, Windsurf, or n8n AI Agents directly to PulsePost's hosted Remote MCP server:

- **Streamable HTTP MCP:** `https://nindzia.com/mcp` (or `https://nindzia.com/api/mcp`)
- **OAuth 2.1 Claude Connector:** https://nindzia.com/mcp-oauth-claude
- **Developer Docs & Playground:** https://nindzia.com/developers
