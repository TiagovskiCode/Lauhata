// Page bodies. Each function returns { title, description, path, alt, body, ... } for layout().
// The homepage follows the approved design mock-up section by section; inner pages reuse its parts.
import { esc, fmt, href, figure, icon, waLink, hoursList, responseLine, breadcrumbs, imgUrl, money, reservationSlots, slotPeriod, site, rooms, images } from "./lib.mjs";
import { lodgingAmenities } from "./data/rooms.mjs";
import { existsSync, readFileSync } from "node:fs";
import { tripadvisorBadge } from "./layout.mjs";
import { categories, items, menuNote } from "./data/menu.mjs";
import siteReviews from "./data/reviews.mjs";
import externalReviews from "./data/reviews-external.mjs";
import { sampleDrinks } from "./data/sample-drinks.mjs";

const fmtPhone = (d) => (/^670\d{8}$/.test(d) ? `+670 ${d.slice(3, 7)} ${d.slice(7)}` : `+${d}`);
const other = (L) => (L === "pt" ? "en" : "pt");
// A 16:9 photograph that covers a full-height frame is drawn wider than the screen on a phone: the browser must pick a larger file.
const COVER = "max(100vw, 92vh)";
const rv = (delay = 0) => ` data-reveal${delay ? ` style="--d:${delay}ms"` : ""}`;

// Section heading: the title (with an optional second line) and an optional lead. Phase 7 ("Diário da costa"): no
// label above every title; the `eyebrow` argument is kept for callers but no longer printed.
function heading({ eyebrow, title, accent = "", lead = "", id = "", center = false, tag = "h2", cls = "" }) {
  return `<header class="heading${center ? " is-center" : ""} ${cls}"${rv()}>
    <${tag}${id ? ` id="${id}"` : ""} class="title">${esc(title)}${accent ? `<br><span class="title-2">${esc(accent)}</span>` : ""}</${tag}>
    ${lead ? `<p class="lead">${esc(lead)}</p>` : ""}
  </header>`;
}

// The compact hero of the inner pages: one photograph, the title and (when the page has one) the action. `pos` sets the part of the
// photograph that stays in view when the frame crops it. `eyebrow` and `crumbs` are accepted but not printed.
// Where Lauhata is, in degrees and minutes, from the map pin in site.mjs: the small line under every cover.
const DMS = (v, pos, neg) => { const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = Math.round(((a - d) * 60 - m) * 60); return `${d}°${String(m).padStart(2, "0")}′${String(s).padStart(2, "0")}″${v < 0 ? neg : pos}`; };
const COORDS = site.geo ? `${DMS(site.geo.lat, "N", "S")} ${DMS(site.geo.lng, "E", "W")}` : "";
// The cover of an inner page: the photograph the full height of the first screen, a very large title at the bottom left, the
// introduction and the actions in a narrower column on the right, and the place under it all.
function pageHero(t, { title, accent = "", lead, image, ctas = "", decorative = false, pos = "", cls = "" }) {
  return `<section class="cine-hero is-page is-cover ${cls}"${pos ? ` style="--pos:${pos}"` : ""}>
  <div class="cine-slides"><div class="slide is-active">${figure(t, image, { eager: true, sizes: COVER, credit: true, decorative })}</div></div>
  <div class="cine-shade" aria-hidden="true"></div>
  <div class="wrap cine-content cover-grid">
    <h1 class="cine-title is-page" data-split>${esc(title)}${accent ? ` ${esc(accent)}` : ""}</h1>
    <div class="cover-side">
      <p class="cine-lead" data-fade style="--d:260ms">${esc(lead)}</p>
      ${ctas ? `<div class="cine-ctas" data-fade style="--d:380ms">${ctas}</div>` : ""}
    </div>
    ${COORDS ? `<p class="cover-place" aria-hidden="true"><span>Lauhata · ${esc(site.address.region)}, ${esc(site.address.country)}</span><span>${COORDS}</span></p>` : ""}
  </div>
</section>`;
}

// Everything the accommodation offers, once, for both room types (rooms.mjs `lodgingAmenities`), in three short groups a guest can scan:
// the rooms, the table, the place. Plus the price rule.
function lodgingBlock(t, { note = true } = {}) {
  const L = t.lang;
  const groups = Object.entries(t.stay.offerGroups);
  return `<div class="of" role="group" aria-label="${esc(t.stay.lodgingTitle)}">
    <div class="of-head">
      <h3 class="of-title">${esc(t.stay.lodgingTitle)}</h3>
      ${note ? `<p class="of-note">${esc(t.stay.perNightNote)}</p>` : ""}
    </div>
    ${groups.map(([g, label]) => `<div class="of-group"><h4>${esc(label)}</h4><ul>${lodgingAmenities.filter((a) => a.group === g).map((a) => `<li>${icon(a.icon)}<span>${esc(a[L])}</span></li>`).join("")}</ul></div>`).join("")}
  </div>`;
}

// The suite's confirmed amenities with their icons: the beds (rooms.mjs `bedPlan`) and the owner-confirmed `amenities`.
// Nothing else is listed (Wi-Fi, breakfast, bathroom, air conditioning are not confirmed: docs/CHECKLISTS.md).
const AMEN_ICON = { Television: "tv" };
// The confirmed items of a suite as [icon, label] pairs: its beds, then its owner-confirmed amenities (never the pending ones).
function suiteAmenityItems(t, r) {
  const S = t.stay;
  const L = t.lang;
  const beds = (r.bedPlan || []).map((b) => (b === "queen" ? ["bed-queen", S.amenQueen] : b === "single" ? ["bed-single", S.amenSingle] : null)).filter(Boolean);
  const more = (r.amenities || []).map((a) => [a.icon || AMEN_ICON[a.en] || "check", a[L]]);
  return [...beds, ...more];
}

// The suite's beds drawn from above, each labelled. Only the beds the owner confirmed (rooms.mjs `bedPlan`); generic
// proportions, no measurements (the real bed sizes are not known), no walls or furniture (the room layout is not known).
function bedPlan(t, r) {
  const S = t.stay;
  const beds = r.bedPlan || [];
  const dims = { queen: [193, 203], single: [90, 190] };
  let x = 0;
  const parts = beds.map((b) => {
    const [w, h] = dims[b];
    const g = `<g transform="translate(${x} ${203 - h})">
      <rect class="bp-bed" x="0" y="0" width="${w}" height="${h}" rx="4"/>
      ${b === "queen" ? `<rect class="bp-pillow" x="14" y="12" width="76" height="34" rx="8"/><rect class="bp-pillow" x="103" y="12" width="76" height="34" rx="8"/>` : `<rect class="bp-pillow" x="12" y="12" width="66" height="30" rx="8"/>`}
      <line class="bp-fold" x1="0" y1="${Math.round(h * 0.62)}" x2="${w}" y2="${Math.round(h * 0.62)}"/>
      <text class="bp-label" x="${w / 2}" y="${h + 26}" text-anchor="middle">${esc(b === "queen" ? S.king : S.single)}</text>    </g>`;
    x += w + 40;
    return g;
  });
  const width = Math.max(0, x - 40);
  return `<svg class="bed-plan" viewBox="-6 -6 ${width + 12} 265" role="img" aria-label="${esc(S.bedPlan)}: ${esc(r.beds[t.lang])}">${parts.join("")}</svg>`;
}

// A room's photographs as a carousel: a scroll-snap strip (swipe on touch, arrow keys when focused), previous/next
// buttons, a position counter, and every photo opens in the site's lightbox (data-gallery). Without JavaScript it is a
// strip that scrolls sideways.
// The photographs of a room that may be shown: the real ones; while there are none, only the first picture (it renders as the branded placeholder).
// While there are none, the photographs of the outside of the rooms (rooms.mjs `outside`) stand in, always with a note that says so.
const interiors = (r) => r.images.filter((k) => images[k] && images[k].kind === "room" && !images[k].placeholder);
const hasInterior = (r) => interiors(r).length > 0;
const roomPhotos = (r, max = 99) => (hasInterior(r) ? interiors(r) : r.outside).slice(0, max);
// A room's photographs as a carousel: a scroll-snap strip (swipe on touch, arrow keys when focused), previous/next buttons, a position
// counter, and every photo opens in the lightbox (data-gallery). Without JavaScript it is a strip that scrolls sideways.
function roomCarousel(t, r, { sizes = "(min-width: 900px) 56vw, 92vw", cls = "" } = {}) {
  const L = t.lang;
  const C = t.carousel;
  const imgs = roomPhotos(r);
  const n = imgs.length;
  return `<div class="carousel ${cls}" data-carousel role="group" aria-roledescription="${esc(C.role)}" aria-label="${esc(fmt(C.label, { room: r.name[L] }))}">
    <div class="cr-track" data-cr-track data-gallery tabindex="0">${imgs
      .map((k, i) => `<div class="cr-slide" role="group" aria-roledescription="${esc(C.slide)}" aria-label="${esc(fmt(C.count, { n: i + 1, total: n }))}"><a class="cr-link" href="${imgUrl(k, 1600)}" data-lb-src="${imgUrl(k, 1600)}" aria-label="${esc(fmt(t.land.gallery.open, { alt: images[k].alt[L] }))}">${figure(t, k, { sizes, decorative: true, caption: images[k].alt[L] })}</a></div>`)
      .join("")}</div>
    ${n > 1 ? `<div class="cr-controls"><button class="cr-btn" type="button" data-cr-prev aria-label="${esc(C.prev)}">${icon("left")}</button><p class="cr-count" data-cr-count aria-live="polite">1 / ${n}</p><button class="cr-btn" type="button" data-cr-next aria-label="${esc(C.next)}">${icon("right")}</button></div>` : ""}
  </div>`;
}

