# AI Content Spark

AI Content Spark is a Chrome extension that lets you select text on any webpage and instantly generate AI-powered content with Groq. It can summarize, explain, rewrite, translate, or respond to a custom prompt from an in-page dialog.

## Features

- Select text on a webpage and open a floating Spark action button
- Right-click selected text and choose `Spark AI`
- Use the keyboard shortcut `Alt+Shift+S` to open the Spark dialog
- Generate summaries, explanations, rewrites, translations, or custom responses
- Choose a tone: formal, casual, professional, or creative
- Configure Groq model, response length, and system prompt
- Load available Groq models directly from your API key
- Ask follow-up questions that keep the conversation context
- Edit generated output before copying it
- Save recent generations in local history
- Track token usage in the popup dashboard

## Requirements

- Google Chrome or another Chromium-based browser (version 116 or newer)
- A Groq API key

Create a free Groq API key from the Groq console, then save it in the extension popup.

## Installation

1. Download or clone this project.
2. Open Chrome and go to `chrome://extensions`.
3. Turn on `Developer mode`.
4. Click `Load unpacked`.
5. Select this project folder.
6. Pin `AI Content Spark` from the Chrome extensions menu.

## Setup

1. Click the extension icon in the Chrome toolbar.
2. Open the `API Key` tab.
3. Paste your Groq API key. It should start with `gsk_`.
4. Click `Save API Key`.
5. Open the `Settings` tab to choose a model, response length, and optional system prompt.

## Usage

### Floating Button

1. Select text on any webpage.
2. Click the `Spark` button that appears near the selection.
3. Choose an action and tone, or enter a custom prompt.
4. Click `Generate`.
5. Edit or copy the result.
6. Type in `Ask a follow-up` and press `Enter` to continue the conversation.

### Context Menu

1. Select text on a webpage.
2. Right-click the selection.
3. Choose `Spark AI`.

### Keyboard Shortcut

1. Select text on a webpage.
2. Press `Alt+Shift+S`.
3. Use the dialog to generate content.

Browser-level shortcuts can be adjusted at `chrome://extensions/shortcuts`.

## Project Structure

```text
.
├── manifest.json      # Chrome extension manifest
├── background.js      # Context menu and keyboard command service worker
├── content.js         # In-page selection, dialog, generation, history logic
├── styles.js          # In-page dialog and floating button styles (shadow DOM)
├── models.js          # Loads Groq models and replaces retired selections
├── popup.html         # Extension popup UI
├── popup.js           # Popup settings, API key, model list, stats logic
└── icons/             # Extension icons
```

## Permissions

The extension uses these Chrome permissions:

- `storage`: saves API key, settings, token stats, and local history
- `activeTab`: interacts with the current tab when invoked
- `scripting`: injects content scripts when using context menu or shortcut
- `contextMenus`: adds the `Spark AI` right-click action
- `<all_urls>`: allows the in-page Spark UI to run on webpages

## Troubleshooting

- If the Spark button does not appear, reload the webpage after loading or updating the extension.
- If generation fails with an API error, check that your Groq API key is valid and saved.
- If no models load, confirm your API key has access to Groq chat models.
- The extension cannot run on restricted Chrome pages such as `chrome://` pages, the Chrome Web Store, or some built-in PDF views.

## Notes

- API keys are stored with `chrome.storage.sync`.
- Generation history and token totals are stored with `chrome.storage.local`.
- Recent history keeps the last 30 generations.
