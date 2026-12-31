# Development

## Setup

```bash
npm install
```

The extension loads the [colors library](https://github.com/Mtillmann/colors) directly from `node_modules`, there is no
bundling step.

## Chrome and other Chromium-based browsers

1. Open `chrome://extensions` and enable "Developer mode"
2. Click "Load unpacked" and select the project folder
3. Disable the installed version of the extension, otherwise both get in each other's way

After changes, reload the extension in `chrome://extensions`, then reload the web page.

## Firefox and Firefox-based browsers (e.g. Waterfox)

Firefox needs a different manifest, so the extension has to be built first:

```bash
bash tools/build.sh
```

This deletes and recreates the `dist` folder.

1. Open `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on…"
3. Select `dist/color-helper-<version>.xpi`
4. Click the extension icon once and confirm the permission dialog. If there is no dialog, grant the permission in
   `about:addons` > color helper > "Permissions"

After changes, build again and click "Reload" in `about:debugging`, then reload the web page. Temporary add-ons are
removed when the browser is closed.

Errors of the background script show up via "Inspect" in `about:debugging`, errors of the content script in the console
of the web page.

### Flatpak and other sandboxed browsers

Load the `.xpi` file, not `dist/color-helper-firefox/manifest.json`.

A sandboxed browser only gets access to the file selected in the file dialog. With `manifest.json` it can't read the
other files next to it, so the extension is broken: no icon, no popup, nothing happens. The `.xpi` contains everything
in a single file.

To check whether the browser is sandboxed:

- Flatpak: `flatpak list --app` lists the browser
- Snap: `snap list` lists the browser

Alternatively, give the Flatpak read access to the project folder. `manifest.json` then works too:

```bash
flatpak override --user --filesystem=/path/to/color-helper-extension:ro <app-id>
```

Restart the browser afterwards. To undo all overrides of the app, run `flatpak override --user --reset <app-id>`.

## Translations

- Store description: `_locales/<language>/messages.json`. Only languages
  [supported by Chrome](https://developer.chrome.com/docs/extensions/reference/api/i18n#locales), hence no Icelandic and
  Urdu. Everything else uses the own files below, so the language can be selected in the settings
- Interface: `assets/locales/<language>.json`, missing texts fall back to English
- Color shades: `assets/shadeTranslations.js`, which also defines the available languages
