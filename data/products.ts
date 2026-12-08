/**
 * VAYRO starter catalogue.
 *
 * This file is the single source for the seed data:
 *  - the site reads it directly when Supabase is not configured yet, and
 *  - `npm run seed:sql` turns it into supabase/seed.sql.
 *
 * TODO(owner): every price, stock number, edition size, drop date, product name and
 * description below is a placeholder. Replace with real values (or edit them in /admin
 * once Supabase is connected; the database then becomes the source of truth).
 *
 * Image paths point at crops of the brand reference boards in /public/brand.
 * TODO(owner): replace /public/products/** with real product photography.
 */
import type { Collection, Drop, Product } from "../src/lib/types";

const P = (slug: string, file: string) => `/products/${slug}/${file}.jpg`;

export const collections: Collection[] = [
  {
    slug: "training",
    name: { en: "Training Collection", ar: "مجموعة التمرين" },
    tagline: { en: "Lighter. Stronger. Bolder.", ar: "أخف. أقوى. أجرأ." },
    accent: "#C9CBD1",
    tint: "#17171A",
    image: "/editorial/set-training.jpg",
    sort: 1,
  },
  {
    slug: "future-motion",
    name: { en: "Future Motion Collection", ar: "مجموعة فيوتشر موشن" },
    tagline: { en: "Innovative designs. Superior comfort.", ar: "تصميمات مبتكرة. راحة فائقة." },
    accent: "#3D5AFE",
    tint: "#1B2240",
    image: "/products/future-motion-half-zip-hoodie-midnight/front.jpg",
    sort: 2,
  },
  {
    slug: "drop-01",
    name: { en: "Drop 01 — Marble", ar: "الإصدار ٠١ — رخام" },
    tagline: { en: "Limited drops. Never restocked.", ar: "إصدارات محدودة. لا تتكرر." },
    accent: "#9BC53D",
    tint: "#2A3020",
    image: "/products/drop-01-marble-hoodie-olive/front.jpg",
    sort: 3,
  },
  {
    slug: "drop-02",
    name: { en: "Drop 02 — Storm", ar: "الإصدار ٠٢ — عاصفة" },
    tagline: { en: "More than clothes. A movement.", ar: "أكثر من مجرد ملابس. إنها حركة." },
    accent: "#5B63B7",
    tint: "#1C1E3A",
    image: "/products/storm-hoodie-indigo/front.jpg",
    sort: 4,
  },
];

export const drops: Drop[] = [
  {
    slug: "drop-01-marble",
    number: 1,
    name: { en: "Drop 01 — Marble", ar: "الإصدار ٠١ — رخام" },
    description: {
      en: "Olive marble print on heavyweight fleece. 150 numbered pieces per style. Sold out in Cairo.",
      ar: "طبعة رخامية زيتونية على قماش فليس ثقيل. ١٥٠ قطعة مرقّمة لكل موديل. نفدت بالكامل.",
    },
    collection: "drop-01",
    releaseAt: "2026-10-16T18:00:00+03:00", // TODO(owner): real date
    earlyAccessHours: 24,
    editionSize: 150,
    image: "/editorial/drop-01-board.jpg",
  },
  {
    slug: "drop-02-storm",
    number: 2,
    name: { en: "Drop 02 — Storm", ar: "الإصدار ٠٢ — عاصفة" },
    description: {
      en: "Indigo storm print, cut wide. 150 numbered pieces per style. Members get in 24 hours early.",
      ar: "طبعة العاصفة النيلية بقصّة واسعة. ١٥٠ قطعة مرقّمة لكل موديل. الأعضاء يشترون قبل الجميع بـ٢٤ ساعة.",
    },
    collection: "drop-02",
    releaseAt: "2027-01-15T19:00:00+02:00", // TODO(owner): real date
    earlyAccessHours: 24,
    editionSize: 150,
    image: "/editorial/drop-02-board.jpg",
  },
];