const mapsLink = () => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.geo ? `${site.geo.lat},${site.geo.lng}` : site.mapQuery)}`;

// ---------- Booking card (hero): request straight to WhatsApp ----------
// `prefix` keeps ids unique when two cards share a page; `hero` is the home hero panel: it starts collapsed (just the two mode buttons) and opens when the visitor picks one.
export function bookingCard(t, { prefix = "bc", hero = false, bar = false } = {}) {
  const lean = hero || bar; // the hero panel and the stay page bar ask only for what the team needs first
  const q = t.home.quick;
  const timeOpts = timeOptions(t, { selected: "19:30" });
  const fld = (label, control) => `<label class="bc-field"><span>${esc(label)}</span>${control}</label>`;
  // Quantities are number fields: the picker draws a stepper over them, and without JavaScript they still work.
  const qty = (name, max, { min = 1, value = 2, one = q.person, many = q.persons } = {}) => `<input type="number" name="${name}" min="${min}" max="${max}" value="${value}" inputmode="numeric" data-pick="number" data-unit-one="${esc(one)}" data-unit-many="${esc(many)}">`;
  const f = t.form;
  const tabT = `<button type="button" role="tab" aria-selected="false" aria-controls="${prefix}-table" data-bc-tab="table">${icon("cutlery")}${esc(hero ? q.heroTabTable : q.tabTable)}</button>`;
  const tabR = `<button type="button" role="tab" aria-selected="false" aria-controls="${prefix}-room" data-bc-tab="room">${icon("bed")}${esc(hero ? q.heroTabRoom : q.tabRoom)}</button>`;
  return `<form class="booking-card${hero ? " is-hero" : ""}${bar ? " is-bar" : ""}" data-quick-wa novalidate${bar ? " data-default=\"room\"" : ""} aria-label="${esc(q.label)}">
    <div class="bc-tabs" role="tablist">
      ${hero ? tabR + tabT : tabT + tabR}
    </div>
    <p class="bc-hint" data-bc-hint>${esc(q.hint)}</p>
    <div class="bc-row" id="${prefix}-table" role="tabpanel" data-bc-panel="table" hidden>
      ${fld(q.date, `<input type="date" name="date" data-pick="date">`)}
      ${fld(q.time, `<select name="time" data-pick="time">${timeOpts}</select>`)}
      ${fld(q.people, qty("people", 20))}
      ${lean ? "" : fld(`${f.name} (${f.optional})`, `<input type="text" name="tName" autocomplete="name" maxlength="80">`)}
      ${lean ? "" : `<label class="bc-field bc-wide"><span>${esc(f.notes)} (${esc(f.optional)})</span><input type="text" name="tNotes" maxlength="200" placeholder="${esc(f.notesPlaceholder)}"></label>`}
      <button class="btn btn-terra btn-lg bc-submit" type="submit">${icon("whatsapp")}${esc(hero ? q.heroSubmitTable : q.submitTable)}</button>
    </div>
    <div class="bc-row" id="${prefix}-room" role="tabpanel" data-bc-panel="room" hidden>
      ${fld(q.checkIn, `<input type="date" name="checkIn" data-pick="in">`)}
      ${fld(q.checkOut, `<input type="date" name="checkOut" data-pick="out">`)}
      ${fld(f.adults, qty("adults", 20, { one: f.adultOne, many: f.adultMany }))}
      ${fld(f.children, qty("children", 10, { min: 0, value: 0, one: f.childOne, many: f.childMany }))}
      ${fld(q.room, `<select name="room" data-pick="select"><option value="">${esc(q.roomAny)}</option>${rooms.map((r) => `<option value="${r.id}">${esc(r.name[t.lang])}</option>`).join("")}</select>`)}
      ${lean ? "" : fld(`${f.name} (${f.optional})`, `<input type="text" name="rName" autocomplete="name" maxlength="80">`)}
      ${lean ? "" : `<label class="bc-field bc-wide"><span>${esc(f.notes)} (${esc(f.optional)})</span><input type="text" name="rNotes" maxlength="200" placeholder="${esc(f.notesPlaceholder)}"></label>`}
      <button class="btn btn-terra btn-lg bc-submit" type="submit">${icon("whatsapp")}${esc(bar ? t.home.hero.ctaRoom : hero ? q.heroSubmitRoom : q.submitRoom)}</button>
    </div>
    <p class="bc-error" role="alert" hidden data-bc-error></p>
    <p class="bc-note">${site.responseTime ? esc(site.responseTime[t.lang]) : esc(t.contact.responsePending)} ${site.payInPerson ? esc(t.form.payNote) : ""}</p>
  </form>`;
}

// ---------- Full forms (restaurant and stay pages) ----------
// Reservation times as <option>s, grouped by part of the day (the time picker reads data-group and data-label).
function timeOptions(t, { selected = "", placeholder = "" } = {}) {
  const part = { morning: t.pick.morning, afternoon: t.pick.afternoon, evening: t.pick.evening };
  return (
    (placeholder ? `<option value="">${esc(placeholder)}</option>` : "") +
    reservationSlots()
      .map((h) => `<option value="${h}" data-group="${esc(part[slotPeriod(h)])}" data-label="${h}"${h === selected ? " selected" : ""}>${esc(part[slotPeriod(h)])} · ${h}</option>`)
      .join("")
  );
}

function field({ id, label, type = "text", name, attrs = "", hint = "", optional = "", full = false, control = "" }) {
  const describedBy = [hint ? `${id}-hint` : "", `${id}-err`].filter(Boolean).join(" ");
  return `<div class="field${full ? " is-full" : ""}">
    <label for="${id}">${esc(label)}${optional ? ` <span class="opt">(${esc(optional)})</span>` : ""}</label>
    ${control
      ? control.replace("<select ", `<select id="${id}" name="${name}" aria-describedby="${describedBy}" `)
      : type === "textarea"
      ? `<textarea id="${id}" name="${name}" rows="3" ${attrs} aria-describedby="${describedBy}"></textarea>`
      : `<input id="${id}" name="${name}" type="${type}" ${attrs} aria-describedby="${describedBy}">`}
    ${hint ? `<p class="hint" id="${id}-hint">${esc(hint)}</p>` : ""}
    <p class="error" id="${id}-err" aria-live="polite"></p>
  </div>`;
}

function formFooter(t, submitLabel) {
  return `<div class="form-errors" role="alert" hidden data-form-errors>${esc(t.form.errorsTitle)}</div>
    <div class="form-actions">
      <button class="btn btn-terra btn-lg" type="submit">${icon("whatsapp")}<span data-submit-label>${esc(submitLabel)}</span></button>
      ${responseLine(t)}
    </div>
    <p class="form-note">${esc(t.form.note)}${site.payInPerson ? ` ${esc(t.form.payNote)}` : ""}</p>`;
}



// ---------- Shared blocks ----------
// ---------- Menu: dish cards, category bar, search ----------
const normalize = (v) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// A dish can be ordered when it has a price: its own, or one per size (chips).
const sizePriced = (d) => d.options.find((g) => g.choices.some((c) => c.price != null));
const canOrder = (d) => d.available !== false && (d.price != null || Boolean(sizePriced(d)));

// Price on a card: the dish price, or each size with its price, or "price to be confirmed".
function dishPrice(t, d) {
  const sized = sizePriced(d);
  if (sized) return sized.choices.map((c) => `${esc(c.label[t.lang])} <b>${money(c.price)}</b>`).join(" · ");
  return d.price != null ? `<b>${money(d.price)}</b>` : esc(t.common.priceTbc);
}

// Every dish has its own photo slot: src/assets/img/pratos/<dish id>-640.jpg (4:3, 640 px wide; add <id>-1080.jpg for
// sharper screens). When the restaurant's photo of that dish is there, it is shown; until then the slot shows a quiet
// "photo coming soon" tile with the dish's initial, never a stock or AI picture standing in for the real dish.
// The build lists every slot and its status in docs/FOTOS-PRATOS.md.
export const dishPhotoFile = (d, w = 640) => new URL(`./assets/img/pratos/${d.id}-${w}.jpg`, import.meta.url);
function dishPhoto(t, d) {
  if (d.image) return figure(t, d.image, { sizes: "(min-width: 1000px) 28vw, (min-width: 600px) 45vw, 30vw", ratio: "4/3" });
  if (existsSync(dishPhotoFile(d))) {
    const big = existsSync(dishPhotoFile(d, 1080));
    const src = `/assets/img/pratos/${d.id}-640.jpg`;
    return `<figure class="media dish-photo"><img src="${src}"${big ? ` srcset="${src} 640w, /assets/img/pratos/${d.id}-1080.jpg 1080w" sizes="(min-width: 1000px) 28vw, (min-width: 600px) 45vw, 30vw"` : ""} alt="${esc(d.name)}" width="640" height="480" loading="lazy" decoding="async"></figure>`;
  }
  // ILLUSTRATIVE (openly licensed photo of a similar dish, tools/fotos-temporarias.mjs): only when site.dishPhotos.showIllustrative is on.
  if (site.dishPhotos.showIllustrative && existsSync(tempPhotoFile(d.id))) return tempPhoto(t, d.id, typeof d.name === "string" ? d.name : d.name[t.lang]);
  // PLACEHOLDER: the branded tile, which never pretends to show the dish.
  return brandedPhoto(t, d.category);
}
// No photograph of the dish yet: nothing is drawn in its place (see dcard).
function brandedPhoto() { return ""; }
const tempPhotoFile = (id, w = 640) => new URL(`./assets/img/pratos-temp/${id}-${w}.jpg`, import.meta.url);
function tempPhoto(t, id, name) {
  const src = `/assets/img/pratos-temp/${id}-640.jpg`;
  const big = existsSync(tempPhotoFile(id, 1080));
  return `<figure class="media dish-photo is-placeholder" data-ph="${esc(t.common.placeholderImage)}"><img src="${src}"${big ? ` srcset="${src} 640w, /assets/img/pratos-temp/${id}-1080.jpg 1080w" sizes="(min-width: 1200px) 22vw, (min-width: 600px) 45vw, 30vw"` : ""} alt="${esc(fmt(t.order.tempAlt, { name }))}" width="640" height="480" loading="lazy" decoding="async"></figure>`;
}

// A menu dish as a visual card: photograph, name, price. Everything else (description, the order button) lives in the dish dialog, which
// assets/js/order.js fills from the <template> below when the card is opened. The name is the one real control (a button stretched
// over the whole card), so the card is a single focus stop. `opts.tag`/`opts.provisional` serve the drinks.
const cardPrice = (t, d) => {
  const sized = sizePriced(d);
  if (sized) return sized.choices.filter((c) => c.price != null).map((c) => `<span class="dl-size"><small>${esc(c.label[t.lang])}</small> ${money(c.price)}</span>`).join("");
  return d.price != null ? money(d.price) : esc(t.common.priceTbc);
};
// One dish of the menu, set like a line of a printed menu: name, leader and price on one line, the description under them, the order
// button. A photograph appears only when it is the restaurant's own (dishPhoto); there is no stand-in and no empty frame.
function dcard(t, { name, search, photo, priceHtml, desc = "", tag = "", note = "", add = "", badges = [], off = false }) {
  return `<article class="dline${off ? " is-off" : ""}${photo ? " has-photo" : ""}" data-dish data-search="${esc(search)}">
      ${photo ? `<div class="dl-photo">${photo}</div>` : ""}
      <div class="dl-body">
        <div class="dl-head"><h3 class="dl-name">${esc(name)}</h3><i class="dl-leader" aria-hidden="true"></i><p class="dl-price">${priceHtml}</p></div>
        ${badges.length ? `<ul class="dl-badges">${badges.map((b) => `<li class="${esc(b[0])}">${esc(b[1])}</li>`).join("")}</ul>` : ""}
        ${tag ? `<p class="dl-tag">${esc(tag)}</p>` : ""}
        ${desc ? `<p class="dl-desc">${esc(desc)}</p>` : ""}
        ${note ? `<p class="dl-note">${esc(note)}</p>` : ""}
      </div>
      ${add}
    </article>`;
}

// One dish of the menu. \`image\` stays empty until the restaurant has a real photo of that dish: a card without a picture beats a
// picture of another dish. Descriptions are the ones in menu.mjs; a dish without one simply has none in its dialog.
function dishCard(t, d) {
  const L = t.lang;
  const O = t.order;
  const cat = categories.find((c) => c.id === d.category);
  const search = normalize([d.name, d.description?.en, d.description?.pt, cat.name.en, cat.name.pt].filter(Boolean).join(" "));
  const verb = O.add;
  // Verified labels only: "Vegetarian" comes from the menu's own Vegetarian section or an explicit `diet` entry; specials and unavailable
  // dishes are flags in menu.mjs. Nothing is inferred from a dish name, and allergens are only ever shown when listed in `allergens`.
  const diet = new Set([...(d.diet || []), ...(d.category === "vegetarian" ? ["vegetarian"] : [])]);
  const badges = [
    ...(d.special && d.available !== false ? [["is-special", O.special]] : []),
    ...(d.available === false ? [["is-off", O.unavailable]] : []),
    ...["vegetarian", "vegan", "spicy", "seafood"].filter((k) => diet.has(k)).map((k) => ["is-diet", O.diet[k]]),
    ...(d.allergens && d.allergens.length ? [["is-allergen", fmt(O.allergens, { list: d.allergens.map((a) => a[L] || a).join(", ") })]] : []),
  ];
  return dcard(t, {
    badges, off: d.available === false,
    id: d.id, name: d.name, search, photo: dishPhoto(t, d),
    priceHtml: `<b class="${canOrder(d) ? "" : "is-tbc"}">${cardPrice(t, d)}</b>`,
    priceFull: dishPrice(t, d),
    desc: d.description ? d.description[L] : "",
    add: canOrder(d) ? `<button class="d-add" type="button" data-add="${d.id}" aria-label="${esc(verb)}: ${esc(d.name)}${d.options.length ? ` (${esc(O.withChoices)})` : ""}"${d.options.length ? ' aria-haspopup="dialog"' : ""}><span data-add-label>${icon("plus")}<span>${esc(verb)}</span></span></button>` : "",
  });
}

// The drinks (src/data/sample-drinks.mjs): photograph, name and a PROVISIONAL price. The restaurant has not sent its drinks list, so
// every name and price here is an estimate to be validated by Carlos (docs/PRECOS-PROVISORIOS-BEBIDAS.md is generated by the build and
// lists them all). They are labelled "provisional price" on the card's dialog and cannot be added to an order. Shown only while
// site.showSamples is true and the menu has no real drinks.
function sampleDrinksSection(t, cat) {
  const L = t.lang;
  const O = t.order;
  const order = Object.keys(cat.groups);
  const list = [...sampleDrinks].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  const groups = `<div class="menu-grid is-samples">${list.map((d) => dcard(t, {
    id: d.id, name: d.name[L],
    search: normalize(d.name.pt + " " + d.name.en + " " + cat.name.pt + " " + cat.name.en),
    photo: site.dishPhotos.showIllustrative && existsSync(tempPhotoFile(d.id)) ? tempPhoto(t, d.id, d.name[L]) : brandedPhoto(t, "drinks"),
    priceHtml: `<b>${money(d.price)}</b>`,
    priceFull: money(d.price),
    tag: cat.groups[d.group] && cat.groups[d.group][L] !== d.name[L] ? cat.groups[d.group][L] : "",
    note: O.provisionalNote,
  })).join("")}</div>`;
  return `<section class="menu-cat" id="cat-${cat.id}" data-cat="${cat.id}" aria-labelledby="cat-${cat.id}-title">
      <header class="menu-cat-head"><h3 id="cat-${cat.id}-title">${esc(cat.name[L])}</h3><p>${esc(O.sampleNote)}</p></header>
      ${groups}
    </section>`;
}



// The menu, set like a printed menu card: one sticky bar with the categories and the search, then each category under a centred title and
// two columns of dishes (name, dotted leader, price, description, ADD). No dish is hidden; a category with no dishes yet (the drinks,
// until the restaurant supplies them) is left out of the page and the bar.
function menuSection(t) {
  const L = t.lang;
  const O = t.order;
  const drinksCat = categories.find((c) => c.id === "drinks");
  const sampleDrinksOn = site.showSamples && drinksCat && !items.some((d) => d.category === "drinks");
  const shown = categories.filter((c) => items.some((d) => d.category === c.id) || (sampleDrinksOn && c === drinksCat));
  const count = (c) => items.filter((d) => d.category === c.id).length;
  const bar = shown.map((c, i) => `<li class="ls-item"><span class="ls-marker" aria-hidden="true"></span><a href="#cat-${c.id}" data-cat-link="${c.id}"><span class="ls-index" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><span class="ls-text">${esc(c.name[L])}</span>${count(c) ? `<small>${count(c)}</small>` : ""}</a></li>`).join("");
  const sections = shown
    .map((c) => (sampleDrinksOn && c === drinksCat ? sampleDrinksSection(t, c) : `<section class="menu-cat" id="cat-${c.id}" data-cat="${c.id}" aria-labelledby="cat-${c.id}-title">
      <header class="menu-cat-head"><h3 id="cat-${c.id}-title">${esc(c.name[L])}</h3><span class="mc-orn" aria-hidden="true"></span>${c.note ? `<p>${esc(c.note[L])}</p>` : ""}</header>
      ${c.groups
        ? Object.entries(c.groups)
            .map(([g, label]) => {
              const list = items.filter((d) => d.category === c.id && d.group === g);
              return list.length ? `<h4 class="menu-group">${esc(label[L])}</h4><div class="menu-grid">${list.map((d) => dishCard(t, d)).join("")}</div>` : "";
            })
            .join("")
        : `<div class="menu-grid">${items.filter((d) => d.category === c.id).map((d) => dishCard(t, d)).join("")}</div>`}
    </section>`))
    .join("");
  return `<section class="section menu" id="ementa" aria-labelledby="menu-title" data-menu>
  <div class="wrap menu-intro">
    <h2 id="menu-title" class="mi-title">${esc(t.restaurant.menuTitle)}</h2>
    <p class="mi-lead">${esc(t.restaurant.menuLead)}</p>
    <ul class="mi-notes">
      <li>${icon("cutlery")}<span>${esc(O.dineIn)}</span></li>
      <li>${icon("clock")}<span>${esc(menuNote[L])}</span></li>
      <li>${icon("info")}<span>${esc(O.allergyNote)}</span></li>
    </ul>
  </div>
  <div class="wrap menu-layout">
  <div class="menu-bar" data-menu-bar>
    <div class="menu-bar-in">
      <nav class="menu-tabs" aria-label="${esc(O.categories)}" data-menu-nav><ul>${bar}</ul><i class="mt-ink" aria-hidden="true" data-mt-ink></i></nav>
      <div class="menu-search">
        <label for="menu-search"><span class="sr-only">${esc(O.searchLabel)}</span>${icon("search")}</label>
        <input id="menu-search" type="search" placeholder="${esc(O.searchPlaceholder)}" autocomplete="off" enterkeyhint="search" data-menu-search>
        <button class="icon-btn" type="button" hidden data-menu-clear aria-label="${esc(O.clearSearch)}">${icon("close")}</button>
      </div>
    </div>
  </div>
  <div class="menu-body">
    <p class="sr-only" role="status" aria-live="polite" data-menu-status></p>
    ${sections}
    <p class="menu-empty" hidden data-menu-empty></p>
  </div>
  </div>
