# Relay

An AI-native team chat prototype. Plain HTML/CSS/JS, no build step.

```sh
cd app && python3 -m http.server 8123   # open http://localhost:8123
```

## What's AI-native about it

- **Catch up** — a cross-channel digest (needs you, risks, decisions, action items) instead of scrolling unreads. Channels with 3+ unread messages open with the digest pinned on top.
- **AI composer** — `⌘J` flips the composer into Ask mode; answers are private, cite their source messages, and jump to them.
- **Rewrite chips** — make a draft clearer, shorter, or friendlier before sending.
- **Draft reply** — hover any message for a one-click AI reply draft.
- **Thread summaries** — opening a thread summarizes it first.
- **Relay AI teammate** — `@relay` in any channel (or DM it) to bring AI into the conversation.
- **⌘K** — jump to channels, search messages, or ask a question in one bar.

## Structure

- `data.js` — seed workspace (persisted to `localStorage` under `relay-state-v1`)
- `ai.js` — the AI layer. Every method is async and returns plain data; today it is a local heuristic stand-in, meant to be swapped for real model calls.
- `app.js` — rendering and interactions