const apparel = (s: Partial<Record<"XS" | "S" | "M" | "L" | "XL" | "XXL", number>>) => s;

export const products: Product[] = [
  // ───────────── Training Collection ─────────────
  {
    id: "11111111-0000-4000-8000-000000000001",
    slug: "training-tee-black-silver",
    collection: "training",
    category: "tees",
    name: { en: "Training Tee — Black/Silver", ar: "تيشيرت تمرين — أسود/فضي" },
    description: {
      en: "Our everyday training tee. Bonded silver piping follows the body's lines, mesh panels vent heat, and the V chevron sits on the chest.",
      ar: "تيشيرت التمرين اليومي. خطوط فضية ملتصقة تتبع حركة الجسم، ولوحات شبكية للتهوية، وشعار V على الصدر.",
    },
    materials: {
      en: "88% recycled polyester, 12% elastane. Breathable mesh side panels.",
      ar: "٨٨٪ بوليستر معاد تدويره، ١٢٪ إيلاستين. لوحات جانبية شبكية للتهوية.",
    },
    colour: { name: { en: "Black/Silver", ar: "أسود/فضي" }, hex: "#0A0A0B" },
    prices: { EGP: 1800, USD: 55 }, // TODO(owner)
    images: {
      front: P("training-tee-black-silver", "front"),
      back: P("training-tee-black-silver", "back"),
      details: [
        P("training-tee-black-silver", "detail-1"),
        P("training-tee-black-silver", "detail-2"),
        P("training-tee-black-silver", "detail-3"),
      ],
    },
    stock: apparel({ XS: 6, S: 14, M: 4, L: 18, XL: 9, XXL: 2 }),
    fit: "regular",
    featured: true,
    lookGroup: "training-set",
    sort: 1,
    active: true,
  },
  {
    id: "11111111-0000-4000-8000-000000000002",
    slug: "training-shirt-black-silver",
    collection: "training",
    category: "training-shirts",
    name: { en: "Raglan Training Shirt — Black/Silver", ar: "قميص تمرين راجلان — أسود/فضي" },
    description: {
      en: "Raglan sleeves with triple shoulder stripes and sweeping silver side panels. Cut for full range of motion.",
      ar: "أكمام راجلان مع ثلاثة خطوط على الكتف ولوحات جانبية فضية. مصمم لحرية حركة كاملة.",
    },
    materials: {
      en: "A-DRY knit: 92% polyester, 8% elastane. 4-way stretch.",
      ar: "نسيج A-DRY: ٩٢٪ بوليستر، ٨٪ إيلاستين. مرونة في أربعة اتجاهات.",
    },
    colour: { name: { en: "Black/Silver", ar: "أسود/فضي" }, hex: "#0A0A0B" },
    prices: { EGP: 1950, USD: 60 }, // TODO(owner)
    images: {
      front: P("training-shirt-black-silver", "front"),
      back: P("training-shirt-black-silver", "back"),
      details: [P("training-shirt-black-silver", "detail-1"), P("training-shirt-black-silver", "detail-2")],
    },
    stock: apparel({ XS: 0, S: 8, M: 12, L: 3, XL: 10, XXL: 5 }),
    fit: "regular",
    featured: true,
    lookGroup: "training-set",
    sort: 2,
    active: true,
  },
  {
    id: "11111111-0000-4000-8000-000000000003",
    slug: "training-track-jacket-black-silver",
    collection: "training",
    category: "jackets",
    name: { en: "Track Jacket — Black/Silver", ar: "جاكيت تراك — أسود/فضي" },
    description: {
      en: "Full-zip track jacket with a stand collar, silver piping and chevron marks on both sleeves.",
      ar: "جاكيت تراك بسحاب كامل وياقة واقفة وخطوط فضية وشعار V على الكمّين.",
    },
    materials: { en: "Brushed tricot, 100% recycled polyester.", ar: "تريكو مصقول، ١٠٠٪ بوليستر معاد تدويره." },
    colour: { name: { en: "Black/Silver", ar: "أسود/فضي" }, hex: "#0A0A0B" },
    prices: { EGP: 3200, USD: 95 }, // TODO(owner)
    images: {
      front: P("training-track-jacket-black-silver", "front"),
      back: P("training-track-jacket-black-silver", "back"),
      details: [P("training-track-jacket-black-silver", "detail-1")],
    },
    stock: apparel({ XS: 3, S: 7, M: 9, L: 11, XL: 4, XXL: 1 }),
    fit: "regular",
    featured: true,
    lookGroup: "training-set",
    sort: 3,
    active: true,
  },
  {
    id: "11111111-0000-4000-8000-000000000004",
    slug: "training-track-pant-black-silver",
    collection: "training",
    category: "pants",
    name: { en: "Track Pant — Black/Silver", ar: "بنطلون تراك — أسود/فضي" },
    description: {
      en: "Tapered track pant with silver sweep panels, zip pockets and an elastic drawcord waist.",
      ar: "بنطلون تراك بقصّة مستدقّة ولوحات فضية وجيوب بسحاب وخصر مطاطي برباط.",
    },
    materials: { en: "Brushed tricot, 100% recycled polyester.", ar: "تريكو مصقول، ١٠٠٪ بوليستر معاد تدويره." },
    colour: { name: { en: "Black/Silver", ar: "أسود/فضي" }, hex: "#0A0A0B" },
    prices: { EGP: 2600, USD: 80 }, // TODO(owner)
    images: {
      front: P("training-track-pant-black-silver", "front"),
      back: P("training-track-pant-black-silver", "back"),
      details: [P("training-track-pant-black-silver", "detail-1")],
    },
    stock: apparel({ XS: 2, S: 6, M: 10, L: 8, XL: 5, XXL: 0 }),
    fit: "regular",
    lookGroup: "training-set",
    sort: 4,
    active: true,
  },

  // ───────────── Future Motion Collection ─────────────
  {
    id: "11111111-0000-4000-8000-000000000005",
    slug: "future-motion-training-shirt-midnight",
    collection: "future-motion",
    category: "training-shirts",
    name: { en: "Future Motion Training Shirt — Midnight", ar: "قميص تمرين فيوتشر موشن — ميدنايت" },
    description: {
      en: "Midnight navy with electric-blue contour lines that map the muscles underneath. Laser-cut ventilation down the spine.",
      ar: "كحلي داكن مع خطوط زرقاء كهربائية ترسم العضلات. فتحات تهوية مقصوصة بالليزر على طول الظهر.",
    },
    materials: { en: "Lightweight performance knit with laser-cut mesh.", ar: "نسيج رياضي خفيف مع شبك مقصوص بالليزر." },
    colour: { name: { en: "Midnight/Electric Blue", ar: "كحلي/أزرق كهربائي" }, hex: "#1B2240" },
    prices: { EGP: 2100, USD: 65 }, // TODO(owner)
    images: {
      front: P("future-motion-training-shirt-midnight", "front"),
      back: P("future-motion-training-shirt-midnight", "back"),
      details: [
        P("future-motion-training-shirt-midnight", "detail-1"),
        P("future-motion-training-shirt-midnight", "detail-2"),
        P("future-motion-training-shirt-midnight", "detail-3"),
      ],
    },
    stock: apparel({ XS: 4, S: 9, M: 13, L: 7, XL: 3, XXL: 2 }),
    fit: "regular",
    featured: true,
    lookGroup: "future-motion-set",
    sort: 5,
    active: true,
  },
  {
    id: "11111111-0000-4000-8000-000000000006",
    slug: "future-motion-half-zip-hoodie-midnight",
    collection: "future-motion",
    category: "hoodies",
    name: { en: "Future Motion Half-Zip Hoodie — Midnight", ar: "هودي نصف سحاب فيوتشر موشن — ميدنايت" },
    description: {
      en: "Funnel-neck half-zip with angular graphite panels, a kangaroo pocket and VAYRO down the sleeve.",
      ar: "هودي بياقة عالية ونصف سحاب، بلوحات رمادية زاوية وجيب أمامي وكلمة VAYRO على الكم.",
    },
    materials: { en: "380 gsm brushed-back cotton fleece.", ar: "فليس قطني مصقول من الداخل بوزن ٣٨٠ جم/م²." },
    colour: { name: { en: "Midnight", ar: "ميدنايت" }, hex: "#1B2240" },
    prices: { EGP: 3600, USD: 110 }, // TODO(owner)
    images: {
      front: P("future-motion-half-zip-hoodie-midnight", "front"),
      back: P("future-motion-half-zip-hoodie-midnight", "back"),
      details: [
        P("future-motion-half-zip-hoodie-midnight", "side"),
        P("future-motion-half-zip-hoodie-midnight", "detail-1"),
        P("future-motion-half-zip-hoodie-midnight", "detail-2"),
        P("future-motion-half-zip-hoodie-midnight", "detail-3"),
      ],
    },
    stock: apparel({ XS: 2, S: 5, M: 4, L: 9, XL: 6, XXL: 3 }),
    fit: "oversized",
    featured: true,
    lookGroup: "future-motion-set",
    sort: 6,
    active: true,
  },
  {
    id: "11111111-0000-4000-8000-000000000007",
    slug: "future-motion-wide-leg-pant-midnight",
    collection: "future-motion",
    category: "pants",
    name: { en: "Future Motion Wide-Leg Pant — Midnight", ar: "بنطلون واسع فيوتشر موشن — ميدنايت" },
    description: {
      en: "Wide-leg fleece pant with silver blade panels, a zip side pocket and a heavy drawcord.",
      ar: "بنطلون فليس واسع بلوحات فضية حادة وجيب جانبي بسحاب ورباط سميك.",
    },
    materials: { en: "380 gsm brushed-back cotton fleece.", ar: "فليس قطني مصقول من الداخل بوزن ٣٨٠ جم/م²." },
    colour: { name: { en: "Midnight", ar: "ميدنايت" }, hex: "#1B2240" },
    prices: { EGP: 3000, USD: 90 }, // TODO(owner)
    images: {
      front: P("future-motion-wide-leg-pant-midnight", "front"),
      back: P("future-motion-wide-leg-pant-midnight", "back"),
      details: [P("future-motion-wide-leg-pant-midnight", "side"), P("future-motion-wide-leg-pant-midnight", "detail-1")],
    },
    stock: apparel({ XS: 1, S: 4, M: 7, L: 6, XL: 2, XXL: 0 }),
    fit: "oversized",
    featured: true,
    lookGroup: "future-motion-set",
    sort: 7,
    active: true,
  },

  // ───────────── Drop 01 — Marble (sold out, in the archive) ─────────────
  {
    id: "11111111-0000-4000-8000-000000000008",
    slug: "drop-01-marble-hoodie-olive",
    collection: "drop-01",
    category: "hoodies",
    name: { en: "Drop 01 Marble Hoodie — Olive", ar: "هودي رخام الإصدار ٠١ — زيتوني" },
    description: {
      en: "All-over olive marble print with acid-green veins and an oversized back chevron. Numbered inside the neck.",
      ar: "طبعة رخامية زيتونية كاملة بعروق خضراء حمضية وشعار V كبير على الظهر. مرقّم من الداخل عند الرقبة.",
    },
    materials: { en: "420 gsm cotton fleece, all-over sublimation print.", ar: "فليس قطني ٤٢٠ جم/م² بطباعة كاملة." },
    colour: { name: { en: "Olive Marble", ar: "رخام زيتوني" }, hex: "#7A8B4E" },
    prices: { EGP: 4200, USD: 130 }, // TODO(owner)
    images: {
      front: P("drop-01-marble-hoodie-olive", "front"),
      back: P("drop-01-marble-hoodie-olive", "back"),
      details: [P("drop-01-marble-hoodie-olive", "detail-1")],
    },
    stock: apparel({ XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0 }),
    fit: "oversized",
    dropSlug: "drop-01-marble",
    editionSize: 150,
    lookGroup: "drop-01-set",
    sort: 8,
    active: true,
  },
  {
    id: "11111111-0000-4000-8000-000000000009",
    slug: "drop-01-wide-leg-pant-olive-marble",
    collection: "drop-01",
    category: "pants",
    name: { en: "Drop 01 Wide-Leg Pant — Olive Marble", ar: "بنطلون واسع الإصدار ٠١ — رخام زيتوني" },
    description: {
      en: "The matching wide-leg pant, VAYRO printed down the leg. Cargo pocket, heavy drawcord.",
      ar: "البنطلون الواسع المطابق مع كلمة VAYRO مطبوعة على الساق. جيب كارجو ورباط سميك.",
    },
    materials: { en: "420 gsm cotton fleece, all-over sublimation print.", ar: "فليس قطني ٤٢٠ جم/م² بطباعة كاملة." },
    colour: { name: { en: "Olive Marble", ar: "رخام زيتوني" }, hex: "#7A8B4E" },
    prices: { EGP: 3600, USD: 110 }, // TODO(owner)
    images: {
      front: P("drop-01-wide-leg-pant-olive-marble", "front"),
      back: P("drop-01-wide-leg-pant-olive-marble", "back"),
      details: [],
    },
    stock: apparel({ XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0 }),
    fit: "oversized",
    dropSlug: "drop-01-marble",
    editionSize: 150,
    lookGroup: "drop-01-set",
    sort: 9,
    active: true,
  },

  // ───────────── Drop 02 — Storm (upcoming) ─────────────
  {
    id: "11111111-0000-4000-8000-000000000010",
    slug: "storm-hoodie-indigo",
    collection: "drop-02",
    category: "hoodies",
    name: { en: "Storm Hoodie — Indigo", ar: "هودي العاصفة — نيلي" },
    description: {
      en: "Indigo lightning print with a wolf's eye across the back. Numbered limited edition.",
      ar: "طبعة برق نيلية مع عين ذئب على الظهر. إصدار محدود ومرقّم.",
    },
    materials: { en: "420 gsm cotton fleece, all-over sublimation print.", ar: "فليس قطني ٤٢٠ جم/م² بطباعة كاملة." },
    colour: { name: { en: "Indigo Storm", ar: "عاصفة نيلية" }, hex: "#5B63B7" },
    prices: { EGP: 4200, USD: 130 }, // TODO(owner)
    images: {
      front: P("storm-hoodie-indigo", "front"),
      back: P("storm-hoodie-indigo", "back"),
      details: [P("storm-hoodie-indigo", "detail-1")],
    },
    stock: apparel({ XS: 10, S: 25, M: 40, L: 40, XL: 25, XXL: 10 }),
    fit: "oversized",
    dropSlug: "drop-02-storm",
    editionSize: 150,
    featured: true,
    lookGroup: "storm-set",
    sort: 10,
    active: true,
  },
  {
    id: "11111111-0000-4000-8000-000000000011",
    slug: "storm-wide-leg-pant-indigo",
    collection: "drop-02",
    category: "pants",
    name: { en: "Storm Wide-Leg Pant — Indigo", ar: "بنطلون العاصفة الواسع — نيلي" },
    description: {
      en: "Wide-leg storm-print pant with VAYRO down the leg and a chevron at the hip.",
      ar: "بنطلون واسع بطبعة العاصفة مع كلمة VAYRO على الساق وشعار V عند الورك.",
    },
    materials: { en: "420 gsm cotton fleece, all-over sublimation print.", ar: "فليس قطني ٤٢٠ جم/م² بطباعة كاملة." },
    colour: { name: { en: "Indigo Storm", ar: "عاصفة نيلية" }, hex: "#5B63B7" },
    prices: { EGP: 3600, USD: 110 }, // TODO(owner)
    images: {
      front: P("storm-wide-leg-pant-indigo", "front"),
      back: P("storm-wide-leg-pant-indigo", "back"),
      details: [],
    },
    stock: apparel({ XS: 10, S: 25, M: 40, L: 40, XL: 25, XXL: 10 }),
    fit: "oversized",
    dropSlug: "drop-02-storm",
    editionSize: 150,
    lookGroup: "storm-set",
    sort: 11,
    active: true,
  },

  // ───────────── Accessories ─────────────
  {
    id: "11111111-0000-4000-8000-000000000012",
    slug: "star-cap-black",
    collection: "training",
    category: "caps",
    name: { en: "Star Cap — Black", ar: "كاب النجمة — أسود" },
    description: {
      en: "Six-panel curved-brim cap with the embroidered four-point star and a graphite mesh back.",
      ar: "كاب بستة ألواح وحافة مقوّسة مع نجمة رباعية مطرزة وظهر شبكي رمادي.",
    },
    materials: { en: "Cotton twill front, polyester mesh back. Adjustable strap.", ar: "قطن تويل من الأمام وشبك بوليستر من الخلف. حزام قابل للتعديل." },
    colour: { name: { en: "Black", ar: "أسود" }, hex: "#0A0A0B" },
    prices: { EGP: 900, USD: 30 }, // TODO(owner)
    images: { front: P("star-cap-black", "front"), back: P("star-cap-black", "back"), details: [] },
    stock: { OS: 22 },
    fit: "one-size",
    sort: 12,
    active: true,
  },
  {
    id: "11111111-0000-4000-8000-000000000013",
    slug: "star-beanie-black",
    collection: "training",
    category: "beanies",
    name: { en: "Star Beanie — Black", ar: "بيني النجمة — أسود" },
    description: {
      en: "Ribbed cuffed beanie with the silver four-point star.",
      ar: "طاقية محبوكة مضلّعة بثنية مع النجمة الرباعية الفضية.",
    },
    materials: { en: "100% acrylic rib knit.", ar: "١٠٠٪ أكريليك محبوك." },
    colour: { name: { en: "Black", ar: "أسود" }, hex: "#0A0A0B" },
    prices: { EGP: 700, USD: 25 }, // TODO(owner)
    images: { front: P("star-beanie-black", "front"), details: [] },
    stock: { OS: 3 },
    fit: "one-size",
    sort: 13,
    active: true,
  },
  {
    id: "11111111-0000-4000-8000-000000000014",
    slug: "crossbody-bag-black",
    collection: "training",
    category: "bags",
    name: { en: "Crossbody Bag — Black", ar: "حقيبة كروس — أسود" },
    description: {
      en: "Water-resistant crossbody with a padded strap, quick-release buckles and the four-point star.",
      ar: "حقيبة كروس مقاومة للماء بحزام مبطّن وأبازيم سريعة الفتح والنجمة الرباعية.",
    },
    materials: { en: "Recycled nylon ripstop, YKK zips.", ar: "نايلون ريبستوب معاد تدويره وسحّابات YKK." },
    colour: { name: { en: "Black", ar: "أسود" }, hex: "#0A0A0B" },
    prices: { EGP: 1600, USD: 50 }, // TODO(owner)
    images: { front: P("crossbody-bag-black", "front"), back: P("crossbody-bag-black", "back"), details: [] },
    stock: { OS: 0 },
    fit: "one-size",
    sort: 14,
    active: true,
  },
];
