# Homepage redesign: Coastal Editorial (29 Nov 2026)

Scope: the homepage only (EN `/` and PT `/pt/`). Inner pages are unchanged: their HTML matches the previous build except for a new `page-*` class on `<body>`, and every CSS rule before the new homepage layer is byte-identical. Nothing has been committed, pushed or deployed.

Before/after images in this folder:

| File | Shows |
|---|---|
| `01-hero-desktop.jpg` | Hero, 1440×900 |
| `02-hero-mobile.jpg` | Hero, 390×844 |
| `03-full-desktop.jpg` | Whole page, desktop |
| `04-full-mobile.jpg` | Whole page, mobile |
| `05-welcome-desktop.jpg` | Welcome section, desktop |
| `06-rooms-desktop.jpg` | Rooms, desktop |

## 1. What changed (files)

| File | Change |
|---|---|
| `src/pages.mjs` | `home()` was rewritten with new `hm-` markup. New helpers: `heroRail`, `homeRooms`, `homeReviews`. Removed `specialSection`, `roomPair`, `reviewsSection` and `faqTeaser`, which only the old home used. `daySection`, `lodgingBlock` and `finalSection` are reused as they were. |
| `src/assets/css/lauhata.css` | A new homepage layer is appended at the end of the file, scoped to `.page-home` and the `hm-` classes. The rest of the file is untouched. |
| `src/layout.mjs` | `<body>` now also carries `page-<route>`. |
| `src/i18n/en.mjs`, `pt.mjs` | New `land.resort.hm` strings (hero kicker, facts rail, section labels) in both languages. |
| `tests/site.test.mjs` | Eleven homepage assertions now point at the new class names. Each keeps what it checked, and the hero test now also checks the facts rail. |

## 2. Sections, in order

| # | Section | Change |
|---|---|---|
| 1 | Hero | Same film and poster, preloads unchanged. New tracked kicker line. Title cut from ~103px rendered to ~70px, two clean lines. Lead capped at 36ch. Icon CTAs. New facts rail along the foot (see below). The pause button moved under the header so it no longer collides with the WhatsApp button. |
| 2 | What makes Lauhata special | Kept straight after the hero, as the owner decided. Light paper strip (was a navy band with 14px text at 78% opacity). Six facts divided by hairlines: 6 across on wide screens, 3 on tablet, a compact icon list on phones. |
| 3 | Welcome | Editorial split: label + H2 on the left; on the right the body set as a serif statement, then place, hours and "Read our story". Three equal doors with staggered tops and captions under the photographs. On phones they become a swipe row. |
| 4 | A day at Lauhata | Same pinned film strip and JS. Titles moved onto the new scale. |
| 5 | From the kitchen | 12-column layout. Head and actions on the left, both meal times set large on the right. A sticky top-down aerial photograph beside the eight dishes, set as a printed menu with dotted leaders and round add buttons. |
| 6 | Rooms + What Lauhata offers | One card design for both rooms. Photo 3:2, name and **$90 a night, per room** on one line, two-column fact list, "Request this room" + "See the room". The amenity spec sheet now sits inside the rooms section (one section fewer, same content). |
| 7 | Gatherings (`#experiencias`) | The boxed cream card is gone. Text now sits on the dark side of the sunset photograph, with occasion chips, the CTA and the "enquiry, not a booking" note. Phones get the photo first, then the text on night. |
| 8 | Around Lauhata | Same copy and photographs, recomposed as a mosaic (one tall, two square). |
| 9 | What guests say | Heading row, then one hairline row: Tripadvisor 4.4/5 · Booking.com 8.2/10 · "Share your experience" (opens the same feedback dialog). |
| 10 | FAQ | Moved **before** the final invitation, so objections are answered before the last ask. Two columns: title + "See all questions", then the five questions. |
| 11 | Final invitation | Same panel (Book a table / Request a room). Title on the new scale. |

### Commercial clarity (from Hotel Esplanada)
The hero rail shows only verified facts from `site.mjs` and `rooms.mjs`:
- Tripadvisor 4.4/5 · 25 reviews, linked
- Booking.com 8.2/10 · 4 reviews, linked
- Two room types · $90 a night
- Kitchen 08:00–21:00
- Requests on WhatsApp · the team confirms with you

Nothing implies an automatic booking. No price, amenity or claim was added.

## 3. Typography audit

Instrument Serif is loaded with `size-adjust: 110%`, so it renders about 10% above its declared size. That, more than the clamp values, is why the hero looked oversized.

