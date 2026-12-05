/*
  The menu and the order.

  1. Draws the menu on the page from js/menu-data.js.
  2. Keeps "the order" (a list of lines) and saves it in the browser,
     so it survives a refresh.
  3. Shows the order in a panel, and sends it to WhatsApp as a ready message.

  Nothing here talks to a server. The order only reaches Hila when the
  customer presses "send" inside WhatsApp.
*/
(function () {
  const { config, menu } = window.DLUSHAS;
  // Ordering can be switched off in menu-data.js; the site then only shows the menu.
  const ordering = config.ordering !== false;
  const HOURS = window.DLUSHAS_HOURS;
  const doc = document;
  const STORAGE_KEY = "dlushas-order-v1";

  /* ---------- small helpers ---------- */

  // Build an element: el("button", { class: "add", onclick: fn }, "text", child…)
  function el(tag, props, ...children) {
    const node = doc.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value == null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? "" : value);
    }
    children.flat().forEach((child) => child != null && child !== false && node.append(child));
    return node;
  }

  // 18 -> "18 ₪", 14.5 -> "14.5 ₪"
  const money = (n) => (Number.isInteger(n) ? n : n.toFixed(1)) + " ₪";

  // An English nickname, set in the serif face and read left to right.
  const latin = (text, extraClass) => el("span", { class: "lat " + (extraClass || ""), lang: "en", dir: "ltr" }, text);

  // Tell screen-reader users what just happened.
  function announce(text) {
    const live = doc.getElementById("live");
    live.textContent = "";
    setTimeout(() => (live.textContent = text), 50);
  }

  /* ---------- the menu, indexed by item id ---------- */

  const items = new Map();
  menu.forEach((cat) => cat.items.forEach((item) => items.set(item.id, Object.assign({ cat }, item))));

  // The English name leads on the page. For screen readers and for the
  // WhatsApp message we give both, Hebrew first: "הפוך Cap your chinos".
  const itemName = (item) => [item.he, item.en].filter(Boolean).join(" ");
  // The name as it appears on the page: English in the serif face if there is one.
  const nameNode = (item) => (item.en ? latin(item.en) : item.he);
  // An item's own sizes, or the sizes its category sets for everything in it.
  const sizesOf = (item) => item.sizes || (item.price == null ? item.cat.sizes : null) || null;
  const wantsMilk = (item) => Boolean(item.milk && config.milks.length);
  const hasOptions = (item) => Boolean(sizesOf(item) || item.choice || item.extras || wantsMilk(item));
  const isAvailable = (item) => item.available !== false;

  function basePrice(item, sizeIndex) {
    const sizes = sizesOf(item);
    if (sizes) return sizes[sizeIndex || 0].price;
    return item.price != null ? item.price : item.cat.price;
  }

  /* ---------- the order ---------- */

  // Each line: { id, size, choice, milk, extras: [indexes], note, qty }
  let lines = [];
  let customer = { name: "" };

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved) return;
      customer.name = saved.name || "";
      // Drop anything that has since left the menu or sold out.
      lines = (saved.lines || []).filter((line) => {
        const item = items.get(line.id);
        if (!item || !isAvailable(item) || !(line.qty > 0)) return false;
        const sizes = sizesOf(item);
        return sizes ? sizes[line.size] != null : true;
      });
    } catch (error) {
      /* private browsing or blocked storage: the order just won't be remembered */
    }
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, name: customer.name }));
    } catch (error) {}
  }

  // Two lines are "the same" when everything except the quantity matches.
  const lineKey = (line) => JSON.stringify([line.id, line.size, line.choice, line.milk, line.extras, line.note]);

  function unitPrice(line) {
    const item = items.get(line.id);
    const extras = (line.extras || []).reduce((sum, index) => sum + item.extras[index].price, 0);
    return basePrice(item, line.size) + extras;
  }

  // "ענק שלנו, שיבולת שועל, תוספת מנת אספרסו"
  function lineDetails(line) {
    const item = items.get(line.id);
    const sizes = sizesOf(item);
    return [
      sizes && sizes[line.size].he,
      line.choice,
      line.milk && "חלב " + line.milk,
      ...(line.extras || []).map((index) => item.extras[index].he),
    ].filter(Boolean);
  }

  function addLine(newLine) {
    const existing = lines.find((line) => lineKey(line) === lineKey(newLine));
    if (existing) existing.qty += newLine.qty;
    else lines.push(newLine);
    changed();
  }

  function changeQty(line, delta) {
    line.qty += delta;
    if (line.qty <= 0) lines = lines.filter((other) => other !== line);
    changed();
  }

  const countFor = (id) => lines.filter((line) => line.id === id).reduce((sum, line) => sum + line.qty, 0);
  const totalCount = () => lines.reduce((sum, line) => sum + line.qty, 0);

  // "Perfect pair": every gazoz can that has a half sandwich to go with it.
  function pairDeal() {
    const pair = config.pair;
    if (!pair) return null;
    let firsts = 0;
    let seconds = 0;
    let firstPrice = 0;
    let secondPrice = 0;
    lines.forEach((line) => {
      const item = items.get(line.id);
      if (line.id === pair.first.item && line.size === pair.first.size) {
        firsts += line.qty;
        firstPrice = basePrice(item, line.size);
      } else if (item.cat.id === pair.second.category && item.sizes == null && line.size === pair.second.size) {
        seconds += line.qty;
        secondPrice = basePrice(item, line.size);
      }
    });
    const count = Math.min(firsts, seconds);
    const saving = firstPrice + secondPrice - pair.price;
    return count && saving > 0 ? { count, amount: count * saving } : null;
  }

  function total() {
    const sum = lines.reduce((acc, line) => acc + unitPrice(line) * line.qty, 0);
    const deal = pairDeal();
    return sum - (deal ? deal.amount : 0);
  }

  // Called after every change to the order.
  function changed() {
    save();
    refreshMenuControls();
    renderCartBar();
    if (cartDialog.open) renderCart();
  }

  /* ---------- drawing the menu ---------- */

  const controls = new Map(); // item id -> the element holding its add button / stepper

  function stepper(qty, onMinus, onPlus, name) {
    return el(
      "span",
      { class: "stepper" },
      el("button", { type: "button", "aria-label": "להוריד אחד: " + name, onclick: onMinus }, "−"),
      el("span", { class: "qty", "aria-label": qty + " בהזמנה" }, String(qty)),
      el("button", { type: "button", "data-plus": true, "aria-label": "להוסיף עוד אחד: " + name, onclick: onPlus }, "+")
    );
  }

  function drawControl(item, focusAfter) {
    const holder = controls.get(item.id);
    const name = itemName(item);
    const count = countFor(item.id);
    let control;

    if (!isAvailable(item)) {
      control = el("span", { class: "soldout" }, "נגמר להיום");
    } else if (!ordering) {
      holder.replaceChildren();
      return;
    } else if (hasOptions(item)) {
      // Needs a question answered first (size, flavour…), so "+" opens the options panel.
      control = el(
        "button",
        { type: "button", class: "add", "aria-label": "להוסיף להזמנה: " + name, onclick: () => openItem(item) },
        "+",
        count ? el("span", { class: "badge", "aria-label": count + " בהזמנה" }, String(count)) : null
      );
    } else if (count) {
      const line = lines.find((other) => other.id === item.id);
      control = stepper(
        count,
        () => (changeQty(line, -1), drawControl(item, true)),
        () => (changeQty(line, 1), drawControl(item, true)),
        name
      );
    } else {
      control = el(
        "button",
        {
          type: "button",
          class: "add",
          "aria-label": "להוסיף להזמנה: " + name,
          onclick: () => {
            addLine({ id: item.id, size: null, choice: null, milk: null, extras: [], note: "", qty: 1 });
            announce(name + " נוסף להזמנה");
            drawControl(item, true);
          },
        },
        "+"
      );
    }
    holder.replaceChildren(control);
    // Keep keyboard focus where the person was, even though the button was redrawn.
    if (focusAfter) (holder.querySelector("[data-plus]") || holder.querySelector("button")).focus();
  }

  function refreshMenuControls() {
    items.forEach((item) => drawControl(item, false));
  }

  function drawPrices(item) {
    const sizes = sizesOf(item);
    if (!sizes) return el("span", { class: "pr" }, money(basePrice(item)));
    return sizes.map((size) => el("span", { class: "pr" }, el("small", {}, size.he), " ", money(size.price)));
  }

  const TAGS = { v: ["V", "טבעוני"], gf: ["GF", "ללא גלוטן"] };

  function drawItem(item) {
    const tags = item.tags || [];
    const holder = el("div", { class: "control" });
    controls.set(item.id, holder);

    return el(
      "li",
      { class: "item" + (isAvailable(item) ? "" : " off") },
      el(
        "div",
        { class: "item-txt" },
        el(
          "h4",
          {},
          nameNode(item),
          tags.includes("fav") ? el("span", { class: "hb", role: "img", "aria-label": "חביב הבית" }, " ◆") : null
        ),
        item.he && item.en ? el("span", { class: "he-name" }, item.he) : null,
        item.desc ? el("p", {}, item.desc + (item.season ? " · לפי העונה" : "")) : null,
        tags.some((tag) => TAGS[tag])
          ? el(
              "span",
              { class: "tags" },
              tags.filter((tag) => TAGS[tag]).map((tag) => el("abbr", { title: TAGS[tag][1] }, TAGS[tag][0]))
            )
          : null
      ),
      el("div", { class: "item-buy" }, el("div", { class: "prices" }, drawPrices(item)), holder)
    );
  }

  function drawMenu() {
    const list = doc.getElementById("menu-list");
    const chips = doc.getElementById("chips");
    list.replaceChildren();

    menu.forEach((cat) => {
      const headingId = "cat-h-" + cat.id;
      chips.append(el("a", { href: "#cat-" + cat.id, "data-cat": cat.id }, cat.he));
      list.append(
        el(
          "section",
          { class: "cat" + (cat.photo ? " has-photo" : ""), id: "cat-" + cat.id, "aria-labelledby": headingId },
          el(
            "header",
            { class: "cat-head" },
            el("div", { class: "cat-title" }, el("h3", { id: headingId }, latin(cat.en)), el("span", { class: "cat-he" }, cat.he)),
            cat.note ? el("p", { class: "note" }, cat.note) : null,
            cat.photo
              ? el("img", { src: cat.photo.src, alt: cat.photo.alt, loading: "lazy", width: 1000, height: 1333 })
              : null
          ),
          el(
            "ul",
            { class: "items" },
            cat.items.map((item) => drawItem(items.get(item.id)))
          )
        )
      );
    });
    refreshMenuControls();
    watchCategories();
  }

  // Highlight the chip of the category currently on screen.
  function watchCategories() {
    const chips = doc.getElementById("chips");
    const links = Array.from(chips.querySelectorAll("a"));
    const sections = Array.from(doc.querySelectorAll(".cat"));
    let current = null;
    let ticking = false;

    function update() {
      ticking = false;
      // The current category is the last one whose top has passed under the chips.
      const line = chips.getBoundingClientRect().bottom + 40;
      let found = sections[0];
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= line) found = section;
      });
      const id = found.id.replace("cat-", "");
      if (id === current) return;
      current = id;
      links.forEach((link) => {
        if (link.dataset.cat === id) {
          link.setAttribute("aria-current", "true");
          // Slide the row of chips so the current one is centred.
          const chipBox = link.getBoundingClientRect();
          const rowBox = chips.getBoundingClientRect();
          chips.scrollBy({ left: chipBox.left + chipBox.width / 2 - (rowBox.left + rowBox.width / 2) });
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }
    addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }

  /* ---------- the options panel (size, flavour, milk…) ---------- */

  const itemDialog = doc.getElementById("item-dialog");
  const itemForm = doc.getElementById("item-form");
  let openedItem = null;

  // A group of pill-shaped radio buttons.
  function radioGroup(legend, name, options) {
    return el(
      "fieldset",
      { class: "pills" },
      el("legend", {}, legend),
      options.map((option, index) =>
        el(
          "label",
          {},
          el("input", { type: "radio", name, value: String(index), checked: index === 0, onchange: updateItemPrice }),
          el("span", {}, option)
        )
      )
    );
  }

  function openItem(item) {
    openedItem = item;
    const sizes = sizesOf(item);
    doc.getElementById("item-title").replaceChildren(nameNode(item));
    doc.getElementById("item-desc").textContent = [item.en && item.he, item.desc].filter(Boolean).join(" · ");

    const fields = doc.getElementById("item-fields");
    const groups = [
      sizes
        ? radioGroup(
            "גודל",
            "size",
            sizes.map((size) => size.he + " · " + money(size.price))
          )
        : null,
      item.choice ? radioGroup(item.choice.he, "choice", item.choice.options) : null,
      wantsMilk(item) ? radioGroup("איזה חלב?", "milk", config.milks) : null,
      item.extras
        ? el(
            "fieldset",
            { class: "pills" },
            el("legend", {}, "תוספות"),
            item.extras.map((extra, index) =>
              el(
                "label",
                {},
                el("input", { type: "checkbox", name: "extra", value: String(index), onchange: updateItemPrice }),
                el("span", {}, extra.he + " · " + money(extra.price))
              )
            )
          )
        : null,
    ];
    fields.replaceChildren(...groups.filter(Boolean));
    itemForm.elements.note.value = "";
    itemForm.elements.note.placeholder =
      item.milk && !config.milks.length ? "איזה חלב? בלי קצף? חם במיוחד?" : "משהו שכדאי שנדע?";
    setItemQty(1);
    itemDialog.showModal();
  }

  let itemQty = 1;
  function setItemQty(qty) {
    itemQty = Math.max(1, Math.min(20, qty));
    doc.getElementById("item-qty").textContent = String(itemQty);
    updateItemPrice();
  }

  // Read the options panel into an order line.
  function readItemForm() {
    const item = openedItem;
    const data = new FormData(itemForm);
    return {
      id: item.id,
      size: sizesOf(item) ? Number(data.get("size")) : null,
      choice: item.choice ? item.choice.options[Number(data.get("choice"))] : null,
      milk: wantsMilk(item) ? config.milks[Number(data.get("milk"))] : null,
      extras: data.getAll("extra").map(Number),
      note: String(data.get("note") || "").trim(),
      qty: itemQty,
    };
  }

  function updateItemPrice() {
    if (!openedItem) return;
    const line = readItemForm();
    doc.getElementById("item-submit").textContent = "להוסיף · " + money(unitPrice(line) * line.qty);
  }

  doc.getElementById("item-minus").addEventListener("click", () => setItemQty(itemQty - 1));
  doc.getElementById("item-plus").addEventListener("click", () => setItemQty(itemQty + 1));
  itemForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const item = openedItem;
    addLine(readItemForm());
    itemDialog.close();
    announce(itemName(item) + " נוסף להזמנה");
    controls.get(item.id).querySelector("button").focus();
  });

  /* ---------- the order bar and panel ---------- */

  const cartBar = doc.getElementById("cartbar");
  const cartDialog = doc.getElementById("cart");
  const orderForm = doc.getElementById("order-form");

  const countText = (n) => (n === 1 ? "פריט אחד" : n + " פריטים");

  function renderCartBar() {
    const count = ordering ? totalCount() : 0;
    cartBar.hidden = count === 0;
    doc.body.classList.toggle("has-order", count > 0);
    doc.getElementById("cartbar-count").textContent = countText(count);
    doc.getElementById("cartbar-total").textContent = money(total());
  }

  function renderCart() {
    const empty = lines.length === 0;
    doc.getElementById("cart-empty").hidden = !empty;
    orderForm.hidden = empty;
    doc.getElementById("cart-sent").hidden = true;
    if (empty) return;

    doc.getElementById("cart-lines").replaceChildren(
      ...lines.map((line, index) => {
        const item = items.get(line.id);
        const name = itemName(item);
        const details = [item.en && item.he, ...lineDetails(line)].filter(Boolean);
        return el(
          "li",
          {},
          el(
            "div",
            { class: "line-txt" },
            el("strong", {}, nameNode(item)),
            details.length ? el("span", {}, details.join(" · ")) : null,
            line.note ? el("span", { class: "line-note" }, "״" + line.note + "״") : null
          ),
          stepper(
            line.qty,
            () => (changeQty(line, -1), focusLine(index, false)),
            () => (changeQty(line, 1), focusLine(index, true)),
            name
          ),
          el("span", { class: "pr" }, money(unitPrice(line) * line.qty))
        );
      })
    );

    const deal = pairDeal();
    const dealRow = doc.getElementById("cart-deal");
    dealRow.hidden = !deal;
    if (deal) {
      dealRow.replaceChildren(
        el("span", {}, latin(config.pair.label), " " + config.pair.he + (deal.count > 1 ? " × " + deal.count : "")),
        el("span", { class: "pr", dir: "ltr" }, "−" + money(deal.amount))
      );
    }
    doc.getElementById("cart-total").textContent = money(total());
  }

  // After the list is redrawn, put keyboard focus back on the same line's button.
  function focusLine(index, plus) {
    const row = doc.getElementById("cart-lines").children[index];
    const button = row && lines.length ? row.querySelector(plus ? "[data-plus]" : "button") : null;
    (button || cartDialog.querySelector("[data-close]")).focus();
  }

  function fillPickupTimes() {
    const select = orderForm.elements.time;
    const { slots } = HOURS.pickupSlots();
    const before = select.value;
    select.replaceChildren(...slots.map((slot) => el("option", { value: slot.value }, slot.text)));
    if (slots.some((slot) => slot.value === before)) select.value = before;

    const status = HOURS.status();
    doc.getElementById("cart-closed").hidden = status.open;
    doc.getElementById("cart-closed").textContent = status.open ? "" : status.text + ". אפשר להזמין כבר עכשיו לפתיחה.";
  }

  function openCart() {
    orderForm.elements.name.value = customer.name;
    fillPickupTimes();
    renderCart();
    cartDialog.showModal();
  }

  cartBar.addEventListener("click", openCart);

  orderForm.elements.name.addEventListener("input", (event) => {
    customer.name = event.target.value;
    doc.getElementById("name-error").hidden = true;
    event.target.removeAttribute("aria-invalid");
    save();
  });

  /* ---------- sending to WhatsApp ---------- */

  function buildMessage(name, time, note) {
    const pickup = time === "asap" ? "כמה שיותר מהר" : time;
    const rows = lines.map((line) => {
      const item = items.get(line.id);
      const details = lineDetails(line);
      let row = line.qty + " × " + itemName(item);
      if (details.length) row += " (" + details.join(", ") + ")";
      row += " · " + money(unitPrice(line) * line.qty);
      if (line.note) row += "\n   ↳ " + line.note;
      return row;
    });
    const deal = pairDeal();
    if (deal) rows.push(config.pair.label + (deal.count > 1 ? " × " + deal.count : "") + ": הנחה " + money(deal.amount));

    return [
      "היי " + config.ownerName + ", הזמנה מהאתר 🌿",
      "על שם: " + name,
      "איסוף: " + pickup,
      "",
      rows.join("\n"),
      "",
      "סה״כ: " + money(total()),
      note ? "הערות: " + note : null,
    ]
      .filter((row) => row !== null)
      .join("\n");
  }

  orderForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const nameField = orderForm.elements.name;
    const name = nameField.value.trim();
    if (!name) {
      doc.getElementById("name-error").hidden = false;
      nameField.setAttribute("aria-invalid", "true");
      nameField.focus();
      return;
    }
    const message = buildMessage(name, orderForm.elements.time.value, orderForm.elements.note.value.trim());
    window.open("https://wa.me/" + config.whatsapp + "?text=" + encodeURIComponent(message), "_blank", "noopener");

    // WhatsApp is now open in another tab or app. Leave the order in place
    // in case it didn't open, and offer to clear it.
    orderForm.hidden = true;
    const sent = doc.getElementById("cart-sent");
    sent.hidden = false;
    sent.querySelector("h3").focus();
  });

  doc.getElementById("sent-back").addEventListener("click", renderCart);
  doc.getElementById("sent-clear").addEventListener("click", () => {
    lines = [];
    orderForm.elements.note.value = "";
    changed();
    cartDialog.close();
    announce("ההזמנה נוקתה");
  });

  // Close buttons, and a tap on the dark backdrop, close either panel.
  [itemDialog, cartDialog].forEach((dialog) => {
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  /* ---------- start ---------- */

  load();
  if (!ordering) {
    // Menu only: reword the two lines that promise ordering.
    doc.body.classList.add("no-order");
    doc.querySelectorAll("[data-menu-only]").forEach((node) => (node.textContent = node.dataset.menuOnly));
  }
  drawMenu();
  renderCartBar();
})();
