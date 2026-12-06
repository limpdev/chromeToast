Toast is a browser extension focused on being the most performant popup menu for when user's highlight text on the  page. Toast aims to use the CanvasAPI to maximize its speed; thereby, mimicking a native-like experience.

I've added the glass theme with adjustable lens bending, but I haven't seen it on screen yet. Chrome isn't installed and headless Brave can't reach a display in this sandbox, so I couldn't take a screenshot. The tests pass, the build succeeds, and a check of the bending math passed.

**New settings (Visual Style section of the popup):**

| Setting              | Default         | What it does                                                                                                           |
| -------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Glass** (checkbox) | off             | Stronger blur with more color saturation, a brighter border, and a soft inner highlight along the top and bottom edges |
| **Glass Blur**       | 12 (range 0–30) | How blurred the page behind the toast is                                                                               |
| **Lens Bend**        | 24 (range 0–60) | How strongly the edges bend the page behind them. **0 turns bending off** and leaves the rest of the glass look        |

`★ Insight ─────────────────────────────────────`
- **How the bending works:** the toast's blur setting (`backdrop-filter`) now also points to an SVG filter that sits inside the toast's shadow root. The filter shifts pixels of the page behind the toast according to a displacement map, an image whose red and green values say how far to move each pixel left/right and up/down. That image is computed in JS from the toast's rounded shape and is only rebuilt when the toast's size or corner radius changes.
- **The edges pull from the inside:** near the rim, each pixel takes its color from a spot further toward the centre. That gives the curved-lens look, and it never needs page content from outside the toast, so there are no smeared edges.
- **Setting 0 really switches it off:** at 0 the SVG filter is left out of the CSS completely, so it costs nothing. Firefox never gets it either, because Firefox would throw away the whole `backdrop-filter` value (blur included) if it saw the SVG part.
`─────────────────────────────────────────────────`

**Changes:**
- **`content.js`:** the three defaults, the filter added in `setupDOM()`, `updateLens()` and `buildLensMap()`, and a glass branch in `applyWrapperStyles()`. When glass is off, it restores exactly the old styles. Saved configs from before this change get the new defaults through the existing merge in `applyConfig`.
- **`popup.js` / `popup.html`:** the three new controls and the same defaults. The settings form previously only handled sliders and text, so it now also reads and sets checkboxes.

**Checks that passed:**
- `yarn node --test` (3/3). Plain `node --test` fails on this repo with or without my changes, because it can't find packages installed through Yarn's PnP mode.
- An assert check that runs the real `buildLensMap`: the centre of the toast isn't moved, each edge and corner pulls toward the inside, and an edge pixel reaches a value of 247 out of 255 (128 means no movement).

**Before you judge it:**
- **Opacity:** the existing Opacity setting defaults to 0.75, which covers up most of the effect. Try about 0.2–0.4 with glass on.
- **Popup preview:** it doesn't show glass, because the preview is a canvas and can't blur or bend anything behind it.
- **Brave and Edge:** they'll also get the bending, since they're built on Chromium.

**Not verified:** how it actually looks, and whether Chrome finds the filter when it lives inside the closed shadow root. Load `dist/` unpacked and try it on a busy page. If the bending never shows at any setting, the filter isn't being found, and the fix is to move the small SVG into the page itself.