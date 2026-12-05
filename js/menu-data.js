/*
  D'Lusha's — everything that changes day to day lives in this one file:
  the cart's details, opening hours, and the whole menu.

  HOW TO EDIT
  - Change a price:        edit the number after `price:`.
  - Mark something sold out: add `available: false` to that item
                             (remove the line, or set it to true, to bring it back).
  - Change opening hours:  edit `hours` below. Times are 24-hour "HH:MM".
  - Close for a holiday:   add the date to `closedDates`, e.g. "2026-12-25".

  Keep the commas and quotation marks exactly as they are. If the menu
  disappears from the site after an edit, a comma or quote is missing.
*/

window.DLUSHAS = {
  config: {
    name: "D'Lusha's",
    ownerName: "הילה",
    whatsapp: "972509591386", // international format, no + or dashes
    phoneDisplay: "050-959-1386",

    // Ordering through the site. false = people can read the menu but not order.
    // Change to true to switch on the "+" buttons and the WhatsApp order.
    ordering: false,

    // Minutes Hila needs between receiving an order and it being ready.
    leadMinutes: 15,
    // Pickup times are offered in steps of this many minutes.
    slotMinutes: 15,

    // TODO (ask Hila): the milks on offer, e.g. ["רגיל", "שיבולת שועל", "שקדים", "סויה"].
    // While this list is empty, customers write their milk in the notes box.
    milks: [],

    // "Perfect pair": a can of gazoz + half a sandwich for one price.
    // TODO (ask Hila): confirm it applies to the can (not the bottle).
    pair: {
      label: "Perfect pair",
      he: "גזוז + חצי כריך",
      price: 31,
      first: { item: "gazoz", size: 0 }, // size 0 = the first size listed (can)
      second: { category: "slice", size: 0 }, // size 0 = half
    },
  },

  // 0 = Sunday … 6 = Saturday. Each day is a list of [open, close] ranges.
  hours: {
    0: [],
    1: [["07:30", "14:00"]],
    2: [["07:30", "14:00"]],
    3: [["07:30", "14:00"], ["16:00", "19:30"]],
    4: [["07:30", "14:00"], ["16:00", "19:30"]],
    5: [["07:30", "12:30"]],
    6: [],
  },

  // Dates the cart is closed even though the weekday is normally open: "YYYY-MM-DD".
  closedDates: [],

  /*
    THE MENU
    Each category has: id, he (Hebrew name), en (English nickname), an optional
    note and photo, and a list of items.

    Each item has:
      id        a unique short English name, never shown to customers
      en / he   English name (shown first) and/or Hebrew name (at least one)
      desc      the description line
      price     one price            — OR —
      sizes     a list of { he, price } when there are two prices
      choice    a question with options, e.g. which flavour
      extras    paid add-ons, each { he, price }
      milk      true if the customer picks a milk (uses config.milks)
      tags      "fav" (house favourite ◆), "v" (vegan), "gf" (gluten free)
      available false = shown as "sold out for today" and can't be ordered

    A category can also set `price` or `sizes` once for all of its items
    (the shakes and the sandwiches do this).
  */
  menu: [
    {
      id: "coffee",
      he: "קפה",
      en: "Coffee based",
      note: "קפה אורגני בקלייה ישראלית, על חלב לבחירה. תחליפי החלב ללא תוספת סוכר.",
      photo: { src: "images/latte.jpg", alt: "כוס עם ציור לב בקצף" },
      items: [
        {
          id: "batch-brew",
          en: "Batch brew",
          desc: "פילטר ממכונת דריפ",
          // TODO (ask Hila): confirm what the two prices stand for.
          sizes: [{ he: "רגיל", price: 13 }, { he: "גדול", price: 15 }],
          tags: ["fav"],
        },
        {
          id: "espresso",
          he: "אספרסו",
          en: "Express yourself",
          desc: "ישר לווריד",
          // TODO (ask Hila): confirm single / double.
          sizes: [{ he: "יחיד", price: 10 }, { he: "כפול", price: 12 }],
        },
        {
          id: "macchiato",
          he: "מקיאטו",
          en: "Macho",
          desc: "אספרסו עם טיפת חלב לבחירתכם",
          sizes: [{ he: "יחיד", price: 11 }, { he: "כפול", price: 13 }],
          milk: true,
        },
        {
          id: "americano",
          he: "אמריקנו",
          en: "American idol",
          sizes: [{ he: "רגיל", price: 12 }, { he: "גדול", price: 13 }],
        },
        {
          id: "hafuch",
          he: "הפוך",
          en: "Cap your chinos",
          sizes: [{ he: "רגיל", price: 15 }, { he: "ענק שלנו", price: 18 }],
          extras: [{ he: "תוספת מנת אספרסו", price: 1 }],
          milk: true,
        },
      ],
    },
    {
      id: "hot",
      he: "חמים וטעים",
      en: "Speciality drinks",
      photo: { src: "images/matcha.jpg", alt: "כוס מאצ'ה קרה עם קרח" },
      items: [
        {
          id: "cocoa",
          he: "קקאו אורגני",
          en: "Organic cocoa",
          // TODO (ask Hila): confirm what the two prices stand for (also for the mocha).
          sizes: [{ he: "רגיל", price: 15 }, { he: "גדול", price: 18 }],
          milk: true,
        },
        {
          id: "mocha",
          he: "מוקה",
          en: "Mock-a",
          desc: "קפה עם קקאו אורגני",
          sizes: [{ he: "רגיל", price: 16 }, { he: "גדול", price: 19 }],
          milk: true,
        },
        { id: "mexicano", he: "שוקו מקסיקני חריף", en: "Spicy mexicano", price: 16, milk: true },
        {
          id: "matcha",
          he: "מאצ'ה",
          en: "It's a matcha",
          sizes: [{ he: "חמה", price: 19 }, { he: "קרה", price: 23 }],
          milk: true,
        },
        {
          id: "golden-milk",
          he: "גולדן מילק",
          en: "Golden milk",
          desc: "משקה הודי חם על בסיס כורכום ותבלינים, על חלב לבחירה",
          price: 12,
          milk: true,
        },
        {
          id: "tea",
          he: "תה",
          en: "Cuppa T",
          price: 11,
          choice: { he: "איזה תה?", options: ["שחור", "ירוק", "קמומיל", "ארל גריי", "יסמין"] },
        },
      ],
    },
    {
      id: "cold",
      he: "משקאות הבית",
      en: "House cold",
      note: "כל המשקאות מוגשים בגודל Extra Large.",
      items: [
        {
          id: "goldbrew",
          en: "Goldbrew",
          desc: "חליטה של קפה אורגני 100% ערביקה בהשריה ארוכה של 24 שעות",
          price: 21,
          tags: ["fav", "v", "gf"],
        },
        {
          id: "cold-coffee",
          he: "קפה / אמריקנו קר",
          en: "Cold coffee & American",
          desc: "קפה אורגני או אספרסו על קרח, עם חלב לבחירתך",
          price: 19,
          choice: { he: "איזה?", options: ["קפה קר", "אמריקנו קר"] },
          milk: true,
          tags: ["gf"],
        },
        {
          id: "ice-tea",
          he: "תה קר הביתי",
          en: "Ice tea",
          desc: "קינמון, ליקריש. מתוק טבעי בלי ממתיק",
          price: 16,
          tags: ["v", "gf"],
        },
      ],
    },
    {
      id: "shakes",
      he: "שייקים",
      en: "Shake it up",
      note: "טבעיים, ללא תוספת סוכר, על בסיס מים וחלב שקדים.",
      photo: { src: "images/shakes.jpg", alt: "שלושה שייקים: סגול, ירוק וצהוב" },
      price: 30, // every shake costs the same
      items: [
        {
          id: "shake-your-mama",
          en: "Shake your mama",
          desc: "פסיפלורה, אוכמניות, קינמון, חמאת בוטנים, זרעי צ'יה וקקאו נא",
          tags: ["fav", "v", "gf"],
        },
        { id: "sunkissed", en: "Sunkissed", desc: "מנגו, תפוז, בננה, וניל", tags: ["v", "gf"] },
        { id: "green-machine", en: "Green machine", desc: "אננס, ספירולינה, נענע, ג'ינג'ר, תמר", tags: ["v", "gf"] },
        {
          id: "purple-didi",
          en: "Purple didi",
          desc: "אוכמניות, תותים, מנגו, פטרוזיליה, סלרי ותערובת ירוקים",
          tags: ["v", "gf"],
        },
        { id: "havana-club", en: "Havana club", desc: "ליצ'י, קוקוס, אננס ובננה", tags: ["v", "gf"] },
        { id: "strawberry-banana", he: "תות בננה", desc: "תות שדה ובננה טבעיים", tags: ["v", "gf"] },
      ],
    },
    {
      id: "local",
      he: "מעסקים ישראליים",
      en: "Local & sourced",
      items: [
        {
          id: "kombucha",
          en: "Kombucha",
          desc: "השמפניה של התה",
          price: 21,
          choice: { he: "איזה טעם?", options: ["ג'ינג'ר", "פטל", "ברי", "קולה"] },
          tags: ["v", "gf"],
        },
        {
          id: "gazoz",
          he: "גזוז של גרופר",
          en: "Gazoz",
          desc: "סודה בטעמים",
          sizes: [{ he: "פחית", price: 11 }, { he: "בקבוק", price: 14.5 }],
          choice: { he: "איזה טעם?", options: ["תפוח", "תפוז", "לימון"] },
          tags: ["v", "gf"],
        },
        {
          id: "juice",
          he: "מיץ סחוט",
          en: "OJ / Apple",
          desc: "מיץ טבעי וטרי ללא תוספת סוכר",
          price: 16,
          choice: { he: "איזה מיץ?", options: ["תפוז", "תפוח"] },
          tags: ["v", "gf"],
        },
        {
          id: "hot-cider",
          he: "סיידר חם",
          en: "Hot cider",
          desc: "כוס סיידר תפוחים חמה עם קינמון",
          price: 16,
          tags: ["v", "gf"],
        },
      ],
    },
    {
      id: "slice",
      he: "על הפרוסה",
      en: "Slice me up",
      note: "כריך מלחם מחמצת מקמחים מלאים בלבד, בעבודת יד. הגבינות מהמגבן של דורון, הממרחים תוצרת בית.",
      photo: { src: "images/sandwich.jpg", alt: "כריך מחמצת חצוי עם עלים ירוקים" },
      sizes: [{ he: "חצי", price: 24 }, { he: "שלם", price: 42 }], // every sandwich
      items: [
        {
          id: "kobi",
          en: "The Kobi",
          desc: 'ממרח סלק ביתי, גבינת עיזים רכה "בושה", עלים, ויניגרט',
          tags: ["fav"],
          photo: { src: "images/menu/kobi.jpg", alt: "כריך The Kobi" },
        },
        {
          id: "trio",
          en: "Trio",
          desc: "ממרח פסטו שלנו, עגבניה מתוקה, מנגולד ופטה בעבודת יד",
          photo: { src: "images/menu/trio.jpg", alt: "כריך Trio" },
        },
        {
          id: "tune-in",
          en: "Tune-in",
          desc: "טונה, מיונז טומי, פרוסות מלפפון אורגני",
          photo: { src: "images/menu/tune-in.jpg", alt: "כריך Tune-in" },
        },
        {
          id: "avocado-heaven",
          en: "Avocado heaven",
          desc: "אבוקדו אורגני עם טחינה אתיופית",
          season: true, // shows "לפי העונה"
          tags: ["v"],
          photo: { src: "images/menu/avocado-heaven.jpg", alt: "כריך Avocado heaven" },
        },
        {
          id: "smashing-pumpkins",
          en: "Smashing pumpkins",
          desc: "דלעת צלויה, ממרח זיתים ושקדים קלויים",
          season: true,
          tags: ["v"],
          photo: { src: "images/menu/smashing-pumpkins.jpg", alt: "כריך Smashing pumpkins" },
        },
        {
          id: "labane",
          en: "Hila's labane",
          desc: "צלחת לאבנה של הילה עם סומק, זעתר, פירות, שמן זית וסירופ עדין, לצד לחם מחמצת פריך",
          price: 39,
        },
      ],
    },
    {
      id: "toasts",
      he: "טוסטים",
      en: "Toasts",
      note: "גבינות משובחות ממחלבה מקומית, נמסות בפה.",
      items: [
        {
          id: "tuna-melt",
          en: "Tuna melt",
          desc: "כשרוצים גם טונה וגם טוסט. ברינזה, טונה ודיז'ון",
          price: 42,
          tags: ["fav"],
          photo: { src: "images/menu/tuna-melt.jpg", alt: "טוסט Tuna melt" },
        },
        {
          id: "im-melting",
          en: "I'm melting",
          desc: "גבינת ברינזה של דורון, שמן זית כתית על לחם מחמצת שיפון",
          price: 38,
        },
        {
          id: "im-special",
          en: "I'm special",
          desc: "ממרח הפסטו שלנו ופרוסות עגבניה אורגנית",
          price: 39,
          photo: { src: "images/menu/im-special.jpg", alt: "טוסט I'm special" },
        },
        {
          id: "gluten-free-toast",
          en: "Gluten-free toast",
          desc: 'טוסט בג\'בטה ללא גלוטן מבית "גלוטריה", עם גבינה נמסה',
          price: 38,
          tags: ["gf"],
          photo: { src: "images/menu/gluten-free-toast.jpg", alt: "טוסט בג'בטה ללא גלוטן עם גבינה נמסה" },
        },
      ],
    },
    {
      id: "bowls",
      he: "קערות בריאות",
      en: "Healthy bowls",
      note: "שאי אפשר לעמוד בפניהן.",
      photo: { src: "images/acai.jpg", alt: "קערת אסאי עם תותים, בננה וקוקוס" },
      items: [
        {
          id: "acai",
          he: "אסאי",
          desc: "בלנד קפוא של אסאי, פירות יער ובננה עם חלב שקדים, מהודר במוזלי, פירות העונה, קוקוס וזליפת דבש",
          price: 42,
          tags: ["fav", "v"],
        },
        {
          id: "goat-yogurt",
          he: "יוגורט עיזים",
          desc: "יוגורט אורגני מקושט בגרנולה בעבודת יד, פירות העונה, זרעי צ'יה ומייפל אורגני",
          price: 42,
        },
        {
          id: "salad",
          he: "סלט היום",
          desc: "קערת ירקות אורגניים צבעוניים מהשוק המקומי, עלים טריים, שקדים קלויים ורוטב הבית. מתחלף מדי יום",
          price: 34,
          tags: ["v"],
        },
        {
          id: "hot-oats",
          en: "Hot oats",
          desc: "שיבולת שועל חמה ומנחמת עם צ'יה, קינמון, פירות, מייפל ווניל, תערובת זרעים",
          price: 34,
          tags: ["v"],
        },
        {
          id: "soup",
          he: "מרק היום שלנו",
          desc: "קדירה של אהבה, בישול איטי, מחומרי גלם אורגניים נבחרים. מוגש לצד המחמצת שלנו, מתחלף מדי יום",
          price: 34,
          tags: ["v"],
        },
      ],
    },
    {
      id: "sweets",
      he: "מתוקים",
      en: "Sweet treats",
      items: [
        { id: "cookies", he: "2 עוגיות עגולות", desc: "בעבודת יד, שורשי ציון", price: 16, tags: ["v"] },
        {
          id: "squares",
          he: "3 ריבועים / כדורים",
          desc: "טבעיים וללא גלוטן",
          price: 12,
          choice: { he: "מה בא לכם?", options: ["ריבועים", "כדורים"] },
          tags: ["v"],
        },
        {
          id: "biscotti",
          he: "ביסקוטי",
          sizes: [{ he: "יחידה", price: 14 }, { he: "שלישייה", price: 31 }],
          choice: { he: "איזה?", options: ["אגוזי מלך ושוקולד", "חמוציות ופקאן"] },
          tags: ["v"],
        },
        { id: "lish", he: "ליש בטעמים", price: 5 },
        { id: "shluk", he: "שלוק", price: 4 },
      ],
    },
  ],
};
