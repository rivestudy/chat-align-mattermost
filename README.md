# Chat Settings & Enhancements Plugin for Mattermost

A unified client-server Mattermost plugin that enhances the chat interface with customizable message alignments, bubble styles, date-time formatting, unified message search, message forwarding, one-click attachment downloads, and automatic bare domain linking.

All features are fully modular and can be dynamically toggled via the Mattermost System Console.

---

## Features

### 1. Split Layout & Custom Styles (`EnableChatAlign`)
- **Split Message Alignment**: Aligns your sent messages to the right side of the screen and incoming messages to the left. Header information (timestamps, usernames, avatars) automatically repositions.
- **Bubbled Layout**: Toggle between standard theme layouts and modern bubbled message pills.
- **Custom Date-Time Formats**: Choose between time-only formats, full formats (including day names and full dates), or short configurations.
- **Sidebar Unread counts**: Displays unread badge counts for standard public and private channels in the sidebar.
- **Unified Global Search**: Local cached client search modal to search text across all public/private channels and direct messages (DMs/GMs) with highlight terms and a jump-to-message action.

### 2. Message Forwarder (`EnableForwarder`)
- Select single or multiple messages and attachments to forward to other public/private channels or direct messages.
- Resolves file uploads automatically on the server, copying assets chronologically to target destinations.

### 3. Attachment Downloader (`EnableDownloader`)
- Adds dropdown actions to messages with attachments:
  - Download single attachments directly.
  - Download multiple attachments bundled together in a single ZIP file (compiled on the server).
  - Download multiple attachments separately in parallel.

### 4. Autolink Domains (`EnableAutolink`)
- Converts bare domains (e.g. `google.com`) directly into active clickable markdown links (`[google.com](http://google.com)`), while ignoring code blocks, pre-existing markdown links, HTML tags, and email addresses.

---

## Codebase Modularity

The plugin's codebase is designed for efficiency and maintainability, divided into single-responsibility modules:

### Go Backend (Server)
- **[main.go](server/main.go)**: Starting entry point of the plugin.
- **[plugin.go](server/plugin.go)**: Contains the main dispatcher, `OnActivate` hook, and ServeHTTP routing.
- **[configuration.go](server/configuration.go)**: Handles configuration lifecycle binding, thread-safe locks, and settings parsing.
- **[forward.go](server/forward.go)**: Manages batch forwarding pipelines and file replication logic.
- **[download.go](server/download.go)**: Handles zipping and streaming multi-file attachments.

### React Frontend (Webapp)
- **[index.js](webapp/src/index.js)**: Entry point routing that conditionally registers hooks, actions, and root elements.
- **[settings.js](webapp/src/settings.js)**: Top-level memory variables setting cache (Zero disk read hot-paths).
- **[components/AlignmentMenu.jsx](webapp/src/components/AlignmentMenu.jsx)**: React dropdown alignment panel.
- **[components/SearchModal.jsx](webapp/src/components/SearchModal.jsx)**: React unified search modal.
- **[components/ForwardModal.jsx](webapp/src/components/ForwardModal.jsx)**: React forwarder selector overlay.
- **[utils/dom.js](webapp/src/utils/dom.js)**: Performance-guarded DOM mutations (alignment classes, bubble filters, and unreads).
- **[utils/time.js](webapp/src/utils/time.js)**: Locale post-time formatting.
- **[utils/autolink.js](webapp/src/utils/autolink.js)**: Markdown bare-domain link conversions.

---

## Build & Installation

### Prerequisites
- Node.js (v16+) & npm
- Go compiler (v1.21+)

### Packaging
To build the React webapp bundle, cross-compile the Go server executables (Linux, macOS, Windows), and archive the plugin, run:
```powershell
.\package.cmd
```

The output package will be generated at:
```text
dist/com.rivestudy.chat-setting.tar.gz
```

### Installation
1. Navigate to **System Console > Plugins > Plugin Management** on your Mattermost server.
2. Upload the generated `.tar.gz` bundle.
3. Enable **Chat Settings & Enhancements Plugin** from the list of Installed Plugins.
4. Customize active features under the plugin's configuration toggles.
