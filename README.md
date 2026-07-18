# Chat Settings Plugin for Mattermost

A client-side Mattermost plugin that enhances the chat interface with customizable message alignments, bubble styles, date-time formatting, unified message search, and optimized sidebar unreads.

---

## Features

### 1. Split Layout (Message Alignment)
- Aligns your sent messages to the right side of the screen and incoming messages to the left.
- Flipped headers, timestamps, and usernames match the aligned side seamlessly.

### 2. Message Styles (Bubbled Pill Layout)
- Toggles between standard layout and a clean modern **Bubbled (Pill)** layout.
- Outgoing message bubbles are styled using theme-consistent colors, while incoming messages are wrapped in standard pill bubbles.
- Handles empty posts (like file attachments or inline media elements) automatically without breaking the layout or hiding visual components.

### 3. Date-Time Formatting
- Customize your message timestamps with multiple formats:
  - Time only (`hh:mm`)
  - Full day and date (`dddd, DD/MM/YYYY - hh.mm`)
  - Full date (`DD/MM/YYYY - hh.mm`)
  - Short date (`DD/MM/YY - hh.mm`)
  - Day and short date (`dddd. DD/MM - hh.mm`)

### 4. Unified Chat Search Modal
- Access a global search tool from the channel header.
- Searches across all public/private channels and direct messages (DMs/GMs) with a cached client-side index.
- Highlights match terms and provides a direct "Jump to Message" shortcut.

### 5. Custom Calls Thread Support
- Full alignment support for the Calls plugin.
- Adapts Call cards in split mode to right-align status details and button triggers without causing width-collapse or layout overflow.

---

## Performance Optimizations

This plugin contains deep performance engineering to run efficiently on high-activity Mattermost servers:
- **Zero-Reflow Settings Caching**: Configurations are cached in memory variables to prevent synchronous, disk-blocking `localStorage` lookups inside dynamic DOM loops.
- **Frame-Throttled MutationObserver**: DOM modification passes (alignments, bubble checks, formatting) are debounced and coalesced using browser-native `requestAnimationFrame` to avoid layout thrashing.
- **Reference & Result Caching**: Stores parsed metadata (like `isSelf` author flags and child element pointers like `_timeEl`, `_textEl`, `_badgeEl`) directly on DOM nodes, preventing repetitive and expensive `querySelectorAll` runs.
- **DOM Write Guards**: Avoids modifying classes or properties unless values actually differ from the current layout state.

---

## Build & Installation

### Prerequisites
- Node.js (v16+)
- npm

### Packaging the Plugin
To compile the Webpack bundle and package the plugin into a Mattermost-compatible `.tar.gz` bundle, run:
```powershell
.\package.cmd
```

The compiled package will be generated at:
```text
dist/com.rivestudy.chat-setting.tar.gz
```

### Installation
1. Go to **System Console > Plugins > Plugin Management** in your Mattermost server.
2. Upload the `com.rivestudy.chat-setting.tar.gz` file.
3. Enable the plugin under the **Installed Plugins** section.
