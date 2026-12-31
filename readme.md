# Color Helper Extension

**Install**

- Chromium: [Chrome, Edge*, Opera*, Brave, Vivaldi and other Chromium-based browsers](https://chromewebstore.google.com/detail/color-helper/lppofdjcegodcddmccmnicgfmblkdpbj)
- Firefox: [Firefox, Waterfox, LibreWolf, Zen and other Firefox-based browsers](https://addons.mozilla.org/en-US/firefox/addon/color-helper/)

![What color is this? Color Helper names the color under the cursor and highlights all matching spots](./visuals/promo-marquee-1400x560.png)

Assistive browser extension for people with color vision deficiency that can screenshot the current viewport or a selected area and lets you inspect the shades and approximate color names of the pixels.

## Features

- 100% free and open source
- Highly customizable
- All processing is done locally
- Free of tracking, analytics or ads
- Does not break websites

## Usage

### (Optional) Pin the extension to the toolbar

If you want to use the extension icon to launch the picker, click the extensions icon (puzzle piece) in the toolbar, then pin the Color Helper Extension.

### Analyze a selected area

1. Click the extension icon or press `ALT + C` (`⌥ + C` on macOS)
2. Select an area on the website you want to analyze
3. Hover over the pixels to see the color name and shade

### Analyze the current viewport

1. Click the extension icon or press `ALT + C` (`⌥ + C` on macOS)
2. Press `space` to take a screenshot of the current viewport
3. Hover over the pixels to see the color name and shade

### Analyze a DOM Element

1. Click the extension icon or press `ALT + C` (`⌥ + C` on macOS)
2. Press `D` to enter DOM mode, then select the element you want to analyze
3. Hover over the pixels to see the color name and shade


### Show the options page

Chromium: Right click the extension icon and select `Options`  
Firefox: Navigate to `about:addons` and find the extension in the list, then click `Preferences`

## Changelog

### 1.0.1

- translated the description of the extension for the browser and the extension stores

### 1.0.0

- recognizes about five times as many colors: 5,387 instead of 1,124, thanks to the extended dataset of [@mtillmann/colors](https://github.com/Mtillmann/colors) 0.2.1
- interface and color shades are available in 46 languages, the browser language is used by default ([#5](https://github.com/Mtillmann/color-helper-extension/issues/5), thanks @pawelel for the initial work in [#7](https://github.com/Mtillmann/color-helper-extension/pull/7)). Color names and heuristic shades remain English
- new look for the info box and the popup, the color shade is now more prominent than the color name
- 1-click mode: the extension icon and the context menu can directly start a selection, DOM element or viewport analysis
- much faster analysis, especially on large screens, with a progress bar and without freezing the page
- the analysis resolution is shown as percentage of the actual resolution, smaller selections are analyzed proportionally
- the context menu only shows the settings while an analysis is open
- Fix: RGB, HEX and color name now always belong to the same pixel
- Fix: the edges of large selections are no longer recognized as black
- Fix: the heuristic color shade only showed a single letter
- Fix: the disabled context menu no longer reappears after updates
- removed chroma.js

### 0.0.8

- added optional context menu and special context menu shortcut to analyze images**
- remove some unused code

### 0.0.7

- replaced hacky isit.red lookup code with [@mtillmann/colors](https://github.com/Mtillmann/colors)-library and [chroma.js](https://gka.github.io/chroma.js/) for better performance and smoother operation
- minor style improvements/fixed typos

### 0.0.6

- rebuild the options dialog page
- added popup to select either selection, dom or viewport mode
- added floating-ui to handle viewport edges
- added copy buttons and hex values to the floating info window
- make DeltaE display optional
- optionally show heuristic color shades
- improved firefox compatibility

### 0.0.5

- Firefox Permissions request MV3 fix
- style fixes

### 0.0.4

- Add option to toggle more verbose color shade names and detection

### 0.0.3

- Fix [#1](https://github.com/Mtillmann/color-helper-extension/issues/1): compatibility mode for certain situations where canvas elements are not treated right by chromium
- Firefox support

### 0.0.2

- Fix: aggressively reset selection overlay styles to prevent issues with sites like wikipedia
- Improvement: more consistent hover and pause behavior

### 0.0.1

- Initial release

## Acknowledgements

App Icon by some random GPT-4 bot

Core extension code loosely based on [Simeon Velichkov' great screenshot-capture](https://github.com/simov/screenshot-capture)

Color names, shades and lookup code from my own project [isit.red](https://isit.red)

Firefox support mainly hinged on [hans_squared's effort](https://discourse.mozilla.org/t/browser-tabs-capturevisibletab-not-working-in-firefox-for-mv3/122965/3)

---

\*\* does not work on all websites, falls back to DOM node analysis

\* Some browsers will complain about the extension being "unverified" and "unsafe" when installing it from the Chrome Web Store instead of their first-party web stores. Since the extension is reviewed by Google, it is safe to install. 

Alternatively, you can clone the repository, review the code and install the extension manually in developer mode ✌️