| Element | Before (1440px) | Problem | After | Why |
|---|---|---|---|---|
| Hero H1 | 93px (~103px rendered), 1280px wide | Dominated the frame, pushed the CTAs down | `clamp(40px, 3vw+1.3rem, 69px)` → 64px at 1440, 40px on a phone | Inside the 64–76px target once rendered |
| H2 | 62.6px (~69px rendered) | Nearly hero-sized; hierarchy flat | `clamp(32px, 1.9vw+1.25rem, 50px)` → 47px | One clear step below the H1 |
| Day step / final line | 67–75px | Bigger than the H2s | 42–62px pinned, 32–44px unpinned | Keeps them below the hero |
| Card titles (H3) | 20 / 24 / 33px, mixed | No shared scale | 22–28px serif everywhere | One card scale |
| Fact body | 14px at 78% on navy | Low contrast, small | 15px on paper, AA | Legible |
| Statement | n/a (sans lead) | Welcome copy read as UI text | 30px serif | Editorial voice (Azure Terrace reference) |
| Labels | Removed in an earlier pass | Sections lacked orientation | One 12px tracked label per section, terra-dark / gold-soft | Wayfinding without numbered eyebrows |
| Buttons | 14–16px | Inconsistent | 15px (16px large) | One UI scale |
| Serif weights | 500/600 declared on a 400-only font | Weights the browser can't render | 400 | Honest declarations |

Kept by design: headings are never italic (two `!important` rules in `lauhata.css`), so the hero's second line keeps the established sunset accent rather than italics.

## 4. Cards and interactions
- **One family, three expressions:**
  - Doors: image-led, no box.
  - Room cards: boxed, card surface, hairline border.
  - Score panels: typographic, divided by hairlines.