</section>`;
}

function infoGrid(t) {
  const L = t.lang;
  const h = t.home.location;
  const hours = site.restaurantHours.length ? site.restaurantHours.map((x) => `${x.days[L]} ${x.hours}`).join(" · ") : null;
  return `<dl class="info-grid"${rv(160)}>
    <div>${icon("pin")}<dt>${esc(h.address)}</dt><dd>${site.address.street ? `${esc(site.address.street)}<br>${esc(site.address.district[L])}<br>` : `${esc(site.address.locality)}, `}${esc(site.address.region)}, ${esc(site.address.country)}</dd></div>
    ${hours ? `<div>${icon("clock")}<dt>${esc(h.hours)}</dt><dd>${esc(h.restaurant)}: ${esc(hours)}${site.receptionHours ? `<br>${esc(h.reception)}: ${esc(site.receptionHours[L])}` : ""}</dd></div>` : ""}
    ${site.whatsapp ? `<div>${icon("whatsapp")}<dt>${esc(t.common.whatsapp)}</dt><dd><a href="${waLink(t.form.waHello)}" target="_blank" rel="noopener">${esc(fmtPhone(site.whatsapp))}</a></dd></div>` : ""}
    ${site.email ? `<div>${icon("mail")}<dt>${esc(t.common.email)}</dt><dd><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></dd></div>` : ""}
  </dl>`;
}

// FAQ: answers come only from what is confirmed on the site (hours and the phone number are read from site.mjs).
const faqFill = (t, a) => {
  const hours = site.restaurantHours.map((h) => `${h.days[t.lang]} ${h.hours}`).join(" · ");
  const price = [...new Set(rooms.map((r) => r.price).filter(Boolean))].join(" / ") || t.common.priceTbc;
  return a.replace("{hours}", hours || t.common.hoursTbc).replace("{price}", price).replace("{phone}", site.whatsapp ? fmtPhone(site.whatsapp) : "");
};
const faqAll = (t) => t.faq.cats.flatMap((c) => c.items);
const faqIndex = (t) => `<nav class="faq-index" aria-label="${esc(t.faq.indexLabel)}"><ul>${t.faq.cats.map((c, i) => `<li><a href="#faq-${i}">${esc(c.name)}</a></li>`).join("")}</ul></nav>`;
function faqBlock(t) {
  const id = (i) => `faq-${i}`;
  return `<div class="faq">${t.faq.cats
    .map((c, i) => `<section class="faq-cat" id="${id(i)}" aria-labelledby="${id(i)}-h"><h3 class="faq-cat-title" id="${id(i)}-h">${esc(c.name)}</h3>${c.items
      .map((it) => `<details><summary><span>${esc(it.q)}</span>${icon("plus")}</summary><div class="faq-a"><p>${esc(faqFill(t, it.a))}</p></div></details>`)
      .join("")}</section>`)
    .join("")}</div>`;
}

const faqLd = (t) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqAll(t).map((it) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: faqFill(t, it.a) } })),
});


// ================= HOME =================
// The homepage is one day at the coast, told in sections that each have their own composition:
// the hero, a diptych that sends people to eat or to sleep, the menu, a slow breakfast, rooms that open
// like an accordion, a day that changes colour as you scroll, culture on terracotta, and a real map.


const mapQuery = () => (site.geo ? `${site.geo.lat},${site.geo.lng}` : site.mapQuery);
// The Google map, shown straight away: the frame is lazy, so it loads only as it nears the screen and never holds up the page.
// The address stays beside it in plain text, and directions open in Google Maps.
function mapFacade(t, cls = "") {
  return `<figure class="map-frame map-live ${cls}">
      <iframe src="${esc(mapEmbed())}" title="${esc(t.location.mapTitle)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
      <figcaption class="map-bar"><span>${icon("pin")}Lauhata · ${esc(site.address.region)}, ${esc(site.address.country)}</span><a class="text-link" href="${mapsLink()}" target="_blank" rel="noopener">${esc(t.common.openMaps)}${icon("arrow-up-right")}</a></figcaption>
    </figure>`;
}
const mapEmbed = () => `https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&z=15&output=embed`;
const directionsLink = () => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery())}`;









// The last invitation before the footer: the real aerial view of the coast, one line and the two separate actions
// (a room request and a table request), so it is clear which one each button starts.
function finalSection(t, key = "aerialCoast", { panel = false } = {}) {
  const F = t.land.final;
  const L = t.lang;
  const RS = t.land.resort;
  if (panel) {
    return `<section class="scene final-cta has-panel" id="momento" aria-labelledby="final-title">
  <div class="scene-media">${figure(t, key, { sizes: COVER, decorative: true })}</div>
  <div class="wrap scene-text fp-grid">
    <div class="fp-copy">
      <h2 id="final-title" class="scene-line final-line">${esc(F.line)}</h2>
      <p class="final-lead">${esc(F.lead)}</p>
      <a class="text-link on-dark" href="${href("contact", L)}">${esc(RS.ctaContact)}${icon("arrow")}</a>
    </div>
    <div class="fp-panel">
      <a class="fp-row is-primary" href="${href("contact", L)}" data-book-open="table"><span class="fp-ic">${icon("cutlery")}</span><span class="fp-tx"><strong>${esc(RS.panelTable[0])}</strong><small>${esc(RS.panelTable[1])}</small></span>${icon("arrow")}</a>
      <a class="fp-row" href="${href("contact", L)}" data-book-open="room"><span class="fp-ic">${icon("bed")}</span><span class="fp-tx"><strong>${esc(RS.panelRoom[0])}</strong><small>${esc(RS.panelRoom[1])}</small></span>${icon("arrow")}</a>
      <p class="fp-note">${esc(RS.panelNote)}</p>
    </div>
  </div>
</section>`;
  }
  return `<section class="scene final-cta" aria-labelledby="final-title">
  <div class="scene-media">${figure(t, key, { sizes: COVER, decorative: true })}</div>
  <div class="wrap scene-text">
    <p class="scene-note" data-fade>${esc(F.note)}</p>
    <h2 id="final-title" class="scene-line final-line">${esc(F.line)}</h2>
    <p class="final-lead" data-fade>${esc(F.lead)}</p>
    <div class="btn-row" data-fade>
      <a class="btn btn-terra btn-lg" href="${href("contact", L)}" data-book-open="room">${esc(F.stay)}${icon("arrow")}</a>
      <a class="btn btn-ghost-light btn-lg" href="${href("contact", L)}" data-book-open="table">${esc(F.eat)}</a>
      <a class="text-link on-dark" href="${href("contact", L)}">${esc(t.land.resort.ctaContact)}${icon("arrow")}</a>
    </div>
  </div>
</section>`;
}

// ================= HOME: hero, a short introduction, Comer & Ficar, a look at who we are, the invitation =================



// Comer & Ficar: the two things Lauhata offers, as two photographic panels of different weight with an ampersand
// between them. Each whole panel is one link. The photos are keys here so the restaurant's and the rooms' own
// photographs can replace the illustrative ones in one place (they keep their "Illustrative image" tag until then).

// Guest reviews: no review text is copied (that needs the reviewers' and the platform's permission). The section invites
// visitors to read them on the real Tripadvisor listing; rating and count appear only once set in site.reviews.
// The last section of the home page, by the owner's choice. Two sources, kept apart: the Tripadvisor listing (a link, with
// rating and count only when filled in site.reviews) and feedback left on this site and approved by Lauhata
// (src/data/reviews.mjs). The feedback form sends the text to Lauhata on WhatsApp; nothing is published automatically.
export function about(t) {
  const L = t.lang;
  const A = t.land.aboutPage;
  const C = t.land.culture;
  const K = kitchenHours() || {};
  const bc = breadcrumbs(t, [{ name: t.nav.story, path: href("about", L) }]);
  const chapters = [
    ["eat", "restaurantBeach", href("restaurant", L), A.chapters.menu],
    ["stay", "stayWalkway", href("stay", L), A.chapters.suites],
    ["coast", "coastVillage", href("discover", L), A.chapters.discover],
  ];
  const body = `
${pageHero(t, { title: A.title, lead: t.home.statement, image: "beachFront", pos: "50% 62%", cls: "is-bright" })}

<section class="section st-what" aria-labelledby="ab-what-title">
  <div class="wrap st-what-grid">
    <div class="st-what-text">
      <h2 id="ab-what-title" class="ab-title">${esc(A.whatTitle)}</h2>
      <p class="st-lead">${esc(A.what)}</p>
      <p class="st-who">${esc(A.who)}</p>
    </div>
    <figure class="st-what-photo" data-tide>${figure(t, "seaCanoe", { sizes: "(min-width: 900px) 40vw, 92vw", credit: true })}</figure>
  </div>
</section>

<section class="section st-people" aria-labelledby="abc-people">
  <div class="wrap st-people-grid">
    <h2 id="abc-people" class="st-quote">${esc(C.title1)} ${esc(C.title2)} ${esc(C.titleAccent)}.</h2>
    <div>
      <p>${esc(C.body)}</p>
      <p>${esc(A.chapters.peopleBody)}</p>
      <a class="text-link on-dark" href="${href("home", L, "#opinioes")}">${esc(A.chapters.reviews)}</a>
    </div>
  </div>
</section>

<section class="st-chapters" aria-label="${esc(A.whatTitle)}">
  ${chapters.map(([k, img, link, label], i) => `<article class="stc stc-${k}${i % 2 ? " is-flip" : ""}" aria-labelledby="abc-${k}">
    <figure class="stc-media" data-tide>${figure(t, img, { sizes: "(min-width: 900px) 60vw, 100vw", cls: "drift" })}</figure>
    <div class="stc-text">
      <h2 id="abc-${k}" class="abc-title">${esc(A.chapters[k + "Title"])}</h2>
      <p>${esc(fmt(A.chapters[k + "Body"], K))}</p>
      <a class="text-link" href="${link}">${esc(label)}</a>
    </div>
  </article>`).join("")}
</section>

<section class="section st-facts" aria-labelledby="st-facts-title">
  <div class="wrap st-facts-grid">
    <div>
      <h2 id="st-facts-title" class="ab-title">${esc(A.valuesTitle)}</h2>
      <ul class="st-values">${C.themes.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ul>
    </div>
    <div>
      <h3 class="h-small">${esc(A.factsTitle)}</h3>
      <dl class="room-sheet ab-facts">${A.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    </div>
  </div>
</section>`;
  return { page: "about", title: t.meta.about.title, description: t.meta.about.description, path: href("about", L), alt: href("about", other(L)), preload: "beachFront", hero: true, ld: [bc.ld], body };
}

