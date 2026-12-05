/*
  Draws the whole menu on menu.html (the page the QR code opens) from
  js/menu-data.js, so names and prices live in one place only.

  - An item with a `photo` is drawn as a picture card.
  - An item without one is drawn as a row in a list.
*/
(function () {
  "use strict";
  const { config, menu } = window.DLUSHAS;
  const doc = document;

  // The categories Hila's printed sheet covers come first; the rest keep their order.
  const FIRST = ["slice", "toasts"];
  const cats = [
    ...FIRST.map((id) => menu.find((cat) => cat.id === id)).filter(Boolean),
    ...menu.filter((cat) => !FIRST.includes(cat.id)),
  ];

  // Small helper: el("p", { class: "x" }, "text", childNode…)
  function el(tag, props, ...children) {
    const node = doc.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => node.setAttribute(key, value));
    children.flat(Infinity).forEach((child) => {
      if (child != null && child !== false) node.append(child);
    });
    return node;
  }

  const TAGS = { v: "טבעוני", gf: "ללא גלוטן" };
  const latin = (text, cls) => el("span", { class: cls || "en", lang: "en", dir: "ltr" }, text);
  const tagMarks = (item) =>
    (item.tags || [])
      .filter((tag) => TAGS[tag])
      .map((tag) => el("abbr", { title: TAGS[tag], lang: "en", dir: "ltr" }, tag.toUpperCase()));
  const isFav = (item) => (item.tags || []).includes("fav");

  // An item's own sizes win, then its own price, then the category's sizes or price.
  function pricing(item, cat) {
    if (item.sizes) return { sizes: item.sizes };
    if (item.price != null) return { price: item.price };
    if (cat.sizes) return { sizes: cat.sizes, shared: true };
    return { price: cat.price };
  }

  function description(item) {
    if (!item.desc && !item.season) return null;
    return el("p", {}, item.desc, item.season ? [item.desc ? " · " : "", el("span", { class: "season" }, "לפי העונה")] : null);
  }

  /* ---------- a picture card ---------- */

  function card(item, cat) {
    const soldOut = item.available === false;
    const cost = pricing(item, cat);
    return el(
      "li",
      { class: "card" + (soldOut ? " out" : "") },
      el("img", { src: item.photo.src, alt: item.photo.alt, loading: "lazy", width: 1200, height: 800 }),
      el(
        "div",
        { class: "card-body" },
        el(
          "div",
          { class: "card-top" },
          el("h3", item.en ? { lang: "en", dir: "ltr", class: "en-name" } : {}, item.en || item.he),
          tagMarks(item),
          soldOut
            ? el("span", { class: "soldout" }, "נגמר להיום")
            : cost.price != null
              ? el("span", { class: "price" }, String(cost.price))
              : null
        ),
        isFav(item) ? el("span", { class: "fav" }, "◆ חביב הבית") : null,
        description(item)
      )
    );
  }

  // "Perfect pair": the dark card that closes the sandwich grid.
  function pairCard(pair) {
    return el(
      "li",
      { class: "card pair" },
      latin(pair.label),
      el("strong", {}, "הזוג המושלם"),
      el("span", {}, "חצי כריך + גזוז"),
      el("hr", { "aria-hidden": "true" }),
      el("b", {}, String(pair.price), el("small", {}, "₪"))
    );
  }

  /* ---------- a row in a list ---------- */

  function row(item, cat) {
    const soldOut = item.available === false;
    const cost = pricing(item, cat);
    return el(
      "li",
      { class: "row" + (soldOut ? " out" : "") },
      el(
        "div",
        { class: "row-txt" },
        el(
          "h3",
          {},
          item.en ? latin(item.en, "en-name") : item.he,
          isFav(item) ? el("span", { class: "fav", role: "img", "aria-label": "חביב הבית" }, " ◆") : null,
          tagMarks(item)
        ),
        item.en && item.he ? el("span", { class: "he-name" }, item.he) : null,
        description(item),
        item.choice ? el("p", { class: "more" }, item.choice.options.join(" · ")) : null,
        (item.extras || []).map((extra) => el("p", { class: "more" }, extra.he + " +" + extra.price))
      ),
      el(
        "div",
        { class: "row-price" },
        soldOut
          ? el("span", { class: "soldout" }, "נגמר להיום")
          : cost.sizes
            ? cost.sizes.map((size) => el("span", {}, el("small", {}, size.he), " ", el("b", {}, String(size.price))))
            : el("b", {}, String(cost.price))
      )
    );
  }

  /* ---------- the page ---------- */

  const list = doc.getElementById("menu-list");
  const tabs = doc.getElementById("tabs");

  cats.forEach((cat) => {
    const headingId = "h-" + cat.id;
    const withPhoto = cat.items.filter((item) => item.photo);
    const plain = cat.items.filter((item) => !item.photo);
    const hasPair = config.pair && config.pair.second.category === cat.id;

    tabs.append(el("a", { href: "#" + cat.id }, cat.he));
    list.append(
      el(
        "section",
        { id: cat.id, "aria-labelledby": headingId },
        el(
          "div",
          { class: "sec-head" },
          el("div", {}, el("h2", { id: headingId }, cat.he + " ", latin(cat.en)), cat.note ? el("p", { class: "note" }, cat.note) : null),
          // The "half 24 | whole 42" pill, when the whole category shares its sizes.
          cat.sizes
            ? el(
                "p",
                { class: "sizes" },
                cat.sizes.map((size, index) => [
                  index ? el("i", { "aria-hidden": "true" }) : null,
                  size.he + " ",
                  el("b", {}, String(size.price)),
                ])
              )
            : null
        ),
        withPhoto.length
          ? el("ul", { class: "cards" }, withPhoto.map((item) => card(item, cat)), hasPair ? pairCard(config.pair) : null)
          : null,
        plain.length ? el("ul", { class: "rows" }, plain.map((item) => row(item, cat))) : null
      )
    );
  });

  // Highlight the tab of the category on screen, and keep that tab in view.
  const links = Array.from(tabs.querySelectorAll("a"));
  const sections = cats.map((cat) => doc.getElementById(cat.id));
  let current = null;
  let waiting = false;

  function markCurrent() {
    waiting = false;
    const line = tabs.getBoundingClientRect().bottom + 40;
    let found = sections[0];
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= line) found = section;
    });
    if (found === current) return;
    current = found;
    links.forEach((link) => {
      const on = link.getAttribute("href") === "#" + found.id;
      link.classList.toggle("on", on);
      if (on) {
        link.setAttribute("aria-current", "true");
        // Slide the row of tabs sideways only; never move the page itself.
        const box = tabs.getBoundingClientRect();
        const tab = link.getBoundingClientRect();
        tabs.scrollBy({ left: tab.left + tab.width / 2 - (box.left + box.width / 2), behavior: "smooth" });
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }
  addEventListener(
    "scroll",
    () => {
      if (!waiting) {
        waiting = true;
        requestAnimationFrame(markCurrent);
      }
    },
    { passive: true }
  );
  markCurrent();

  // "Open now, until 14:00"
  const status = doc.getElementById("status");
  const showStatus = () => (status.textContent = window.DLUSHAS_HOURS.status().text);
  showStatus();
  setInterval(showStatus, 60000);
})();
