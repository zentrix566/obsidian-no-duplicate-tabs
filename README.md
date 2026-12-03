# No Duplicate Tabs

[简体中文](README.zh-CN.md)

Keep your current tab when opening files in Obsidian Desktop. If the file is already open in the main workspace, switch to its tab.

## Installation

Requires Obsidian Desktop 1.13.0 or later.

1. Download `main.js` and `manifest.json` from the [latest GitHub release](https://github.com/zentrix566/obsidian-no-duplicate-tabs/releases/latest).
2. Create a `no-duplicate-tabs` folder inside `.obsidian/plugins/` in your vault and put both files in it. If your vault uses a custom configuration folder, use it in place of `.obsidian`.
3. In Obsidian, go to **Settings → Community plugins** and enable **No Duplicate Tabs**.

## Usage

Open a note from the file explorer, then open a different note. The first note stays open in its tab. Open the first note again to switch back to its tab.

- When you open a file normally from the file explorer, an internal link, the quick switcher, or search results, the plugin uses an existing tab for that file if available. Otherwise, it uses the current blank tab or opens a new one.
- Links to headings and blocks still jump to the linked location when the plugin reuses a tab.
- Modifier clicks, middle clicks, and menu actions that explicitly open a new tab, split, or pop-out window follow Obsidian's usual behavior. Obsidian also handles navigation inside pop-out windows, arrow-key previews in the file explorer, and linked tabs.
- Disabling the plugin restores Obsidian's usual navigation and leaves open tabs in place. If you use Open in New Tab, disable it before testing this plugin so that both plugins don't intercept the same actions.

## Development

Building from source requires Node.js 22 and npm.

```bash
npm ci
npm run build
```

Copy the generated `main.js` and the root `manifest.json` into `.obsidian/plugins/no-duplicate-tabs/` in a test vault. If your vault uses a custom configuration folder, substitute it for `.obsidian`. In Obsidian, go to **Settings → Community plugins** and enable **No Duplicate Tabs**.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install build dependencies from the lockfile. |
| `npm run dev` | Watch the source and rebuild the plugin with source maps. |
| `npm run build` | Type-check the source and build the release version of `main.js`. |
| `npm run lint` | Check the source with Obsidian's ESLint rules. |
| `npm test` | Run regression tests for tab navigation and plugin unload. |

## Compatibility and privacy

After the workspace layout is ready, the plugin wraps the public `Workspace.getLeaf` and `WorkspaceLeaf.openFile` methods so it can choose a tab before the file opens. Compatibility can vary with third-party plugins that open files through other paths or wrap the same methods. The plugin uses local workspace state and makes no network requests, collects no telemetry, and creates no configuration files.

## Releasing

Before publishing, verify file explorer navigation, links to headings and blocks, the quick switcher, search results, pinned tabs, splits, and pop-out windows in a test vault. Keep the source, `manifest.json`, `versions.json`, and license on the public GitHub repository's default branch. Create a GitHub Release with a tag that matches the manifest version, such as `1.0.0`, and attach `main.js` and `manifest.json` as separate files. For the initial submission, check that the plugin name and ID are available, connect your GitHub account to Obsidian Community, and submit the repository there.

[Obsidian's plugin submission guide](https://docs.obsidian.md/Plugins/Releasing/Submit%20your%20plugin) · [Community plugin requirements](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins)

GitHub Actions rebuilds `main.js` from the release tag and attests it after checking that its SHA-256 matches the uploaded asset. To verify a downloaded copy, run `gh attestation verify main.js --repo zentrix566/obsidian-no-duplicate-tabs`.

## Author and license

Created by zentrix566. Licensed under the [MIT License](LICENSE).