// Experiences: no calendar, packages, capacities or prices are published (none are confirmed). The page shows where a gathering takes place
// (two real photographs, said as such), the occasions a guest can suggest (each one fills the form), how an enquiry becomes an agreed day
// (the line is dashed until the team confirms, then solid), and the enquiry itself, which goes to WhatsApp like every other request.
export function events(t) {
  const L = t.lang;
  const E = t.land.eventsPage;
  const bc = breadcrumbs(t, [{ name: t.nav.events, path: href("events", L) }]);
  const occ = E.kinds.slice(0, -1).map((k, i) => [k, E.kindLines[i]]);
  const EL = t.land.resort.hm.evLabels;
  const body = `
${pageHero(t, { title: E.title, lead: E.lead, image: "sunsetPalms", pos: "50% 40%", ctas: `<div class="btn-row"><a class="btn btn-terra btn-lg" href="#pedido">${esc(E.cta)}</a><a class="btn btn-ghost-light btn-lg" href="#como">${esc(E.howLink)}</a></div>` })}

<section class="section xp" id="como" aria-labelledby="ev-how-title">
  <div class="wrap">
    <div class="xp-head">
      <div>${hmLabel(EL[0])}<h2 id="ev-how-title" class="hm-h2" data-fade>${esc(E.howTitle)}</h2></div>
      <p>${esc(E.howLead)}</p>
    </div>
    <ol class="xp-steps">${E.steps.map(([h, p], i) => `<li class="xp-step${i === 2 ? " is-confirm" : ""}${i === 3 ? " is-day" : ""}"><span class="xp-node" aria-hidden="true"></span><span class="xp-num" aria-hidden="true">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ol>
    <ul class="xp-key">
      <li class="is-ask"><span aria-hidden="true"></span>${esc(E.keyAsk)}</li>
      <li class="is-ok"><span aria-hidden="true"></span>${esc(E.keyOk)}</li>
    </ul>
  </div>
</section>

<section class="section xo" aria-labelledby="ev-types-title">
  <div class="wrap xo-grid">
    <figure class="xo-media">
      <div class="xo-main" data-tide>${figure(t, "beachFront", { sizes: "(min-width: 900px) 44vw, 92vw" })}</div>
      <div class="xo-inset" data-tide>${figure(t, "sunsetGarden", { sizes: "(min-width: 900px) 22vw, 46vw" })}</div>
      <figcaption>${esc(E.photoCap)}</figcaption>
    </figure>
    <div class="xo-copy">
      ${hmLabel(EL[1])}<h2 id="ev-types-title" class="hm-h2" data-fade>${esc(E.typesTitle)}</h2>
      <p class="xo-lead">${esc(E.typesLead)}</p>
      <ul class="xo-list">${occ.map(([k, line]) => `<li><a href="#pedido" data-event-kind="${esc(k)}"><span class="xo-name">${esc(k)}</span><span class="xo-line">${esc(line)}</span><span class="xo-go">${esc(E.suggest)}${icon("arrow")}</span></a></li>`).join("")}</ul>
      <p class="xo-other">${esc(E.other)}</p>
    </div>
  </div>
</section>

<section class="section booking ev-form ev-invite" id="pedido" aria-labelledby="ev-form-title">
  <figure class="ev-bg" aria-hidden="true">${figure(t, "sunsetSea", { sizes: "100vw", decorative: true, cls: "drift" })}</figure>
  <div class="ev-shade" aria-hidden="true"></div>
  <div class="wrap booking-grid">
    <div class="ev-side">
      ${hmLabel(EL[2], "is-light")}<h2 id="ev-form-title" class="hm-h2 is-light" data-fade>${esc(E.formTitle)}</h2>
      <p class="body-text">${esc(E.formLead)}</p>
      <h3 class="ev-next-title">${esc(E.nextTitle)}</h3>
      <ol class="ev-next">${E.next.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      <p class="ev-expect">${esc(E.expect)}</p>
    </div>
    <div class="form-card hm-inv">
      <div class="hm-inv-in">
        <svg class="hm-inv-mark" viewBox="0 0 64 28" aria-hidden="true"><path d="M8 22h48" /><path d="M18 22a14 14 0 0 1 28 0" /><path d="M32 3v4M15 9l2.8 2.8M49 9l-2.8 2.8" /></svg>
        <p class="hm-inv-k">${esc(t.land.resort.hm.invLabel)}</p>
        ${eventForm(t)}
      </div>
    </div>
  </div>
</section>`;
  return { page: "events", title: t.meta.events.title, description: t.meta.events.description, path: href("events", L), alt: href("events", other(L)), preload: "sunsetPalms", hero: true, ld: [bc.ld], body };
}

// A general message by WhatsApp, with the subject chosen first.
function contactForm(t) {
  const C = t.land.contactForm;
  const f = t.form;
  return `<form class="booking-form" data-booking="contact" novalidate data-wa="${esc(C.wa)}" data-err-message="${esc(C.errMessage)}">
    <div class="form-grid">
      ${field({ id: "cw-topic", name: "topic", label: C.topic, control: `<select data-pick="select" data-icon="mail">${C.topics.map((x) => `<option>${esc(x)}</option>`).join("")}</select>`, full: true })}
      ${field({ id: "cw-name", name: "name", label: f.name, attrs: 'autocomplete="name" required maxlength="80"', full: true })}
      ${field({ id: "cw-email", name: "email", type: "email", label: f.email, optional: f.optional, attrs: 'autocomplete="email" maxlength="120"' })}
      ${field({ id: "cw-phone", name: "phone", type: "tel", label: f.phone, optional: f.optional, attrs: 'autocomplete="tel" maxlength="40" inputmode="tel"' })}
      ${field({ id: "cw-message", name: "message", type: "textarea", label: C.message, attrs: 'required minlength="10" maxlength="1500" rows="5"', full: true })}
    </div>
    ${formFooter(t, C.submit)}
  </form>`;
}

// The event enquiry: one short form (occasion, preferred date, alternative date, preferred time, guests and an optional note). Sending
// checks the fields, prepares the WhatsApp message and opens Lauhata's chat; the planning is done there, with the team.
function eventForm(t) {
  const E = t.land.eventsPage;
  const S = E.short;
  const kinds = E.kinds.map((o) => `<option>${esc(o)}</option>`).join("");
  return `<form class="booking-form ev-short" data-booking="event" data-short data-wa="${esc(S.wa)}" data-alt-label="${esc(S.altLabel)}" data-notes-label="${esc(S.notes)}" novalidate>
    <div class="form-grid">
      ${field({ id: "ev-kind", name: "kind", label: S.occasion, control: `<select data-pick="select" data-icon="star">${kinds}</select>`, full: true })}
      ${field({ id: "ev-date", name: "date", type: "date", label: S.date, attrs: 'required data-pick="date"' })}
      ${field({ id: "ev-alt", name: "altDate", type: "date", label: S.altDate, optional: t.form.optional, attrs: 'data-pick="date"' })}
      ${field({ id: "ev-time", name: "time", label: S.time, control: `<select data-pick="time" required>${timeOptions(t, { placeholder: t.pick.chooseTime })}</select>` })}
      ${field({ id: "ev-people", name: "people", type: "number", label: S.guests, attrs: `required min="1" max="300" value="10" inputmode="numeric" data-pick="number" data-unit-one="${esc(t.home.quick.person)}" data-unit-many="${esc(t.home.quick.persons)}"` })}
      ${field({ id: "ev-notes", name: "notes", type: "textarea", label: S.notes, optional: t.form.optional, attrs: `maxlength="600" rows="3" placeholder="${esc(S.notesHint)}"`, full: true })}
    </div>
    <div class="form-errors" role="alert" hidden data-form-errors>${esc(t.form.errorsTitle)}</div>
    <div class="form-actions"><button class="btn btn-terra btn-lg" type="submit">${icon("whatsapp")}<span data-submit-label>${esc(S.submit)}</span></button></div>
    <p class="form-note">${esc(S.note)}</p>
  </form>`;
}

// One continuous collection on a tight grid (four columns on a laptop, two on a phone), the tiles in four shapes: a square, a tall one
// (two rows), a wide one (two columns) and a large one (two by two). The order and the shapes are chosen so the grid closes with no holes,
// The tall frames crop each photograph around its subject (the focal point below); every photograph opens whole in the lightbox, and its
// caption shows on a real pointer.
const GALLERY = [
  // [key, shape, focal point]
  ["beachFront", "big", "50% 55%"],
  ["heroPortrait", "tall", "50% 50%"],
  ["restaurantBeach", "tall", "46% 50%"],
  ["aerialGarden", "sq", "50% 50%"],
  ["coastMountains", "wide", "50% 58%"],
  ["stayVeranda", "sq", "40% 50%"],
  ["stayEntrance", "tall", "50% 50%"],
  ["stayWalkway", "sq", "45% 50%"],
  ["stayGarden", "wide", "50% 50%"],
  ["aerialTop", "sq", "50% 50%"],
  ["@film", "wide", "50% 50%"],
  ["sunsetPalmsHigh", "tall", "50% 50%"],
  ["sunsetSea", "big", "50% 50%"],
  ["sunsetPalms", "sq", "55% 50%"],
  ["sunsetGarden", "sq", "50% 50%"],
  ["coastVillage", "big", "50% 50%"],
  ["seaCanoe", "tall", "50% 50%"],
  ["ruinsAerial", "sq", "50% 50%"],
  ["ruinsTop", "sq", "50% 50%"],
];
export function gallery(t) {
  const L = t.lang;
  const G = t.land.galleryPage;
  const bc = breadcrumbs(t, [{ name: t.nav.gallery, path: href("gallery", L) }]);
  const photos = GALLERY.filter(([k]) => k[0] !== "@").length;
  const SIZES = { sq: "(min-width: 700px) 24vw, 48vw", tall: "(min-width: 700px) 24vw, 48vw", wide: "(min-width: 700px) 48vw, 96vw", big: "(min-width: 700px) 48vw, 96vw" };
  const tile = ([k, shape, pos]) => {
    if (k === "@film") {
      return `<li class="gx-item gx-film is-${shape}" style="--p:${pos}">
      <div class="gx-frame"><video muted loop playsinline preload="none" data-poster="${imgUrl("heroFilmCover", 1080)}" aria-label="${esc(G.filmLabel)}" data-gx-film><source src="${site.heroVideo}" type="video/mp4"></video>
      <button class="gx-film-btn" type="button" data-gx-film-btn aria-pressed="false" data-play="${esc(G.filmPlay)}" data-pause="${esc(G.filmPause)}">${icon("play")}${icon("pause")}<span>${esc(G.filmPlay)}</span></button></div>
      <p class="gx-cap">${esc(G.filmCap)}</p>
    </li>`;
    }
    return `<li class="gx-item is-${shape}" style="--p:${pos}">
      <a class="gx-frame" href="${imgUrl(k, 1600)}" data-lb-src="${imgUrl(k, 1600)}" aria-label="${esc(fmt(t.land.gallery.open, { alt: images[k].alt[L] }))}">${figure(t, k, { sizes: SIZES[shape] })}</a>
      <p class="gx-cap">${esc(images[k].alt[L])}</p>
    </li>`;
  };
  const body = `
${pageHero(t, { title: G.title, lead: G.lead, image: "seaCanoe", pos: "50% 50%", cls: "is-bright" })}

<section class="section gx" aria-labelledby="gx-title" data-gallery>
  <div class="wrap gx-head">
    <h2 id="gx-title" class="display">${esc(G.collection)}</h2>
    <p>${esc(fmt(G.count, { n: photos }))}</p>
  </div>
  <ul class="gx-list" data-view-label="${esc(G.view)}">${GALLERY.map(tile).join("")}</ul>
</section>`;
  return { page: "gallery", title: t.meta.gallery.title, description: t.meta.gallery.description, path: href("gallery", L), alt: href("gallery", other(L)), preload: "seaCanoe", hero: true, ld: [bc.ld], body };
}

// Discover shows three places (Nov 2026), each with a photo, in the order of discoverPage.places: Maubara Fort (Commons,
// illustrative), Aipelo prison ruins (Lauhata's own drone photo), Liquiçá town centre (Commons, illustrative).
const PLACE_PHOTOS = ["placeMaubaraFort", "ruinsAerial", "placeLiquicaCentre"];

// Every place and fact comes from the official tourism site (timorleste.tl, Liquiçá municipality page), credited on the page. The coast line
// is drawn from official coordinates and says its distances are straight lines. Lauhata does not run these visits.
export function discover(t) {
  const L = t.lang;
  const D = t.land.discoverPage;
  const bc = breadcrumbs(t, [{ name: t.nav.discover, path: href("discover", L) }]);
  const maps = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  // Straight-line distance from Lauhata's official coordinates, rounded: never presented as a road distance or a drive time.
  const km = (g) => {
    if (!g || !site.geo) return null;
    const R = 6371, rad = (x) => (x * Math.PI) / 180;
    const dLat = rad(g[0] - site.geo.lat), dLng = rad(g[1] - site.geo.lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(site.geo.lat)) * Math.cos(rad(g[0])) * Math.sin(dLng / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(a)));
  };
  // The coast as a line, west on the left and east on the right: Lauhata and every place that has official coordinates, set by longitude.
  const stops = [...D.places.filter((p) => p.geo).map((p) => ({ name: p.name, lng: p.geo[1], km: km(p.geo) })), { name: "Lauhata", lng: site.geo.lng, here: true }].sort((a, b) => a.lng - b.lng);
  const lo = stops[0].lng, hi = stops[stops.length - 1].lng;
  const coast = `<figure class="dl-coast" aria-labelledby="coast-title">
      <h2 id="coast-title" class="dl-coast-title">${esc(D.coastTitle)}</h2>
      <ol>${[...stops].reverse().map((s) => `<li class="${s.here ? "is-here" : ""}" style="--x:${(((s.lng - lo) / (hi - lo)) * 100).toFixed(1)}%"><b>${esc(s.name)}</b><span>${s.here ? esc(D.here) : `${s.km} km`}</span></li>`).join("")}</ol>
      <figcaption>${esc(D.coastNote)}</figcaption>
    </figure>`;
  const body = `
${pageHero(t, { title: D.title, lead: D.lead, image: "coastMountains", pos: "50% 60%", cls: "is-bright" })}

<section class="section dsc-intro" aria-labelledby="dsc-intro-title">
  <div class="wrap">
    <div class="dsc-intro-grid">
      <h2 id="dsc-intro-title" class="ab-title">${esc(D.introTitle)}</h2>
      <p class="st-lead">${esc(D.intro)}</p>
    </div>
    ${coast}
  </div>
</section>

<section class="section dsc-places" aria-labelledby="dsc-places-title">
  <div class="wrap"><h2 id="dsc-places-title" class="ab-title">${esc(D.placesTitle)}</h2></div>
  <div class="dg">${D.places.map((p, i) => `<article class="dg-place dg-${i}" aria-labelledby="dg-${i}">
    <figure class="dg-media" data-tide>${figure(t, PLACE_PHOTOS[i], { sizes: i === 1 ? "100vw" : "(min-width: 900px) 60vw, 100vw", credit: true })}</figure>
    <div class="dg-text">
      <h3 id="dg-${i}">${esc(p.name)}</h3>
      <p>${esc(p.text)}</p>
      ${km(p.geo) != null ? `<p class="dsc-km">${esc(fmt(D.distance, { km: km(p.geo) }))}</p>` : ""}
      <a class="text-link" href="${p.geo ? maps(p.geo.join(",")) : maps(p.map)}" target="_blank" rel="noopener" aria-label="${esc(D.mapLink)}: ${esc(p.name)}">${esc(D.mapLink)}</a>
    </div>
  </article>`).join("")}</div>
</section>

<section class="section dsc-advice" aria-labelledby="dsc-adv-title">
  <div class="wrap dsc-adv-grid">
    <div>
      <h2 id="dsc-adv-title" class="ab-title">${esc(D.adviceTitle)}</h2>
      <ul class="dsc-advice-list">${D.advice.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
      <p class="dsc-source"><a href="https://timorleste.tl/destinations/municipalities/liquica" target="_blank" rel="noopener">${esc(D.source)}</a></p>
      <a class="btn btn-terra btn-lg" href="${href("stay", L)}">${esc(D.cta)}</a>
    </div>
    <div>
      ${mapFacade(t, "dsc-map-frame")}
      <p class="dsc-source">${esc(D.geoSource)}</p>
    </div>
  </div>
</section>`;
  return { page: "discover", title: t.meta.discover.title, description: t.meta.discover.description, path: href("discover", L), alt: href("discover", other(L)), preload: "coastMountains", hero: true, ld: [bc.ld], body };
}



// What makes Lauhata special: six facts that are confirmed or can be seen in the photographs (PRODUCT.md), three by two.
const SPECIAL_ICONS = ["palm", "cutlery", "sunset", "leaf", "users", "heart"];
// Five of the questions of the contact page, with the same answers (same data), and the way to all of them.
const FAQ_HOME = [[0, 0], [1, 2], [0, 1], [2, 0], [2, 1]]; // [category, question]

// ================= HOME — "Coastal Editorial" (Nov 2026) =================
// One curated introduction to the whole place, in this order: the arrival (film + verified facts), what Lauhata is (three doors),
// why come (six confirmed facts), a day at the table, the kitchen, the rooms, gatherings, the coast around, what guests say,
// the questions people ask, and the invitation. Light and dark grounds alternate. Every fact comes from site.mjs, rooms.mjs,
// menu.mjs or the reviews data; nothing here is invented. Classes are prefixed `hm-` so the older home styles cannot leak in.
const hmLabel = (text, cls = "") => `<p class="hm-label ${cls}">${esc(text)}</p>`;
const hmTitle = (id, text, { cls = "", light = false } = {}) => `<h2 id="${id}" class="hm-h2${light ? " is-light" : ""} ${cls}" data-fade>${esc(text)}</h2>`;

// The facts rail along the foot of the hero: the verified platform scores, the room price, the kitchen hours and how a request works.
function heroRail(t, K) {
  const L = t.lang;
  const H = t.land.resort.hm;
  const R = t.reviews;
  const P = site.reviews || {};
  const num = (n) => String(n).replace(".", L === "pt" ? "," : ".");
  const prices = [...new Set(rooms.map((r) => r.price).filter(Boolean))];
  const items = [];
  ["tripadvisor", "booking"].filter((k) => P[k] && P[k].url && P[k].rating && P[k].count).forEach((k) => items.push(
    `<li><a class="hm-rail-i" href="${esc(P[k].url)}" target="_blank" rel="noopener" aria-label="${esc(R.platforms[k])}: ${esc(num(P[k].rating))}/${esc(String(P[k].scale))}, ${esc(fmt(R.countLong, { count: P[k].count }))}"><span class="hm-rail-v"><b>${esc(num(P[k].rating))}</b><small>/${esc(String(P[k].scale))}</small></span><span class="hm-rail-k">${esc(R.platforms[k])}${icon("arrow-up-right")}</span></a></li>`));
  if (prices.length === 1) items.push(`<li><a class="hm-rail-i" href="#quartos"><span class="hm-rail-v"><b>${esc(prices[0])}</b></span><span class="hm-rail-k">${esc(fmt(H.railRoomsVal, { price: "" }).trim())}</span></a></li>`);
  if (K.open) items.push(`<li><a class="hm-rail-i" href="#cozinha"><span class="hm-rail-k">${esc(H.railKitchen)}</span><span class="hm-rail-v"><b>${esc(K.open)}–${esc(K.close)}</b></span></a></li>`);
  items.push(`<li class="hm-rail-ask"><span class="hm-rail-i"><span class="hm-rail-k">${esc(H.railAsk)}</span><span class="hm-rail-v">${esc(H.railAskVal)}</span></span></li>`);
  return `<div class="hm-rail-wrap" data-fade style="--d:760ms"><ul class="wrap hm-rail" aria-label="${esc(H.railLabel)}">${items.join("")}</ul></div>`;
}

// What guests say: the two verified scores, set large, our own summaries of public reviews (never their words), the approved
// feedback left on this site (none yet), and the way to leave some. The feedback dialog is the same one the site always had.
function homeReviews(t) {
  const L = t.lang;
  const R = t.reviews;
  const FB = t.land.feedback;
  const RS = t.land.resort;
  const H = RS.hm;
  const P = site.reviews || {};
  const num = (n) => String(n).replace(".", L === "pt" ? "," : ".");
  const longDate = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString(L === "pt" ? "pt-PT" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const platforms = ["tripadvisor", "booking"].filter((k) => P[k] && P[k].url && P[k].rating && P[k].count);
  const bubbles = (rating, scale = 5) => `<span class="rv-bubbles" aria-hidden="true">${Array.from({ length: scale }, (_, i) => `<i style="--f:${Math.round(Math.max(0, Math.min(1, rating - i)) * 100)}%"></i>`).join("")}</span>`;
  const meter = (k) => k === "booking" ? `<span class="rv-bar" aria-hidden="true"><i style="--p:${Math.round((P[k].rating / P[k].scale) * 100)}%"></i></span>` : bubbles(P[k].rating, P[k].scale);
  const scores = platforms.map((k) => `<a class="hm-score" href="${esc(P[k].url)}" target="_blank" rel="noopener">
      <span class="hm-score-plat">${esc(R.platforms[k])}</span>
      <span class="hm-score-num">${esc(num(P[k].rating))}<small>${esc(fmt(R.outOf, { scale: P[k].scale }))}</small></span>
      ${meter(k)}
      <span class="hm-score-word">${esc(R.scoreWord[k])} · ${esc(fmt(R.countLong, { count: P[k].count }))}</span>
      <span class="hm-score-go">${esc(R.readAll)}${icon("arrow-up-right")}</span>
    </a>`).join("");
  const checked = [...new Set(platforms.map((k) => P[k].checked).filter(Boolean))];
  const approved = siteReviews.filter((r) => r && r.name && r.text);
  const stars = (n) => `<span class="rv-stars" role="img" aria-label="${esc(fmt(FB.stars, { n }))}">${Array.from({ length: 5 }, (_, i) => `<span class="rv-star-i${i < n ? " is-on" : ""}" aria-hidden="true">${icon("star")}</span>`).join("")}</span>`;
  const own = approved.length ? `<div class="rv-site"><h3 class="h-small">${esc(FB.siteLabel)}</h3><ul class="rv-list">${approved
    .map((r) => `<li><figure><blockquote lang="${esc(r.lang || L)}"><p>${esc(r.text)}</p></blockquote><figcaption>${stars(Math.max(1, Math.min(5, Number(r.rating) || 5)))}<span>${esc(r.name)}${r.experience ? ` · ${esc(r.experience[L] || "")}` : ""}${r.date ? ` · ${esc(r.date)}` : ""}</span></figcaption></figure></li>`)
    .join("")}</ul></div>` : "";
  const exp = FB.experiences.map((x) => `<option>${esc(x)}</option>`).join("");
  const rating = [5, 4, 3, 2, 1].map((n) => `<label class="rv-star"><input type="radio" name="rating" value="${n}"><span>${esc(fmt(FB.stars, { n }))}</span></label>`).join("");
  return `<section class="hm-sec hm-reviews" id="opinioes" aria-labelledby="rv-title">
  <div class="wrap">
    <header class="hm-split-head">
      <div>${hmLabel(H.labels.reviews)}${hmTitle("rv-title", R.title)}</div>
      ${checked.length ? `<p class="hm-rv-checked">${esc(fmt(R.checked, { date: checked.map(longDate).join(", ") }))}</p>` : ""}
    </header>
    <div class="hm-scores" data-stagger>
      ${scores || `<div class="rv-badge">${tripadvisorBadge(t, "is-large")}</div>`}
      <button type="button" class="hm-score hm-feedback" data-open-feedback aria-haspopup="dialog" aria-controls="rv-form"><span class="hm-score-plat">${esc(RS.rvOwnTitle)}</span><span class="hm-feedback-t">${esc(RS.rvOwnBody)}</span><span class="hm-feedback-go">${esc(RS.rvOwnCta)}${icon("arrow")}</span></button>
    </div>
    ${own}
  </div>
</section>
<dialog class="fb-dialog" id="rv-form" aria-labelledby="fb-title" data-fb-dialog>
  <header class="fb-head"><h2 id="fb-title">${esc(RS.rvOwnTitle)}</h2><button class="icon-btn" type="button" aria-label="${esc(t.common.close)}" data-fb-close>${icon("close")}</button></header>
  <p class="fb-lead">${esc(FB.lead)}</p>
  <form class="booking-form" data-booking="review" novalidate data-wa="${esc(FB.wa)}" data-err-name="${esc(FB.errors.name)}" data-err-rating="${esc(FB.errors.rating)}" data-err-text="${esc(FB.errors.text)}" data-err-consent="${esc(FB.errors.consent)}">
          <div class="form-grid">
            ${field({ id: "fb-name", name: "name", label: FB.name })}
            ${field({ id: "fb-exp", name: "experience", label: FB.experience, control: `<select data-pick="select" data-icon="star">${exp}</select>` })}
            <fieldset class="field is-full rv-rating"><legend>${esc(FB.rating)}</legend><div class="rv-stars-in">${rating}</div><p class="error" id="fb-rating-err" aria-live="polite"></p></fieldset>
            ${field({ id: "fb-text", name: "text", type: "textarea", label: FB.text, attrs: 'required minlength="20" maxlength="700"', full: true })}
            <div class="field is-full rv-consent"><label><input type="checkbox" name="consent"> <span>${esc(FB.consent)}</span></label><p class="error" aria-live="polite"></p></div>
            <div class="rv-hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
          </div>
          <div class="form-errors" role="alert" hidden data-form-errors>${esc(t.form.errorsTitle)}</div>
          <div class="form-actions"><button class="btn btn-dark btn-lg" type="submit">${icon("whatsapp")}<span data-submit-label>${esc(FB.submit)}</span></button></div>
          <p class="form-note">${esc(FB.note)}</p>
        </form>
</dialog>`;
}

// The two rooms as one coherent pair of cards: photograph, name and price on one line, the confirmed facts, the two actions.
function homeRooms(t) {
  const L = t.lang;
  const H = t.land.resort.hm;
  const shared = lodgingAmenities.filter((a) => a.group === "rooms");
  return `<div class="hm-room-grid">${rooms.map((r, n) => {
    const facts = [["users", r.capacity[L]], ["bed", r.beds[L]], ...(r.amenities || []).map((a) => [a.icon || AMEN_ICON[a.en] || "check", a[L]]), ...shared.map((a) => [a.icon, a[L]])];
    return `<article class="hm-room" aria-labelledby="rc-${r.id}" data-fade style="--d:${n * 120}ms">
      <a class="hm-room-media" href="${href("room:" + r.id, L)}" tabindex="-1" aria-hidden="true">${figure(t, roomPhotos(r)[0], { sizes: "(min-width: 900px) 44vw, 92vw" })}</a>
      <div class="hm-room-body">
        <div class="hm-room-head">
          <h3 class="hm-room-name" id="rc-${r.id}"><a href="${href("room:" + r.id, L)}">${esc(r.name[L])}</a></h3>
          <p class="hm-room-price"><strong>${esc(r.price || t.common.priceTbc)}</strong>${r.price ? `<span>${esc(H.perNight)}</span>` : ""}</p>
        </div>
        <p class="hm-room-desc">${esc(r.card[L])}</p>
        <ul class="hm-room-facts">${facts.map(([ic, label]) => `<li>${icon(ic)}<span>${esc(label)}</span></li>`).join("")}</ul>
        ${r.capacityPending ? `<p class="hm-room-pending">${esc(t.stay.capacityPending)}</p>` : ""}
        <div class="hm-room-actions"><a class="btn btn-terra" href="${href("contact", L)}" data-book-open="room" data-room-link="${r.id}" aria-label="${esc(t.home.hero.ctaRoom)}: ${esc(r.name[L])}">${esc(H.roomCta)}</a><a class="text-link" href="${href("room:" + r.id, L)}" aria-label="${esc(t.stay.viewRoom)}: ${esc(r.name[L])}">${esc(t.stay.viewRoom)}${icon("arrow")}</a></div>
      </div>
    </article>`;
  }).join("")}</div>`;
}

// The gatherings invitation on the home page: the events page's short enquiry, reduced to what the team needs first
// (occasion, date, time, guests). Same data-booking="event" data-short flow, so it opens the same WhatsApp message.
function homeEventForm(t) {
  const E = t.land.eventsPage;
  const S = E.short;
  const kinds = E.kinds.map((o) => `<option>${esc(o)}</option>`).join("");
  return `<form class="booking-form hm-inv-form" data-booking="event" data-short data-wa="${esc(S.wa)}" data-alt-label="${esc(S.altLabel)}" data-notes-label="${esc(S.notes)}" novalidate>
    <div class="form-grid">
      ${field({ id: "hev-kind", name: "kind", label: S.occasion, control: `<select data-pick="select" data-icon="star">${kinds}</select>`, full: true })}
      ${field({ id: "hev-date", name: "date", type: "date", label: S.date, attrs: 'required data-pick="date"' })}
      ${field({ id: "hev-time", name: "time", label: S.time, control: `<select data-pick="time" required>${timeOptions(t, { placeholder: t.pick.chooseTime })}</select>` })}
      ${field({ id: "hev-people", name: "people", type: "number", label: S.guests, attrs: `required min="1" max="300" value="10" inputmode="numeric" data-pick="number" data-unit-one="${esc(t.home.quick.person)}" data-unit-many="${esc(t.home.quick.persons)}"`, full: true })}
    </div>
    <div class="form-errors" role="alert" hidden data-form-errors>${esc(t.form.errorsTitle)}</div>
    <div class="form-actions"><button class="btn btn-terra btn-lg" type="submit">${icon("whatsapp")}<span data-submit-label>${esc(S.submit)}</span></button></div>
  </form>`;
}

// Why stay with us: six confirmed reasons (rooms.mjs, site.mjs), then the rest of the confirmed amenities as one quiet line.
function whyStay(t, K) {
  const L = t.lang;
  const H = t.land.resort.hm;
  const price = rooms.map((r) => r.price).find(Boolean) || "";
  const [bOpen, bClose] = String(K.breakfast || "").split("–");
  return `<section class="hm-sec hm-whystay" id="porque" aria-labelledby="why-title">
  <div class="wrap">
    <header class="hm-split-head">
      <div>${hmLabel(H.whyLabel)}<h2 id="why-title" class="hm-h2" data-fade>${esc(H.whyTitle)}</h2></div>
      <p class="hm-lead" data-fade>${esc(H.whyLead)}</p>
    </header>
    <ul class="hm-why-grid" data-stagger>${H.why.map(([ic, h, d], i) => `<li class="hm-why-i" style="--i:${i}"><span class="hm-why-ic">${icon(ic)}</span><h3>${esc(h)}</h3><p>${esc(fmt(d, { price, bOpen, bClose, close: K.close || "" }))}</p></li>`).join("")}</ul>
  </div>
</section>`;
}

export function home(t) {
  const L = t.lang;
  const LD = t.land;
  const RS = LD.resort;
  const H = RS.hm;
  const K = kitchenHours() || {};
  // From the kitchen: a PROVISIONAL editorial selection for variety (NOT best-sellers: there are no sales data; confirm with Carlos).
  // Names, texts and prices come from menu.mjs only.
  const fdIds = ["grilled-fish", "saute-prawns", "lauhata-special-fried-rice", "steak-bitoque", "satay-main", "chicken-curry", "tom-yum-prawns", "grilled-chicken"];
  const fd = fdIds.map((id) => items.find((d) => d.id === id)).filter(Boolean);
  const fdDish = (d, i) => {
    const verb = t.order.add;
    return `<li class="hm-dish" style="--i:${i}">
      <div class="hm-dish-text"><div class="hm-dish-head"><h3 class="hm-dish-name">${esc(d.name)}</h3><i class="hm-dish-leader" aria-hidden="true"></i><p class="hm-dish-price">${cardPrice(t, d)}</p></div>${d.description ? `<p class="hm-dish-desc">${esc(d.description[L])}</p>` : ""}</div>
      ${canOrder(d) ? `<button class="d-add hm-add" type="button" data-add="${d.id}" aria-label="${esc(verb)}: ${esc(d.name)}" title="${esc(verb)}"><span data-add-label>${icon("plus")}</span></button>` : ""}
    </li>`;
  };
  const hoursLine = site.restaurantHours.map((h) => `${esc(h.days[L])} <b>${esc(h.hours)}</b>`).join('<i aria-hidden="true"> · </i>');
  const kinds = LD.eventsPage.kinds.slice(0, 4);
  const body = `
<section class="cine-hero hx hm-hero" aria-labelledby="hero-title" data-hero>
  <div class="hx-bg">${figure(t, "heroFilmCover", { eager: true, sizes: "100vw", decorative: false, art: [{ key: "heroPortrait", media: "(max-width: 860px) and (orientation: portrait)" }] })}
    ${site.heroVideo ? `<video class="hx-video" muted playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1" data-hero-video data-src="${esc(site.heroVideo)}"></video>` : ""}</div>
  <div class="hx-shade" aria-hidden="true"></div>
  <div class="wrap hm-hero-in">
    <p class="hm-kicker" data-fade style="--d:160ms">${H.kicker.split(" · ").map((p) => `<span>${esc(p)}</span>`).join('<span class="hm-kicker-dot" aria-hidden="true"> · </span>')}</p>
    <h1 id="hero-title" class="hm-hero-title" data-split><span class="line">${esc(RS.heroTitle)}</span> <em class="line">${esc(RS.heroAccent)}</em></h1>
    <p class="hm-hero-lead" data-fade style="--d:460ms">${esc(RS.heroLine)}</p>
    <div class="hm-hero-cta" data-fade style="--d:600ms"><a class="btn btn-terra btn-lg" href="${href("contact", L)}" data-book-open="table">${icon("cutlery")}${esc(t.home.hero.ctaTable)}</a><a class="btn btn-ghost-light btn-lg" href="${href("contact", L)}" data-book-open="room">${icon("bed")}${esc(t.home.hero.ctaRoom)}</a></div>
  </div>
  ${heroRail(t, K)}
  ${site.heroVideo ? `<button class="hx-toggle" type="button" hidden data-hero-toggle data-pause="${esc(RS.filmPause)}" data-play="${esc(RS.filmPlay)}" aria-label="${esc(RS.filmPause)}" title="${esc(RS.filmPause)}">${icon("pause")}${icon("play")}</button>` : ""}
</section>

<section class="hm-why" id="especial" aria-labelledby="sp-title">
  <div class="wrap">
    <h2 id="sp-title" class="sr-only">${esc(RS.spTitle)}</h2>
    <ul class="hm-facts" data-stagger>${RS.spItems.map(([h, p], i) => `<li class="hm-fact" style="--i:${i}"><span class="hm-fact-ic">${icon(SPECIAL_ICONS[i])}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ul>
  </div>
</section>

<section class="hm-sec hm-welcome" id="bem-vindo" aria-labelledby="wl-title">
  <div class="wrap hm-wl-grid">
    <div class="hm-wl-text">
      ${hmLabel(H.labels.welcome)}
      ${hmTitle("wl-title", RS.wlTitle)}
      <p class="hm-statement" data-fade>${esc(RS.wlBody)}</p>
      <div class="hm-wl-body" data-fade style="--d:120ms">
        <p>${esc(LD.culture.body)}</p>
        <p>${esc(LD.aboutPage.chapters.peopleBody)}</p>
      </div>
      <div class="hm-wl-meta" data-fade style="--d:200ms">
        <p><span class="hm-meta-i">${icon("pin")}<span>${esc(LD.beach.place)}</span></span>${hoursLine ? `<span class="hm-meta-i">${icon("clock")}<span>${hoursLine}</span></span>` : ""}</p>
        <a class="text-link" href="${href("about", L)}">${esc(RS.wlCta)}${icon("arrow")}</a>
      </div>
    </div>
    <div class="hm-wl-media">
      <figure class="hm-wl-main" data-tide>${figure(t, "beachFront", { sizes: "(min-width: 960px) 44vw, 92vw" })}</figure>
      <figure class="hm-wl-inset" data-fade style="--d:260ms">${figure(t, "sunsetGarden", { sizes: "(min-width: 960px) 18vw, 40vw" })}</figure>
    </div>
  </div>
</section>

${whyStay(t, K)}

${daySection(t)}

<section class="hm-sec hm-kitchen" id="cozinha" aria-labelledby="fd-title">
  <div class="wrap hm-kt-grid">
    <header class="hm-kt-head">
      ${hmLabel(H.labels.kitchen)}
      ${hmTitle("fd-title", RS.fdTitle)}
      <p class="hm-lead" data-fade>${esc(RS.fdLead)}</p>
      <div class="hm-actions" data-fade style="--d:200ms"><a class="btn btn-terra" href="${href("contact", L)}" data-book-open="table">${esc(t.home.hero.ctaTable)}</a><a class="text-link" href="${href("restaurant", L, "#ementa")}">${esc(RS.fdCta)}${icon("arrow")}</a></div>
    </header>
    <div class="hm-kt-menu">
      <div class="hm-menu-card">
        <p class="hm-menu-label"><span>${esc(H.dishesLabel)}</span><span aria-hidden="true">USD</span></p>
        <ul class="hm-dishes" data-stagger>${fd.map(fdDish).join("")}</ul>
      </div>
    </div>
  </div>
</section>

<section class="hm-sec hm-rooms" id="quartos" aria-labelledby="stay-title">
  <div class="wrap">
    <header class="hm-split-head">
      <div>${hmLabel(H.labels.rooms)}${hmTitle("stay-title", RS.roomsTitle)}</div>
      <p class="hm-lead" data-fade>${esc(RS.roomsLead)}</p>
    </header>
    ${homeRooms(t)}
    <div class="hm-rooms-foot">
      <p>${esc(t.stay.requestNote)} ${esc(t.stay.insideNote)}</p>
      <a class="btn btn-outline" href="${href("stay", L, "#comparar")}">${esc(RS.roomsAll)}</a>
    </div>
    <div class="hm-offers" aria-labelledby="ofs-title">
      <h2 id="ofs-title" class="sr-only">${esc(RS.offersTitle)}</h2>
      ${lodgingBlock(t)}
    </div>
  </div>
</section>

<section class="hm-celebrate" id="experiencias" aria-labelledby="ex-title">
  <figure class="hm-cel-photo">${figure(t, "sunsetSea", { sizes: "100vw", cls: "drift" })}</figure>
  <div class="hm-cel-shade" aria-hidden="true"></div>
  <div class="wrap hm-cel-grid">
    <div class="hm-cel-in">
      ${hmLabel(H.labels.celebrate, "is-light")}
      ${hmTitle("ex-title", RS.expTitle, { light: true })}
      <p class="hm-lead is-light" data-fade>${esc(RS.expLead)}</p>
      <ul class="hm-kinds" data-stagger>${kinds.map((k, i) => `<li style="--i:${i}">${esc(k)}</li>`).join("")}</ul>
      <a class="text-link on-dark hm-cel-more" href="${href("events", L)}" title="${esc(RS.ctaEvent)}">${esc(H.invMore)}${icon("arrow")}</a>
    </div>
    <article class="hm-inv" aria-labelledby="inv-title" data-fade style="--d:160ms">
      <div class="hm-inv-in">
        <svg class="hm-inv-mark" viewBox="0 0 64 28" aria-hidden="true"><path d="M8 22h48" /><path d="M18 22a14 14 0 0 1 28 0" /><path d="M32 3v4M15 9l2.8 2.8M49 9l-2.8 2.8" /></svg>
        <p class="hm-inv-k">${esc(H.invLabel)}</p>
        <h3 class="hm-inv-title" id="inv-title">${esc(H.invTitle)}</h3>
        <p class="hm-inv-lead">${esc(H.invLead)}</p>
        ${homeEventForm(t)}
        <p class="hm-inv-note">${esc(H.invNote)}</p>
      </div>
    </article>
  </div>
</section>

<section class="hm-sec hm-around" id="arredores" aria-labelledby="sx-title">
  <div class="wrap hm-ar-grid">
    <div class="hm-ar-copy">
      ${hmLabel(H.labels.around)}
      ${hmTitle("sx-title", RS.dsTitle)}
      <p class="hm-lead" data-fade>${esc(LD.aboutPage.chapters.coastBody)}</p>
      <div class="hm-actions" data-fade style="--d:120ms"><a class="btn btn-outline" href="${href("discover", L)}">${esc(RS.dsCta)}${icon("arrow")}</a></div>
    </div>
    <div class="hm-ar-collage">
      <figure class="hm-print hm-print-a" data-fade>${figure(t, "coastVillage", { sizes: "(min-width: 900px) 30vw, 70vw" })}<figcaption>${esc(H.arCaps[0])}</figcaption></figure>
      <figure class="hm-print hm-print-b" data-fade style="--d:140ms">${figure(t, "seaCanoe", { sizes: "(min-width: 900px) 24vw, 52vw" })}<figcaption>${esc(H.arCaps[1])}</figcaption></figure>
      <figure class="hm-print hm-print-c" data-fade style="--d:260ms">${figure(t, "ruinsAerial", { sizes: "(min-width: 900px) 24vw, 52vw" })}<figcaption>${esc(H.arCaps[2])}</figcaption></figure>
    </div>
  </div>
</section>

${homeReviews(t)}

<section class="hm-sec hm-faq" id="perguntas" aria-labelledby="fq-title">
  <div class="wrap hm-faq-wrap">
    <header class="hm-faq-head">
      ${hmLabel(H.labels.faq)}
      ${hmTitle("fq-title", t.faq.title)}
    </header>
    <div class="faq hm-faq-list">${FAQ_HOME.map(([c, i]) => t.faq.cats[c].items[i]).map((it) => `<details name="faq-home"><summary><span>${esc(it.q)}</span>${icon("plus")}</summary><div class="faq-a"><p>${esc(faqFill(t, it.a))}</p></div></details>`).join("")}</div>
    <a class="btn btn-outline" href="${href("contact", L, "#faq")}">${esc(RS.faqAll)}</a>
  </div>
</section>

${finalSection(t, "coastMountains", { panel: true })}`;
  return {
    page: "home",
    title: t.meta.home.title,
    description: t.meta.home.description,
    path: href("home", L),
    alt: href("home", other(L)),
    preload: [
      { key: "heroFilmCover", sizes: "100vw", media: "not all and (max-width: 860px) and (orientation: portrait)" },
      { key: "heroPortrait", sizes: "100vw", media: "(max-width: 860px) and (orientation: portrait)" },
    ],
    hero: true,
    ld: [], // no FAQPage here: the contact page carries it, for the complete list
    menu: items,
    body,
  };
}

export function restaurant(t) {
  const L = t.lang;
  const bc = breadcrumbs(t, [{ name: t.nav.restaurant, path: href("restaurant", L) }]);
  const F = t.land.final;
  const body = `
${pageHero(t, {
  title: t.home.two.restTitle,
  lead: t.home.two.restBody,
  image: "restaurantBeach",
  pos: "50% 42%",
  ctas: `<div class="btn-row"><a class="btn btn-terra btn-lg" href="${href("contact", L)}" data-book-open="table">${esc(F.bookTable)}</a><a class="btn btn-ghost-light btn-lg" href="#ementa">${esc(t.common.viewMenu)}</a></div>
  <p class="hero-hours">${icon("clock")}<span>${site.restaurantHours.length ? site.restaurantHours.map((h) => `${esc(h.days[L])} <b>${esc(h.hours)}</b>`).join('<i aria-hidden="true">, </i>') : esc(t.common.hoursTbc)}</span></p>`,
})}

${menuSection(t)}

<section class="scene final-cta is-table" aria-labelledby="final-title">
  <div class="scene-media">${figure(t, "beachFront", { sizes: COVER, decorative: true })}</div>
  <div class="wrap scene-text">
    <h2 id="final-title" class="scene-line final-line">${esc(F.tableLine)}</h2>
    <p class="final-lead">${esc(F.tableLead)}</p>
    <div class="btn-row"><a class="btn btn-terra btn-lg" href="${href("contact", L)}" data-book-open="table">${esc(F.bookTable)}</a><a class="text-link on-dark" href="${waLink(t.form.waHello)}" target="_blank" rel="noopener">${esc(t.common.whatsapp)}</a></div>
  </div>
</section>`;
  return {
    page: "restaurant",
    title: t.meta.restaurant.title,
    description: t.meta.restaurant.description,
    path: href("restaurant", L),
    alt: href("restaurant", other(L)),
    preload: "restaurantBeach",
    hero: true,
    menu: items,
    ld: [bc.ld],
    body,
  };
}

// The two room types side by side: one row per question a guest asks, the same order as the room cards. Every value comes from rooms.mjs
// (per room) or `lodgingAmenities` (the same for both); nothing is added. On a phone each row becomes a small block: the question, then the
// two answers side by side, each named (signature.css).
function roomCompare(t) {
  const L = t.lang;
  const S = t.stay;
  const has = (r, en) => (r.amenities || []).some((a) => a.en === en);
  const shared = (id) => lodgingAmenities.find((a) => a.id === id);
  const yes = (txt = S.cmpYes) => `<span class="cmp-yes">${icon("check")}${esc(txt)}</span>`;
  const row = (label, cells, cls = "") => `<tr${cls ? ` class="${cls}"` : ""}><th scope="row">${esc(label)}</th>${cells.map((c, i) => `<td data-room="${esc(rooms[i].name[L])}">${c}</td>`).join("")}</tr>`;
  const sharedRows = ["bathroom", "wifi"].map((id) => row(shared(id)[L], rooms.map(() => yes())));
  sharedRows.push(row(shared("breakfast")[L], rooms.map(() => `${esc(S.cmpBreakfast)}<small>${esc(S.cmpBreakfastAsk)}</small>`)));
  return `<div class="cmp-wrap" id="comparar">
    <h2 class="display cmp-title">${esc(S.cmpTitle)}</h2>
    <table class="cmp">
      <caption class="sr-only">${esc(S.cmpTitle)}</caption>
      <thead><tr><td></td>${rooms.map((r) => `<th scope="col"><a href="${href("room:" + r.id, L)}">${esc(r.name[L])}</a><span>${esc(r.diff[L])}</span></th>`).join("")}</tr></thead>
      <tbody>
        ${row(S.cmpCapacity, rooms.map((r) => esc(r.capacity[L]) + (r.capacityPending ? `<small>${esc(S.cmpPending)}</small>` : "")))}
        ${row(S.cmpBeds, rooms.map((r) => esc(r.beds[L])), "is-diff")}
        ${row(S.cmpTv, rooms.map((r) => (has(r, "Television") ? yes() : esc(S.cmpAsk))))}
        ${sharedRows.join("")}
        ${row(S.cmpPrice, rooms.map((r) => (r.price ? `<strong class="cmp-price">${esc(r.price)}</strong> <small>${esc(t.home.rooms.night)}</small>` : esc(t.common.priceTbc))))}
        <tr class="cmp-actions"><th scope="row"><span class="sr-only">${esc(S.cmpAction)}</span></th>${rooms.map((r) => `<td data-room="${esc(r.name[L])}"><a class="btn btn-terra" href="${href("contact", L)}" data-book-open="room" data-room-link="${r.id}" aria-label="${esc(t.home.hero.ctaRoom)}: ${esc(r.name[L])}">${esc(t.home.hero.ctaRoom)}</a></td>`).join("")}</tr>
      </tbody>
    </table>
    <p class="cmp-note">${esc(S.cmpNote)}</p>
  </div>`;
}

// Choose a room: the two room types as two facing presentations, each with its photographs (interior ones when they exist, otherwise the
// outside of the rooms, said under the cards), the one thing that sets it apart, who it sleeps, its beds, what is in the room, the price
// and the two actions. The rows line up across both (subgrid), so the eye compares them without a table.
function roomShowcase(t) {
  const L = t.lang;
  const S = t.stay;
  return `<div class="ch-grid">${rooms.map((r) => {
    const imgs = roomPhotos(r, 3);
    const shot = (k, i) => `<a class="ch-shot${i ? "" : " is-main"}" href="${imgUrl(k, 1600)}" data-lb-src="${imgUrl(k, 1600)}" aria-label="${esc(fmt(t.land.gallery.open, { alt: images[k].alt[L] }))}">${figure(t, k, { sizes: i ? "(min-width: 900px) 15vw, 30vw" : "(min-width: 900px) 46vw, 92vw" })}</a>`;
    const facts = [["users", S.cmpCapacity, r.capacity[L]], ["bed", S.cmpBeds, r.beds[L]], ...(r.amenities || []).map((a) => [a.icon || AMEN_ICON[a.en] || "check", S.roomFeatures, a[L]])];
    return `<article class="ch" id="room-${r.id}" aria-labelledby="ch-${r.id}">
      <div class="ch-media" data-gallery>${imgs.map(shot).join("")}</div>
      <div class="ch-head"><h3 class="ch-name" id="ch-${r.id}">${esc(r.name[L])}</h3><p class="ch-diff">${esc(r.diff[L])}</p></div>
      <p class="ch-desc">${esc(r.card[L])}</p>
      <div class="ch-spec"><dl class="ch-facts">${facts.map(([ic, k, v]) => `<div><dt>${icon(ic)}${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${r.capacityPending ? `<p class="ch-pending">${esc(S.capacityPending)}</p>` : ""}</div>
      <div class="ch-foot">
        <p class="ch-price"><strong>${esc(r.price || t.common.priceTbc)}</strong>${r.price ? `<span>${esc(t.home.rooms.night)}</span>` : ""}</p>
        <div class="ch-actions"><a class="btn btn-terra" href="${href("contact", L)}" data-book-open="room" data-room-link="${r.id}" aria-label="${esc(t.home.hero.ctaRoom)}: ${esc(r.name[L])}">${esc(t.home.hero.ctaRoom)}</a><a class="btn btn-outline" href="${href("room:" + r.id, L)}" aria-label="${esc(S.viewRoom)}: ${esc(r.name[L])}">${esc(S.viewRoom)}</a></div>
      </div>
    </article>`;
  }).join("")}</div>
  ${rooms.every(hasInterior) ? "" : `<p class="rm-inside">${esc(S.insideNote)}</p>`}
  <p class="ch-request">${esc(S.requestNote)}</p>`;
}

export function stay(t) {
  const L = t.lang;
  const bc = breadcrumbs(t, [{ name: t.nav.stay, path: href("stay", L) }]);
  const H = t.home.rooms;
  const body = `
${pageHero(t, {
  title: t.home.two.stayTitle,
  lead: t.home.two.stayBody,
  image: "stayVeranda",
  pos: "62% 55%",
  ctas: `<div class="btn-row"><a class="btn btn-terra btn-lg" href="${href("contact", L)}" data-book-open="room">${esc(t.home.hero.ctaRoom)}</a><a class="btn btn-ghost-light btn-lg" href="#quartos">${esc(t.home.two.stayLink)}</a></div>`,
})}

<section class="stay-bar" aria-label="${esc(t.home.quick.label)}">
  <div class="wrap">${bookingCard(t, { prefix: "sb", bar: true })}</div>
</section>

<section class="section rooms-stay" id="quartos" aria-labelledby="rooms-title">
  <div class="wrap">
    <div class="rq-head">
      <h2 id="rooms-title" class="display">${esc(H.title)}</h2>
      <p>${esc(H.body)}</p>
    </div>
    ${roomShowcase(t)}
  </div>
</section>

<section class="section cmp-section" aria-labelledby="cmp-heading">
  <div class="wrap">${roomCompare(t).replace('<h2 class="display cmp-title">', '<h2 class="display cmp-title" id="cmp-heading">')}</div>
</section>

<section class="section ofs" aria-label="${esc(t.stay.lodgingTitle)}">
  <div class="wrap">${lodgingBlock(t)}</div>
</section>

<section class="rs-place" aria-labelledby="rs-place-title">
  <figure class="rs-place-media">${figure(t, "aerialTop", { sizes: COVER, cls: "drift" })}</figure>
  <div class="wrap rs-place-text">
    <h2 id="rs-place-title" class="rs-place-title">${esc(t.stay.placeTitle)}</h2>
    <p>${esc(t.stay.placeLead)}</p>
    <a class="btn btn-terra" href="${href("contact", L)}" data-book-open="room">${esc(t.home.hero.ctaRoom)}</a>
    <p class="rs-place-note">${esc(t.stay.requestNote)}</p>
  </div>
</section>`;
  return {
    page: "stay",
    title: t.meta.stay.title,
    description: t.meta.stay.description,
    path: href("stay", L),
    alt: href("stay", other(L)),
    preload: "stayVeranda",
    hero: true,
    ld: [bc.ld],
    body,
  };
}

export function room(t, r) {
  const L = t.lang;
  const name = r.name[L];
  const bc = breadcrumbs(t, [
    { name: t.nav.stay, path: href("stay", L) },
    { name, path: href("room:" + r.id, L) },
  ]);
  const H = t.home.rooms;
  const S = t.stay;
  // The room sheet shows only confirmed facts (rooms.mjs); the pending capacity is flagged where it appears.
  const row = (label, value) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`;
  const facts = [
    r.diff ? row(S.roomDiff, esc(r.diff[L])) : "",
    r.capacity ? row(S.roomCapacity, esc(r.capacity[L]) + (r.capacityPending ? ` <small class="rp-pending">${esc(S.capacityPending)}</small>` : "")) : "",
    r.beds ? row(S.roomBeds, esc(r.beds[L])) : "",
    r.suitability ? row(S.roomSuits, esc(r.suitability[L])) : "",
    r.amenities && r.amenities.length ? row(S.roomFeatures, r.amenities.map((f) => esc(f[L])).join(", ")) : "",
    site.stayTimes ? row(S.roomCheck, `${esc(S.checkIn)} ${esc(site.stayTimes.checkIn)}, ${esc(S.checkOut)} ${esc(site.stayTimes.checkOut)}`) : "",
    row(S.roomPrice, r.price ? `${esc(r.price)} <small>${esc(H.night)}</small>` : esc(t.common.priceTbc)),
  ].join("");
  const o = rooms[(rooms.findIndex((x) => x.id === r.id) + 1) % rooms.length];
  const ask = `<a class="btn btn-terra btn-lg" href="${href("contact", L)}" data-book-open="room" data-room-link="${r.id}">${esc(S.roomBook)}</a>`;
  const body = `
${pageHero(t, {
  title: name,
  lead: r.summary[L],
  image: roomPhotos(r)[0],
  decorative: true, // the same photo is the first slide of the carousel below, where it is described
  pos: "50% 34%",
  ctas: `<div class="btn-row">${ask}<a class="btn btn-ghost-light btn-lg" href="${waLink(fmt(t.land.suites.wa, { room: name }))}" target="_blank" rel="noopener">${icon("whatsapp")}${esc(t.common.whatsapp)}</a></div>`,
})}

<section class="section rv-sheet" aria-labelledby="sheet-title">
  <div class="wrap rv-sheet-grid">
    <div class="rv-sheet-main">
      <h2 id="sheet-title" class="ab-title">${esc(S.sheetTitle)}</h2>
      <p class="st-lead">${esc(r.description[L])}</p>
      <dl class="room-sheet">${facts}${row(S.bookLabel, esc(S.bookValue))}${row(S.payLabel, esc(S.payValue))}</dl>
      <p class="rv-compare"><a class="text-link" href="${href("stay", L)}#comparar">${esc(S.cmpTitle)}</a></p>
    </div>
    <figure class="ss-plan">
      ${bedPlan(t, r)}
      <figcaption>${esc(S.bedPlan)}</figcaption>
    </figure>
  </div>
</section>

<section class="section room-photos" aria-label="${esc(fmt(t.carousel.label, { room: name }))}">
  <div class="wrap">${roomCarousel(t, r, { sizes: "(min-width: 900px) 78vw, 92vw", cls: "is-wide" })}
  ${hasInterior(r) ? "" : `<p class="rm-inside">${esc(S.insideNote)}</p>`}</div>
</section>

<section class="section rv-offer" aria-label="${esc(S.lodgingTitle)}">
  <div class="wrap">${lodgingBlock(t)}</div>
</section>

<section class="section suite-request" aria-labelledby="ask-title">
  <div class="wrap sr-grid">
    <div>
      <h2 id="ask-title" class="sr-title">${esc(S.askTitle)}</h2>
      <p>${esc(S.askBody)}</p>
      <p class="pay-note">${esc(t.stay.payNote)}</p>
      <div class="sr-actions">${ask}<a class="text-link" href="${waLink(fmt(t.land.suites.wa, { room: name }))}" target="_blank" rel="noopener">${esc(t.common.whatsapp)}</a></div>
    </div>
    <div class="sr-ask">
      <h3 class="ss-ask-title">${esc(S.askMoreTitle)}</h3>
      <ul class="ss-ask">${S.askMore.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>
      <p class="ss-ask-note">${esc(S.askMoreNote)}</p>
    </div>
  </div>
</section>

<section class="rv-next" aria-labelledby="other-title">
  <a class="rv-next-link" href="${href("room:" + o.id, L)}">
    <figure class="rv-next-media">${figure(t, roomPhotos(o)[0], { sizes: "100vw", decorative: true })}</figure>
    <div class="wrap rv-next-copy"><h2 id="other-title">${esc(o.name[L])}</h2><p>${esc(o.summary[L])}</p><span class="rv-next-go">${esc(S.otherRooms)}</span></div>
  </a>
</section>`;
  return {
    page: "stay",
    title: fmt(t.meta.room.title, { room: name }),
    description: fmt(t.meta.room.description, { room: name }),
    path: href("room:" + r.id, L),
    alt: href("room:" + r.id, other(L)),
    preload: roomPhotos(r)[0],
    hero: true,
    ld: [bc.ld],
    body,
  };
}

export function contact(t) {
  const L = t.lang;
  const bc = breadcrumbs(t, [{ name: t.nav.contact, path: href("contact", L) }]);
  const phone = site.phone || site.whatsapp;
  const body = `
${pageHero(t, {
  title: t.home.location.title,
  accent: t.home.location.titleAccent,
  lead: t.home.location.body,
  image: "coastVillage",
  pos: "60% 50%",
  ctas: `<div class="btn-row"><a class="btn btn-terra btn-lg" href="${waLink(t.form.waHello)}" target="_blank" rel="noopener">${icon("whatsapp")}${esc(t.home.cta.wa)}</a><a class="btn btn-ghost-light btn-lg" href="${mapsLink()}" target="_blank" rel="noopener">${esc(t.common.openMaps)}</a></div>
  <ul class="hero-facts">${phone ? `<li>${icon("phone")}<a href="tel:+${esc(phone)}">${esc(fmtPhone(phone))}</a></li>` : ""}${site.restaurantHours.length ? `<li>${icon("clock")}<span>${site.restaurantHours.map((h) => `${esc(h.days[L])} <b>${esc(h.hours)}</b>`).join('<i aria-hidden="true">, </i>')}</span></li>` : ""}</ul>`,
})}

<section class="section booking contact-write" id="escrever" aria-labelledby="cw-title">
  <div class="wrap booking-grid">
    <div>
      ${heading({ title: t.land.contactForm.title, id: "cw-title" })}
      <p class="body-text">${esc(t.land.contactForm.lead)}</p>
      <p class="cw-shortcuts-lead">${esc(t.land.contactForm.shortcuts)}</p>
      <ul class="cw-shortcuts">
        <li><a href="${href("contact", L)}" data-book-open="table">${icon("cutlery")}<span>${esc(t.home.hero.ctaTable)}</span>${icon("arrow")}</a></li>
        <li><a href="${href("contact", L)}" data-book-open="room">${icon("bed")}<span>${esc(t.home.hero.ctaRoom)}</span>${icon("arrow")}</a></li>
        <li><a href="${href("events", L, "#pedido")}">${icon("users")}<span>${esc(t.land.eventsPage.formTitle)}</span>${icon("arrow")}</a></li>
      </ul>
    </div>
    <div class="form-card">${contactForm(t)}</div>
  </div>
</section>

<section class="section location" aria-labelledby="loc2-title">
  <div class="wrap location-grid">
    <div>
      ${heading({ title: t.location.title, id: "loc2-title" })}
      ${infoGrid(t)}
      <a class="text-link" href="${directionsLink()}" target="_blank" rel="noopener">${esc(t.footer.directions)}</a>
    </div>
    ${mapFacade(t)}
  </div>
</section>

<section class="section faq-section" id="faq" aria-labelledby="faq-title">
  <div class="wrap faq-grid">
    <div class="faq-side">${heading({ title: t.faq.title, id: "faq-title" })}${faqIndex(t)}</div>
    ${faqBlock(t)}
  </div>
</section>
`;
  return {
    page: "contact",
    title: t.meta.contact.title,
    description: t.meta.contact.description,
    path: href("contact", L),
    alt: href("contact", other(L)),
    preload: "coastVillage",
    hero: true,
    ld: [bc.ld, faqLd(t)],
    body,
  };
}

// ================= THANK YOU =================
export function thanks(t) {
  const L = t.lang;
  const body = `
<section class="section simple-page">
  <div class="wrap narrow center">
    <span class="simple-mark" aria-hidden="true"><img src="/assets/img/brand/logo-lauhata-beach-escape-160.png" width="160" height="160" alt=""></span>
    <p class="eyebrow eyebrow-lines">${esc(t.thanks.eyebrow)}</p>
    <h1 class="title">${esc(t.thanks.title)}</h1>
    <p class="lead" data-thanks-body data-table="${esc(t.thanks.tableBody)}" data-room="${esc(t.thanks.roomBody)}" data-event="${esc(t.thanks.eventBody)}" data-review="${esc(t.thanks.reviewBody)}" data-order="${esc(t.thanks.orderBody)}">${esc(t.thanks.genericBody)}</p>
    <div class="btn-row center">
      <a class="btn btn-terra btn-lg" href="${waLink()}" target="_blank" rel="noopener" data-thanks-reopen>${icon("whatsapp")}${esc(t.thanks.reopen)}</a>
      <a class="btn btn-outline btn-lg" href="${href("home", L)}">${esc(t.thanks.back)}</a>
      <a class="btn btn-outline btn-lg" href="${href("restaurant", L, "#ementa")}" data-thanks-menu hidden>${esc(t.thanks.backMenu)}</a>
      <button class="btn btn-outline btn-lg" type="button" data-thanks-clear hidden>${esc(t.thanks.clearOrder)}</button>
    </div>
    ${responseLine(t)}
  </div>
</section>`;
  return {
    page: "thanks",
    title: t.meta.thanks.title,
    description: t.meta.thanks.description,
    path: href("thanks", L),
    alt: href("thanks", other(L)),
    robots: "noindex",
    body,
  };
}

// ================= PRIVACY =================
export function privacy(t) {
  const L = t.lang;
  const bc = breadcrumbs(t, [{ name: t.privacy.title, path: href("privacy", L) }]);
  const body = `
<section class="section simple-page">
  <div class="wrap narrow prose">
    <h1 class="title">${esc(t.privacy.title)}</h1>
    ${site.showPlaceholderNotes ? `<p class="tbc-block">${esc(t.privacy.reviewNote)}</p>` : ""}
    ${t.privacy.sections.map((s) => `<h2>${esc(s.h)}</h2><p>${esc(s.key === "stats" && site.gaId ? t.privacy.statsOn : s.p)}</p>`).join("")}
    ${photoCredits(t)}
  </div>
</section>`;
  return {
    page: "privacy",
    title: t.meta.privacy.title,
    description: t.meta.privacy.description,
    path: href("privacy", L),
    alt: href("privacy", other(L)),
    ld: [bc.ld],
    body,
  };
}

// Credits for the temporary, openly licensed photos (src/data/temp-photos.json): each one names its author, licence and
// source, as CC BY and CC BY-SA require. The list shrinks as Lauhata's own photos replace them.
function photoCredits(t) {
  const file = new URL("./data/temp-photos.json", import.meta.url);
  if (!existsSync(file)) return "";
  const credits = JSON.parse(readFileSync(file, "utf8"));
  // Dish and drink photos (pratos-temp/<id>) until the real dish photo exists; reference photos of places (`file`, in fotos/).
  const rows = Object.entries(credits).filter(([id, c]) => (c.file || site.dishPhotos.showIllustrative) && (c.file ? existsSync(new URL(`./assets/img/fotos/${c.file}-640.webp`, import.meta.url)) : existsSync(tempPhotoFile(id)) && !existsSync(new URL(`./assets/img/pratos/${id}-640.jpg`, import.meta.url))));
  if (!rows.length) return "";
  const C = t.privacy.credits;
  return `<h2 id="creditos">${esc(C.title)}</h2><p>${esc(C.lead)}</p><ul class="credits">${rows
    .map(([, c]) => `<li><a href="${esc(c.page)}" target="_blank" rel="noopener">${esc(c.title)}</a> · ${esc(c.creator)} · ${c.licenseUrl ? `<a href="${esc(c.licenseUrl)}" target="_blank" rel="noopener">${esc(c.license)}</a>` : esc(c.license)}</li>`)
    .join("")}</ul>`;
}

// ================= 404 =================
export function notFound(t) {
  const L = t.lang;
  const body = `
<section class="section simple-page">
  <div class="wrap narrow center">
    <span class="simple-mark" aria-hidden="true"><img src="/assets/img/brand/logo-lauhata-beach-escape-160.png" width="160" height="160" alt=""></span>
    <p class="eyebrow eyebrow-lines">${esc(t.notFound.eyebrow)}</p>
    <h1 class="title">${esc(t.notFound.title)}</h1>
    <p class="lead">${esc(t.notFound.body)}</p>
    <div class="btn-row center">
      <a class="btn btn-terra btn-lg" href="${href("home", L)}">${esc(t.notFound.home)}${icon("arrow")}</a>
      <a class="btn btn-outline btn-lg" href="${href("restaurant", L)}">${icon("cutlery")}${esc(t.notFound.restaurant)}</a>
      <a class="btn btn-outline btn-lg" href="${href("stay", L)}">${icon("bed")}${esc(t.notFound.stay)}</a>
    </div>
    <p class="nf-help">${esc(t.notFound.help)} <a class="text-link" href="${href("contact", L)}">${esc(t.nav.contact)}</a></p>
  </div>
</section>`;
  return {
    page: "notFound",
    title: t.meta.notFound.title,
    description: t.meta.notFound.description,
    path: href("notFound", L),
    alt: href("notFound", other(L)),
    robots: "noindex",
    body,
  };
}

const DAY_FRAMES = ["stayWalkway", "restaurantBeach", "sunsetPalmsHigh"];
// Opening and closing times of the kitchen, from site.restaurantHours ("08:00–10:00").
function kitchenHours() {
  const span = (h) => (h && String(h.hours).match(/(\d{1,2}:\d{2})\D+(\d{1,2}:\d{2})/)) || [];
  const [b, m] = site.restaurantHours.map(span);
  return b && m ? { breakfast: `${b[1]}–${b[2]}`, lunch: m[1], dinner: m[2], open: b[1], close: m[2] } : null;
}
// A day at Lauhata (Nov 2026): one screen, three photographs side by side (breakfast, lunch, dinner), each with its hours from site.mjs
// and one line. On a real pointer the photograph under it widens; on a phone the three are a row to swipe. Nothing is pinned and no script
// runs: this is now the one place on the home page with the meal hours. The dinner card carries today's sunset (main.js fills [data-sunset]).
function daySection(t) {
  const D = t.land.day;
  const K = kitchenHours();
  if (!K) return "";
  const H = t.land.resort.hm;
  const when = (s) => (s.hours === "breakfast" ? K.breakfast : s.hours === "lunch" ? fmt(D.from, { t: K.lunch }) : fmt(D.until, { t: K.dinner }));
  return `<section class="hm-day" id="dia" aria-labelledby="day-title">
  <div class="wrap">
    <header class="hm-day-head">
      <div>${hmLabel(H.labels.day, "is-light")}<h2 id="day-title" class="hm-h2 is-light" data-fade>${esc(D.title)}</h2></div>
      <p class="hm-lead is-light" data-fade>${esc(fmt(D.lead, K))}</p>
    </header>
    <ol class="hm-acc" data-accordion data-default="${D.steps.length - 1}" aria-label="${esc(D.progress)}">${D.steps.map((s, i) => `<li class="hm-acc-panel is-${s.hours}" data-day-step data-acc-panel tabindex="0" aria-label="${esc(s.t)}: ${esc(when(s))}">
      <div class="hm-acc-frame"><div class="hm-acc-media">${figure(t, DAY_FRAMES[i], { sizes: "(min-width: 900px) 56vw, 92vw", decorative: true })}</div><span class="hm-acc-shade" aria-hidden="true"></span></div>
      <span class="hm-acc-tab" aria-hidden="true">${esc(s.t)}</span>
      <div class="hm-acc-tx">
        <p class="ds-when"><span class="di-when">${esc(when(s))}</span></p>
        <h3 class="ds-name"><span class="hm-acc-bar" aria-hidden="true"></span>${esc(s.t)}</h3>
        <p class="ds-text">${esc(s.d)}</p>
        ${s.hours === "dinner" ? `<p class="hm-day-sun"><span data-sunset hidden></span></p>` : ""}
      </div>
    </li>`).join("")}</ol>
  </div>
</section>`;
}
