README.md
# Coachless Build Exporter

Chrome extension that captures build data from coachless.gg and exports it as a League of Legends item set JSON.

## Purpose

This extension has a single purpose:

Convert Coachless build payloads into League of Legends item set JSON files that can be downloaded and imported into the League client.

All processing happens locally in the browser.

## Features

- Captures build data when using:
  - Save build
  - Update build
- Converts payload to valid League item set format
- Editable JSON before export
- Download as `.json` file
- Lightweight on page panel UI
- Runs only on coachless.gg

## How it works

1. The extension injects a hook script into the page.
2. It listens for POST requests to:

https://api.coachless.gg/api/User/CreateSavedBuild

https://api.coachless.gg/api/User/UpdateSavedBuild/


3. Captured payload is converted to League item set JSON.
4. JSON is displayed in an editable panel.
5. User downloads the final JSON locally.

## Privacy

- No data is collected.
- No analytics or tracking.
- No external servers are used.
- All processing happens locally in the browser.

See `privacy-policy.md` for details.

## Installation (Development)

1. Clone this repository:

2. Open Chrome:

3. Enable Developer mode.

4. Click **Load unpacked**.

5. Select the project folder.

6. Open coachless.gg and use Save or Update build.


### Files

- `content.js`  
  Creates the UI panel and handles conversion logic.

- `hook.js`  
  Injected into page context to capture fetch/XHR requests.

- `background.js`  
  Handles file downloads via Chrome downloads API.

- `manifest.json`  
  Chrome extension configuration (Manifest V3).

## Output format

Generated JSON follows League of Legends item set format:

```json
{
  "title": "Build",
  "type": "custom",
  "map": "SR",
  "mode": "any",
  "associatedMaps": [11],
  "associatedChampions": [90],
  "blocks": [
    {
      "type": "Start",
      "items": [{ "id": "1056", "count": 1 }]
    }
  ]
}

Chrome Web Store notes

Single purpose extension.

Runs only on coachless.gg.

No remote code execution.

Local-only data processing.

License

MIT


