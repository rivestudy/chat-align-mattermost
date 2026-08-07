# Chat Settings & Enhancements Plugin - v1.2.0 Release Notes

We are excited to announce the release of **v1.2.0**, which combines four separate chat enhancement features into a single, unified client-server plugin codebase! All settings are now toggleable from the System Console.

---

## 🚀 Features & Enhancements

- **Combined Core Plugin**: Unifies Chat Align, Message Forwarder, Attachment Downloader, and Autolink Domains under a single plugin ID (`com.rivestudy.chat-setting`).
- **Admin Settings Toggles**: Added toggles in the Mattermost System Console to enable/disable each feature individually:
  - `EnableChatAlign` (Layout configurations, date format choices, and global search modal)
  - `EnableForwarder` (Direct message forwarding)
  - `EnableDownloader` (Direct attachment downloads)
  - `EnableAutolink` (Regex bare domains parsing)
- **Sidebar Unread counts**: Displays unread badge counts for standard public and private channels in the sidebar.
- **Unified Global Search**: Local cached client search modal to search text across all channels and direct messages (DMs/GMs).

---

## 🛠️ Bug Fixes

- **Calls Card Width Collapse**: Resolved a circular layout dependency where `width: 100%` call card elements inside `width: fit-content` parents collapsed the card's width to `0` and caused text to overflow. The container now takes a responsive `80%` width (capped at `480px`) with aligned text inside standard card borders.
- **GIF/Emoji Message Bubble Fix**: Resolved an issue where message bubbles containing only GIFs, emojis, or inline media collapsed and hid their content.

---

## 📦 Go Server-Side & Modular Refactoring

Both client-side React and server-side Go structures have been refactored into modular, maintainable single-responsibility packages:

### Go Backend Modularity (`server/`)

- **[plugin.go](server/plugin.go)**: Contains the base Plugin struct, `OnActivate` hook, and HTTP request routing (`ServeHTTP`).
- **[configuration.go](server/configuration.go)**: Manages plugin configuration loading, validation, and locking (`OnConfigurationChange`, `getConfiguration`, and `setConfiguration`).
- **[forward.go](server/forward.go)**: Contains the ForwardRequest struct, handleForward endpoint router, and `ExecuteForwardPipeline` batch forwarder.
- **[download.go](server/download.go)**: Handles zipping and single attachment download downloads (`handleDownload`).
- **[main.go](server/main.go)**: Starting entry point.

### React Webapp Modularity (`webapp/src/`)

- **[index.js](webapp/src/index.js)**: Conditionally registers hooks, actions, and root elements depending on System Console toggles.
- **[settings.js](webapp/src/settings.js)**: Central settings memory cache avoiding synchronouse disk IO.
- **[components/ForwardModal.jsx](webapp/src/components/ForwardModal.jsx)**: Ported message forwarding dialog.
- **[utils/autolink.js](webapp/src/utils/autolink.js)**: Markdown bare-domain link conversions.
- **[utils/dom.js](webapp/src/utils/dom.js)**: Performance-guarded DOM mutations.

---

## ⚡ Performance Optimizations

- **Memory-Cached Settings**: Centralized configurations in a settings module to bypass blocking, synchronous `localStorage` lookups in hot DOM paths.
- **Frame-Throttled Mutations**: Batched DOM alignment and time-formatting logic using native `requestAnimationFrame` to prevent layout thrashing and lower CPU overhead on high-volume servers.
- **Evaluation Caching**: Cache parsed element references (e.g., `_timeEl`, `_textEl`, `_badgeEl`, and user flags `isSelf`) directly on DOM nodes, eliminating repeated query scans.
- **DOM Write Guards**: Conditional style application checks prevent browser layout invalidation from redundant classes and string writes.
