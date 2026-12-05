# D'Lusha's website

The website for the D'Lusha's coffee and food cart in Ganei Tikva: one page, in Hebrew, with a menu customers can order from. Orders are sent to Hila as a ready-written WhatsApp message and paid for at the cart.

There is no build step and no server. It is plain HTML, CSS and JavaScript, so any static host (Netlify, GitHub Pages) can publish the folder as it is.

## What's where

| File | What it is |
| --- | --- |
| `index.html` | The page: every section and all the fixed text. |
| `css/styles.css` | All the styling. Colours are named once at the top. |
| `js/menu-data.js` | **The file you'll edit most.** Menu, prices, opening hours, settings. |
| `js/hours.js` | Works out "open now?" and which pickup times to offer. |
| `js/order.js` | Draws the menu, keeps the order, builds the WhatsApp message. |
| `js/site.js` | Hero videos, scrolling effects, the open/closed line. |
| `menu.html` | The sandwich and toast menu the printed QR code opens (`/menu`). Follows Hila's printed sheet; its cards come from `js/menu-data.js`. Styled by `css/menu.css`, drawn by `js/menu-page.js`. |
| `accessibility.html` | Accessibility statement (a draft for Hila to approve). |
| `images/`, `video/` | Photos and the short hero films. |

## Everyday edits

All of these are in `js/menu-data.js`. On GitHub: open the file, press the pencil, make the change, press **Commit changes**. The site republishes itself within a minute or so.

- **Switch ordering on or off:** `ordering: false` near the top. While it is `false` the site shows the menu only, with no "+" buttons and no WhatsApp order. Change it to `true` to switch ordering on.
- **Show an item on the QR menu page:** give it a `photo`. Items without a photo appear only on the full menu.
- **Change a price:** change the number after `price:`.
- **Sold out today:** add `available: false,` to the item. Remove it to bring the item back.
- **Add an item:** copy a similar item, give it a new `id`, and change the text.
- **Opening hours:** edit `hours` near the top. The pickup times and the "open now" line follow automatically. Also update the hours table in `index.html` (search for `class="hours"`) and the `openingHoursSpecification` block at the top of the same file.
- **Closed for a holiday:** add the date to `closedDates`, for example `"2026-12-25"`.

If the menu vanishes after an edit, a comma or a quotation mark went missing. Undo the last change.

## Trying it on your computer

Open a terminal in this folder and run `python3 -m http.server 8000`, then visit `http://localhost:8000`.

To see how the site behaves at another time, add `?now=` to the address, for example `http://localhost:8000/?now=2026-11-28T10:00` (a Saturday, so the cart is closed).

## Questions still open for Hila

Each is marked `TODO (ask Hila)` in `js/menu-data.js`.

1. Which milks are on offer? Until `milks` is filled in, customers write their milk in the notes box.
2. What do the two prices stand for on Batch brew, espresso, cocoa and mocha? They are currently labelled regular/large and single/double.
3. Does "Perfect pair" (31 ₪) apply to the gazoz can, the bottle, or both? It is currently applied to the can with any half sandwich.
4. Is 15 minutes the right notice for an order (`leadMinutes`)?

## Before going live

- [ ] Answer the questions above.
- [ ] Hila reads and approves `accessibility.html`.
- [ ] Remove the `noindex` line near the top of `index.html` and `accessibility.html` so Google can list the site.
- [ ] Once there is a real address, make the `og:image` in `index.html` a full link (`https://…/images/share.jpg`).
- [ ] Send a test order from an iPhone and from an Android phone.
- [ ] Swap in the original full-quality photos if any look soft.
