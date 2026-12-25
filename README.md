# n8n-nodes-pulsepost

Official [PulsePost](https://nindzia.com) node for [n8n](https://n8n.io). Create drafts, schedule posts, or publish right away to all your connected social channels from any n8n workflow.

PulsePost is a social media scheduler: one calendar for X, Threads, Bluesky, Mastodon, YouTube, TikTok, Instagram, Facebook, Pinterest, Telegram, Discord, Slack, Twitch, Kick, Lemmy, Nostr, DEV, LINE, Viber and more.

## Installation

In n8n open **Settings → Community Nodes → Install** and enter `n8n-nodes-pulsepost`.
See the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

1. Sign in at [nindzia.com](https://nindzia.com) (14-day free trial).
2. Open **Settings → Public API** and copy your API key.
3. In n8n create a **PulsePost API** credential and paste the key. Keep the default base URL.

## Operations

| Resource | Operation | What it does |
|---|---|---|
| Post | Create | Draft, schedule or publish now on one or more channels. Optional media URLs, thread replies, tags and per-network settings. |
| Post | Get Many | Posts in a date range, optionally for one channel |
| Post | Delete | Delete an unpublished post by post ID or group ID |
| Channel | Get Many | Connected channels in the workspace |
| Channel | Find Free Slot | Next free time slot of a channel |
| Media | Upload From URL | Import an image or video into the media library |

**PulsePost Trigger** (polling) starts a workflow when a post is published or fails.

The node is also usable as a tool by the n8n AI Agent node.

## Example: RSS to drafts

`RSS Feed Trigger → PulsePost (Post: Create, Post Type: Draft, Content: {{$json.title}} {{$json.link}})`

Every new article lands in your PulsePost calendar as a draft for review.

## Ready-to-Import Workflow Templates

Import these ready-made JSON workflows directly in n8n (**⋯ Menu → Import from File**):

- [RSS Feed to Multi-Network Scheduled Cross-Post](./templates/01-rss-to-multi-social.json) — Poll any RSS feed, format the post, and schedule across multiple channels.
- [GitHub Release to Multi-Channel Announcement](./templates/02-github-release-to-social.json) — Turn published GitHub Releases into instant multi-network announcements with changelog thread replies.
- [Google Sheets Content Calendar to Scheduler](./templates/03-google-sheets-content-calendar.json) — Read `Ready` rows on a 15-minute schedule, queue them in PulsePost, and write back `Scheduled` + post ID.

See [`templates/README.md`](./templates/README.md) for setup notes.

## Per-network settings

Some networks need extra fields. Pass them in **Provider Settings (JSON)**, for example `{"title":"My video","type":"public"}` for YouTube. See the API docs at https://nindzia.com/connect/n8n.

### Servers

Works with both PulsePost API generations. The server is picked from your key automatically (keys starting with `pp_` use the current platform). You can override the base URL in the credential.

## Compatibility

Tested with n8n 1.x and 2.x. No runtime dependencies.

## Developer Resources

- **Interactive API & MCP Playground:** https://nindzia.com/developers
- **Remote MCP Docs (Claude, Cursor, Windsurf):** https://nindzia.com/docs/mcp
- **OpenAPI 3.1 Spec:** https://nindzia.com/openapi.json
- **n8n Automation Guide (DEV.to):** https://dev.to/pulsepost/automate-19-social-networks-in-n8n-without-per-task-zapier-fees-n8n-nodes-pulsepost-guide-3h67
- **60-Second Remote MCP Guide (DEV.to):** https://dev.to/pulsepost/connect-claude-cursor-to-19-social-networks-in-60-seconds-with-remote-mcp-no-local-server-2dpn
- **Guía en Español — Claude, Cursor & n8n (DEV.to):** https://dev.to/pulsepost/como-automatizar-19-redes-sociales-desde-claude-cursor-o-n8n-con-remote-mcp-sin-servidor-local-17oc

## Support

support@nindzia.com · https://nindzia.com/contact

## License

MIT