- **Shared values:** one radius, `--hm-r: 10px` (photographs and cards). Buttons stay capsules (the client's rule).
- **Hover (real pointers only):**
  - Image zoom: 1.04–1.045 over 1.4s.
  - Arrows nudge 3–4px.
  - Room cards deepen their border and shadow.
  - The feedback panel inverts to ink.
- **Focus:** visible on every interactive element; gold on dark grounds.

## 5. Motion
- Hero entrance: kicker → title rising word by word → lead → CTAs → rail, all within about 0.8s of the opening lifting.
- Arrival: a CSS scroll timeline sinks the hero picture slightly and lifts the words as you leave it. No JS, no scroll hijack. Only in browsers that support it, and only with motion allowed.
- Sections: titles and leads fade up once. Photographs open with the existing tide reveal. Fact and dish lists stagger in.
- **Reduced motion, verified:** no scroll animation, nothing left hidden, day section unpinned, film not autoplayed.

## 6. Responsive
Tested at 1440, 1280 (PT), 820 (tablet), 390 and 360 (PT) px.
- No horizontal page scroll.
- Phone hero: the kicker breaks deliberately into two lines, the buttons stay single-line, and the rail becomes a 2×2 grid.
- Doors become a swipe row on phones; rooms pair from 720px; the kitchen photograph turns landscape below 960px.

## 7. Functionality preserved (checked in a real browser)
- **Booking dialog:** opens from the hero on the right tab.
- **Cart:** a dish added from the home updates the cart count and shows the added state.
- **Feedback dialog:** opens and closes.
- **FAQ:** expands.
- **Hero film:** loads after the page and plays on desktop; the pause control works.
- **EN/PT:** both pages, hreflang intact.
- **Anchors:** existing ids kept (`#especial`, `#bem-vindo`, `#dia`, `#cozinha`, `#quartos`, `#experiencias`, `#arredores`, `#opinioes`, `#perguntas`, `#momento`), including the About page's link to `/#opinioes`.
- **Console:** no errors.

## 8. Tests
- `npm test`: 62/62 pass.
- `tools/check-site.mjs`: 24 pages, 2,467 internal links, OK.
- Scripted browser QA (headless Brave via `.qa/cdp.mjs`): dialogs, cart, FAQ, overflow and reveal state at 5 viewports; reduced-motion pass.

## 9. Decisions respected from earlier rounds (recorded in tests)
| Earlier decision | What I did |
|---|---|
| The six facts come straight after the hero | Kept that order |
| No individual review cards on the home | I briefly added our own review summaries, then removed them |
| Section titles are not spelled out word by word | They fade in whole |
| One stylesheet in the sources | The layer lives at the end of `lauhata.css` |
| Doors stay equal | Same size; only their tops are staggered |
| Capsule buttons | Kept |

## 10. Remaining issues / notes
- **Reference images:** the three you mentioned (Aurelia, Azure Terrace, Aureum) were not attached. The direction draws on your written notes about them and on the live Hotel Esplanada site.
- **Dead CSS:** the old homepage rules (`.we-*`, `.sp-*`, `.kt-*`, `.rc-*`, `.cl-*`, `.ar-*`, `.reviews-ed`, `.fq`) are still in `lauhata.css`. They no longer match anything on the home. Removing them is a safe follow-up, but some are shared with inner pages, so it needs care.
- **Rebuilt `dist/`:** it is regenerated build output. It also shows line-ending-only diffs from a clean rebuild.
- **Review summaries:** if you want them on the home after all (they are our own summaries, linked to the platforms), that reverses an earlier decision. Your call.

## 11. Photography still needed
| Photograph | Would improve |
|---|---|
| Dishes on the table, natural light, sea behind (grilled fish, prawns, fried rice) | The kitchen section, where there are no real food photos today |
| Room interiors, both types (bed, bathroom, view from the door) | Room cards, which currently show the outside, with a note saying so |
| The restaurant at sunset with guests at tables (with consent) | Hero alternative; Gatherings |
| The team: Carlos and staff, candid | "Timorese hospitality" fact; the About teaser |
| A real gathering (birthday or family lunch), with permission | Gatherings, which uses a landscape today |
| Vertical (4:5) versions of the beach and the veranda | The door panels, which currently crop landscapes |

## Rounds 2–5 (same day, client feedback)

**Homepage**
- **Hero:** the facts rail is reduced to one quiet line.
- **Welcome:** one text about Lauhata with a photograph and an inset print. It is compacted to fit a 16:10 screen: 783px tall at 1440×900.
- **Why stay with us:** six confirmed reasons, placed right after Welcome.
- **Room cards:** the room facts are soft orange pills. The amenity sheet stays next to the rooms.
- **Gatherings:** an invitation card with the short events enquiry.
- **Around Lauhata:** a collage of overlapping prints.
- **FAQ:** centred.
- **Closing scene:** a darker grey gradient on the last scene.

**A day at Lauhata** is now a port of the React Bits *AccordionGallery*, written in plain JS and CSS without GSAP or React:
- One panel is open (about 52% of the row). The others are narrower, tilted towards it, grey and dimmed, with an image drift.
- It opens on hover (real pointer), focus, click or tap, and the arrow keys, Home and End.
- On phones it becomes a vertical accordion.
- With reduced motion there are no transitions. Without JS every panel shows whole.
- There is no animation loop, so nothing runs at rest.

**Restaurant**
- **One sheet:** the whole menu sits on one continuous paper sheet, with a diamond divider between categories.
- **LineSidebar:** the React Bits *LineSidebar* is re-implemented in `order.js`. It keeps:
  - pointer proximity (smoothstep);
  - one self-stopping rAF loop with frame-rate-independent smoothing;
  - the marker and tick scale.

  Fixes over the original:
  - the active category is always marked;
  - keyboard focus and the up and down arrows drive the effect;
  - filtered categories rest at 0;
  - with reduced motion the values are written at once;
  - on the narrow layout the effect is cleared;
  - touch never relies on proximity.

  Tested:
  - proximity, and the return to rest when the pointer leaves;
  - clicking a category (scroll and active state);
  - keyboard;
  - search filtering;
  - the cart;
  - mobile.

**Hotel and Experiences**
- **Hotel:** a booking pill under the hero, in the quick card's room mode, with the same WhatsApp flow. Fixes:
  - the carets no longer collide with the dividers and the button;
  - the columns are sized to their content;
  - on tablet and phone the dates and the guests sit side by side;
  - the fields are finger-sized.
- **Experiences:** the homepage's title scale, and the enquiry as an invitation card on the sunset.

**Everywhere**
- **Time:** free choice of hour and minute, in 5-minute steps, within the booking windows.
- **Booking dialog:** compact, with no scrollbar.
- **Closing scenes:** dark grey gradients on the restaurant, Hotel and room pages.
- **Emoji:** none exist in the site. The text stars of approved reviews are now SVG icons.
- **Sweep:** 18 pages at 3 widths. No overflow, broken images, duplicate ids or console errors. The small tap targets are fixed.
