/*
  Draws the cards on menu.html (the page the QR code opens) from the same
  menu-data.js the main site uses, so prices live in one place only.
*/
(function () {
  "use strict";
  const { config, menu } = window.DLUSHAS;
  const doc = document;

  // Small helper: el("p", { class: "x" }, "text", childNode…)
  function el(tag, props, ...children) {
    const node = doc.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => node.setAttribute(key, value));
    children.flat().forEach((child) => {
      if (child != null && child !== false) node.append(child);
    });
    return node;
  }

  const TAGS = { v: "טבעוני", gf: "ללא גלוטן" };

  function card(item) {
    const tags = item.tags || [];
    const soldOut = item.available === false;
    return el(
      "li",
      { class: "card" + (soldOut ? " out" : "") },
      item.photo
        ? el("img", { src: item.photo.src, alt: item.photo.alt, loading: "lazy", width: 1200, height: 800 })
        : null,
      el(
        "div",
        { class: "card-body" },
        el(
          "div",
          { class: "card-top" },
          el("h3", { lang: "en", dir: "ltr" }, item.en),
          tags
            .filter((tag) => TAGS[tag])
            .map((tag) => el("abbr", { title: TAGS[tag], lang: "en", dir: "ltr" }, tag.toUpperCase())),
          soldOut
            ? el("span", { class: "soldout" }, "נגמר להיום")
            : item.price != null
              ? el("span", { class: "price" }, String(item.price))
              : null
        ),
        tags.includes("fav") ? el("span", { class: "fav" }, "◆ חביב הבית") : null,
        el("p", {}, item.desc, item.season ? [" · ", el("span", { class: "season" }, "לפי העונה")] : null)
      )
    );
  }

  function pairCard(pair) {
    return el(
      "li",
      { class: "card pair" },
      el("span", { class: "en", lang: "en", dir: "ltr" }, pair.label),
      el("strong", {}, "הזוג המושלם"),
      el("span", {}, "חצי כריך + גזוז"),
      el("hr", { "aria-hidden": "true" }),
      el("b", {}, String(pair.price), el("small", {}, "₪"))
    );
  }

  doc.querySelectorAll("[data-cat]").forEach((list) => {
    const cat = menu.find((entry) => entry.id === list.dataset.cat);
    if (!cat) return;
    // Only the items with a photo belong on this page (the rest are on the full menu).
    list.append(...cat.items.filter((item) => item.photo).map(card));
    if (config.pair && config.pair.second.category === cat.id) list.append(pairCard(config.pair));
  });

  // The "half 24 | whole 42" pill.
  doc.querySelectorAll("[data-sizes]").forEach((holder) => {
    const cat = menu.find((entry) => entry.id === holder.dataset.sizes);
    if (!cat || !cat.sizes) return;
    cat.sizes.forEach((size, index) => {
      if (index) holder.append(el("i", { "aria-hidden": "true" }));
      holder.append(size.he + " ", el("b", {}, String(size.price)));
    });
  });

  // "Open now, until 14:00"
  const status = doc.getElementById("status");
  const showStatus = () => (status.textContent = window.DLUSHAS_HOURS.status().text);
  showStatus();
  setInterval(showStatus, 60000);
})();
