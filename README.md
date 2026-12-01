# The True Impact of Deion Sanders

A scrolling data story on how Deion Sanders affected CU Boulder, its athletic department and the businesses around it.

By Benjamin Cotton, William Alexander, Aaditya Yanamandra, and Aidan Coughlin.

## What's in this folder

| Path | What it is |
|---|---|
| `index.html` | The story: all of the text, in order |
| `css/story.css` | Layout, fonts and colors |
| `js/story.js` | Loads the charts, sizes them to the screen, and runs the sticky chart section |
| `charts/*.js` | One file per chart (the Altair chart specs) |
| `lib/vega-bundle.js` | The Vega-Lite library that draws the charts |
| `img/folsom-field.jpg` | Cover photo |

## Common edits

- **Change the text:** edit `index.html`. Each part of the story is marked with a comment like `<!-- 1. LOCAL ECONOMY -->`.
- **Replace the cover photo:** save the new photo as `img/folsom-field.jpg` (at least 2000 pixels wide looks best).
- **Update a chart:** save it from Altair with `chart.to_json()`, then replace the spec inside the matching file in `charts/`. Each file starts with `window.CHART_SPECS["name"] = ` followed by the chart spec.
- **Add sources:** add them to the footer in `index.html`, where it says `<!-- Sources section goes here -->`.

## Previewing

Double-click `index.html` to open it in a browser. The fonts load from Google Fonts, so they need an internet connection; everything else works offline.

## Publishing

The site is published with GitHub Pages from the `main` branch (Settings → Pages → Deploy from a branch → `main` / root).
