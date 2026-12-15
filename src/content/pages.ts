/**
 * Long-form copy for the information pages, in English and Arabic.
 *
 * TODO(owner): the story, shipping rates and legal pages are written in the brand
 * voice but are not verified facts. Read each one, replace anything that isn't
 * true for your business, and have a lawyer review Privacy, Terms and Returns
 * before you take real orders. Sections marked `template: true` show a visible
 * notice on the site until you remove the flag.
 */
import type { Localized } from "@/lib/types";

export interface PageSection {
  heading: Localized;
  body: Localized[];
  /** Shown as a small marker in development builds so nothing slips through unchecked. */
  todo?: string;
}

export interface ContentPage {
  title: Localized;
  intro: Localized;
  sections: PageSection[];
  /** True while the page is sample text: shows a notice to visitors and keeps it out of search results. */
  template?: boolean;
}

const L = (en: string, ar: string): Localized => ({ en, ar });

export const pages: Record<"story" | "shipping" | "privacy" | "terms" | "faq", ContentPage> = {
  story: {
    title: L("Stronger Together", "أقوى معاً"),
    intro: L(
      "VAYRO is a Cairo training-wear label. Small runs, numbered pieces, made for people who train together.",
      "VAYRO علامة ملابس تمرين من القاهرة. كميات صغيرة وقطع مرقّمة، لمن يتمرّنون معاً.",
    ),
    sections: [
      {
        heading: L("Where we started", "من أين بدأنا"),
        body: [
          L(
            "It started on concrete: a 6 a.m. run club along the Nile, a crew lifting in a garage gym in Maadi, friends who pushed each other further than any of them would go alone.",
            "بدأت على الأسفلت: نادي جري في السادسة صباحاً على كورنيش النيل، ومجموعة تتمرّن في جيم صغير في المعادي، وأصدقاء دفعوا بعضهم أبعد مما كان أي منهم سيصل وحده.",
          ),
          L(
            "We kept buying the same two things: cheap gear that lost its shape after a month, or imported gear that cost more than the month's membership. So we made the third option.",
            "كنا نشتري الشيء نفسه دائماً: إمّا ملابس رخيصة تفقد شكلها بعد شهر، أو مستوردة تكلّف أكثر من اشتراك الشهر. فصنعنا الخيار الثالث.",
          ),
        ],
        todo: "TODO(owner): Replace with the real founding story — when you started, who with, and why.",
      },
      {
        heading: L("What we make", "ماذا نصنع"),
        body: [
          L(
            "Training pieces cut for movement: breathable knits with laser-cut ventilation, four-way stretch that returns to shape, and bonded silver piping instead of seams that rub.",
            "قطع تمرين مقصوصة للحركة: خامات تتنفّس بفتحات تهوية مقصوصة بالليزر، ومطاطية في أربع اتجاهات تعود لشكلها، وخطوط فضية ملصقة بدل الغرز التي تحتكّ.",
          ),
          L(
            "Every drop is a limited run. Each piece carries its number — 012 of 150 — and when the run is gone it moves to the archive. We don't reprint.",
            "كل إصدار كمية محدودة. كل قطعة تحمل رقمها — ٠١٢ من ١٥٠ — وحين تنفد الكمية تنتقل إلى الأرشيف. لا نعيد الطباعة.",
          ),
        ],
        todo: "TODO(owner): Confirm fabrics, factory and production details before launch.",
      },
      {
        heading: L("Made in Cairo, on purpose", "صُنع في القاهرة، عن قصد"),
        body: [
          L(
            "Designing and making here means we can run small batches, fix a pattern between drops, and keep the price about the garment rather than about shipping it across the world.",
            "التصميم والتصنيع هنا يعني أننا ننتج كميات صغيرة، ونصحّح القصّة بين إصدار وآخر، ويبقى السعر مقابل القطعة نفسها لا مقابل شحنها حول العالم.",
          ),
        ],
        todo: "TODO(owner): Name your manufacturer or district if you want to make this concrete.",
      },
      {
        heading: L("More than clothes. A movement.", "أكثر من مجرد ملابس. إنها حركة."),
        body: [
          L(
            "The V is two lines meeting at one point: you're stronger with your people. Wear it to train, wear it to show up, and tag #VAYRO so we can see you move.",
            "حرف V خطّان يلتقيان في نقطة واحدة: أنت أقوى مع ناسك. البسها للتمرين، البسها لتحضر، واستخدم ‎#VAYRO لنراك تتحرّك.",
          ),
        ],
      },
    ],
  },

  shipping: {
    title: L("Shipping & Returns", "الشحن والإرجاع"),
    intro: L("Where we ship, how long it takes, and how to send something back.", "إلى أين نشحن، وكم يستغرق، وكيف ترجع منتجاً."),
    template: true,
    sections: [
      {
        heading: L("Egypt", "مصر"),
        body: [
          L("Cairo, Giza and Qalyubia: EGP 80, 1–3 business days. Most other governorates: EGP 120, 2–4 business days. Upper Egypt, Sinai, the Red Sea, Matrouh and New Valley: 4–6 business days. Free shipping over EGP 5,000.", "القاهرة والجيزة والقليوبية: ٨٠ جنيهاً، من ١ إلى ٣ أيام عمل. معظم المحافظات الأخرى: ١٢٠ جنيهاً، من ٢ إلى ٤ أيام عمل. الصعيد وسيناء والبحر الأحمر ومطروح والوادي الجديد: من ٤ إلى ٦ أيام عمل. الشحن مجاني فوق ٥٬٠٠٠ جنيه."),
          L("Orders placed before 2 p.m. Cairo time leave the same day. Friday is not a working day. Pay by card online or cash to the courier.", "الطلبات قبل الثانية ظهراً بتوقيت القاهرة تُشحن في اليوم نفسه. الجمعة ليست يوم عمل. ادفع بالبطاقة أونلاين أو نقداً للمندوب."),
        ],
        todo: "TODO(owner): Confirm courier, rates and delivery times, then update src/lib/regions.ts to match.",
      },
      {
        heading: L("United States", "الولايات المتحدة"),
        body: [
          L("Standard international shipping: USD 15, 7–12 business days. Free over USD 200. Import duties may apply and are the customer's responsibility.", "شحن دولي عادي: ١٥ دولاراً، من ٧ إلى ١٢ يوم عمل. مجاني فوق ٢٠٠ دولار. قد تُطبَّق رسوم جمركية يتحمّلها العميل."),
        ],
        todo: "TODO(owner): Confirm international carrier, rates and duties policy.",
      },
      {
        heading: L("Returns & exchanges", "الإرجاع والاستبدال"),
        body: [
          L("Return or exchange unworn items with tags within 14 days of delivery. Message us on WhatsApp or email with your order number and we arrange the pickup.", "يمكنك إرجاع أو استبدال المنتجات غير الملبوسة وبملصقاتها خلال ١٤ يوماً من الاستلام. راسلنا على واتساب أو البريد برقم طلبك ونرتّب الاستلام."),
          L("Wrong size? Exchanges are free once per order inside Egypt. Use the Fit Finder on the product page first — it usually gets it right.", "المقاس غير مناسب؟ الاستبدال مجاني مرة واحدة لكل طلب داخل مصر. جرّب «ابحث عن مقاسي» في صفحة المنتج أولاً، فهو دقيق في الغالب."),
          L("Limited, numbered drop pieces are final sale unless faulty.", "قطع الإصدارات المحدودة المرقّمة غير قابلة للإرجاع إلا إذا كان بها عيب."),
          L("Refunds go back to the original payment method within 5–10 business days of us receiving the item. Cash-on-delivery orders are refunded by bank transfer or wallet.", "يُرد المبلغ لوسيلة الدفع الأصلية خلال ٥ إلى ١٠ أيام عمل من استلامنا للمنتج. طلبات الدفع عند الاستلام تُرد بتحويل بنكي أو محفظة إلكترونية."),
        ],
        todo: "TODO(owner): Legal review of return policy (Egyptian Consumer Protection Law 181/2018).",
      },
    ],
  },

  faq: {
    title: L("FAQ", "الأسئلة الشائعة"),
    intro: L("Quick answers. Still stuck? Message us on WhatsApp.", "إجابات سريعة. ما زال لديك سؤال؟ راسلنا على واتساب."),
    sections: [
      { heading: L("How do drops work?", "كيف تعمل الإصدارات؟"), body: [L("Each drop is a limited run of numbered pieces released at a set time. Members shop 24 hours early. When it sells out, it's gone and moves to the archive — we don't reprint a numbered run.", "كل إصدار كمية محدودة من القطع المرقّمة تُطرح في موعد محدد. الأعضاء يتسوّقون قبل الجميع بـ٢٤ ساعة. حين تنفد تنتقل إلى الأرشيف — ولا نعيد إنتاج كمية مرقّمة.")] },
      { heading: L("Which size should I take?", "أي مقاس أختار؟"), body: [L("Use Find my size on any product page: enter your height and weight and how you like things to fit, and it matches you to the measurements of that exact piece. Training pieces are a regular athletic fit; hoodies, drop pieces and wide-leg pants are oversized on purpose.", "استخدم «ابحث عن مقاسي» في صفحة أي منتج: أدخل طولك ووزنك وكيف تحب أن تأتي القطعة، فيطابقك مع مقاسات هذه القطعة تحديداً. قطع التمرين بقصّة رياضية عادية، والهوديز وقطع الإصدارات والبناطيل الواسعة واسعة عن قصد.")] },
      { heading: L("When will my order arrive?", "متى يصل طلبي؟"), body: [L("Cairo, Giza and Qalyubia: 1–3 business days. Most governorates: 2–4. Order before 2 p.m. and it leaves the same day. Every product page shows the exact dates for your governorate.", "القاهرة والجيزة والقليوبية: ١–٣ أيام عمل. معظم المحافظات: ٢–٤. اطلب قبل الثانية ظهراً ويُشحن في اليوم نفسه. تعرض صفحة كل منتج التواريخ بالضبط لمحافظتك.")] },
      { heading: L("Can I pay cash on delivery?", "هل يمكنني الدفع عند الاستلام؟"), body: [L("Yes, anywhere in Egypt. You can also pay by card online; card payments are handled by Paymob and Stripe and we never see your card details.", "نعم، في أي مكان في مصر. ويمكنك أيضاً الدفع بالبطاقة أونلاين؛ المدفوعات تتم عبر Paymob وStripe ولا نرى بيانات بطاقتك أبداً.")] },
      { heading: L("What if it doesn't fit?", "وماذا لو لم يناسبني المقاس؟"), body: [L("Return or exchange unworn pieces with tags within 14 days. Exchanges are free once per order inside Egypt. Numbered drop pieces are final sale unless faulty.", "أرجع أو استبدل القطع غير الملبوسة وبملصقاتها خلال ١٤ يوماً. الاستبدال مجاني مرة واحدة لكل طلب داخل مصر. قطع الإصدارات المرقّمة غير قابلة للإرجاع إلا إذا كان بها عيب.")] },
      { heading: L("What is early access?", "ما هو الوصول المبكر؟"), body: [L("VAYRO Members — free with an account — can shop each drop 24 hours before public release. Turn it on in your account.", "أعضاء VAYRO — مجاناً مع الحساب — يمكنهم التسوّق من كل إصدار قبل الطرح العام بـ٢٤ ساعة. فعّلها من حسابك.")] },
      { heading: L("Will a sold-out item come back?", "هل يعود المنتج الذي نفد؟"), body: [L("Core Training and Future Motion pieces get restocked; join the restock list on the product page and we'll message you. Numbered drops never come back.", "قطع التمرين وفيوتشر موشن الأساسية يُعاد توفيرها؛ انضم لقائمة إعادة التوفير في صفحة المنتج ونراسلك. الإصدارات المرقّمة لا تعود.")] },
      { heading: L("How do I care for my pieces?", "كيف أعتني بقطعي؟"), body: [L("Wash cold, inside out, with similar colours. No tumble dryer, no fabric softener on performance knits. Don't iron over prints or silver piping.", "اغسل بماء بارد مقلوباً مع ألوان متشابهة. بدون مجفف، وبدون منعّم أقمشة على الخامات الرياضية. لا تكوِ فوق الطباعة أو الخطوط الفضية.")] },
    ],
  },

  privacy: {
    title: L("Privacy Policy", "سياسة الخصوصية"),
    intro: L("What we collect, why, and your choices. Last updated: December 2026.", "ما نجمعه ولماذا وخياراتك. آخر تحديث: ديسمبر ٢٠٢٦."),
    template: true,
    sections: [
      { heading: L("What we collect", "ما نجمعه"), body: [L("Your name, email, phone and address when you order or create an account; your order history, wishlist and saved size; your email or WhatsApp number if you join drop alerts. Card details are handled by our payment partners (Paymob, Stripe) and never stored by us.", "اسمك وبريدك وهاتفك وعنوانك عند الطلب أو إنشاء حساب؛ سجل طلباتك وقائمة المفضّلة ومقاسك المحفوظ؛ بريدك أو رقم واتساب إذا انضممت لتنبيهات الإصدارات. بيانات البطاقة يتعامل معها شركاء الدفع (Paymob وStripe) ولا نخزّنها أبداً.")], todo: "TODO(owner): Legal review (Egypt Personal Data Protection Law 151/2020; US state laws if selling there)." },
      { heading: L("How we use it", "كيف نستخدمها"), body: [L("To deliver orders, answer your messages, send the drop alerts you asked for, publish reviews you choose to write, and keep the store secure.", "لتوصيل الطلبات والرد على رسائلك وإرسال تنبيهات الإصدارات التي طلبتها ونشر التقييمات التي تختار كتابتها والحفاظ على أمان المتجر.")] },
      { heading: L("Reviews", "التقييمات"), body: [L("If you write a review we publish your first name and last initial (for example “Hamza E.”), never your full name or email. You can ask us to remove it at any time.", "إذا كتبت تقييماً ننشر اسمك الأول والحرف الأول من اسم العائلة (مثل «حمزة م.»)، ولا ننشر اسمك الكامل أو بريدك أبداً. ويمكنك طلب حذفه في أي وقت.")] },
      { heading: L("Unfinished checkouts", "الطلبات غير المكتملة"), body: [L("If you type your email at checkout and leave without ordering, we keep the pieces in your bag for up to 30 days and may send you one reminder. Every reminder has an unsubscribe link.", "إذا كتبت بريدك عند الدفع وغادرت دون إتمام الطلب، نحتفظ بالقطع في حقيبتك لمدة أقصاها ٣٠ يوماً وقد نرسل لك تذكيراً واحداً. كل تذكير فيه رابط لإلغاء الاشتراك.")] },
      { heading: L("Shop statistics", "إحصاءات المتجر"), body: [L("We count page views, product views, add-to-carts and orders to see what works. This uses a random id that lasts only for your visit; no cookies, no IP address, and nothing that identifies you. Turning on “Do Not Track” or Global Privacy Control in your browser switches it off.", "نحسب مشاهدات الصفحات والمنتجات والإضافة للسلة والطلبات لنعرف ما ينجح. نستخدم لذلك رقماً عشوائياً يدوم لزيارتك فقط؛ بلا ملفات تعريف ارتباط ولا عنوان IP ولا أي شيء يحدد هويتك. تفعيل «عدم التتبع» أو Global Privacy Control في متصفحك يوقفه.")] },
      { heading: L("Cookies", "ملفات تعريف الارتباط"), body: [L("We use essential cookies only: your language, region, cart and login. No advertising cookies and no third-party tracking.", "نستخدم ملفات ضرورية فقط: اللغة والمنطقة والسلة وتسجيل الدخول. لا ملفات إعلانية ولا تتبّع من طرف ثالث.")] },
      { heading: L("Who else sees your data", "من يرى بياناتك"), body: [L("Supabase (database and accounts), Cloudflare (hosting), Paymob and Stripe (payments), our courier (delivery address), and our email provider for order emails. Nobody else.", "Supabase (قاعدة البيانات والحسابات)، وCloudflare (الاستضافة)، وPaymob وStripe (المدفوعات)، وشركة الشحن (عنوان التوصيل)، ومزوّد البريد لرسائل الطلبات. ولا أحد غيرهم.")], todo: "TODO(owner): Keep this list accurate as you add or remove services." },
      { heading: L("Your choices", "خياراتك"), body: [L("Unsubscribe from any message, or ask us to export or delete your data by emailing us. We answer within 30 days.", "يمكنك إلغاء الاشتراك من أي رسالة، أو طلب تصدير أو حذف بياناتك بمراسلتنا. نرد خلال ٣٠ يوماً.")] },
    ],
  },

  terms: {
    title: L("Terms of Sale", "شروط البيع"),
    intro: L("The rules for buying from VAYRO. Last updated: December 2026.", "قواعد الشراء من VAYRO. آخر تحديث: ديسمبر ٢٠٢٦."),
    template: true,
    sections: [
      { heading: L("Orders & pricing", "الطلبات والأسعار"), body: [L("Prices are shown in your region's currency and include VAT where applicable. An order is confirmed when payment succeeds, or when a cash-on-delivery order is accepted. If a piece sells out between your order and our confirmation, we refund you in full.", "تُعرض الأسعار بعملة منطقتك وتشمل ضريبة القيمة المضافة حيث تنطبق. يُؤكد الطلب عند نجاح الدفع أو عند قبول طلب الدفع عند الاستلام. وإذا نفدت القطعة بين طلبك وتأكيدنا، نرد لك المبلغ كاملاً.")], todo: "TODO(owner): Confirm VAT registration and wording." },
      { heading: L("Limited drops", "الإصدارات المحدودة"), body: [L("Drop quantities are limited and numbered. We may limit quantities per customer and cancel orders that look automated or resold.", "كميات الإصدارات محدودة ومرقّمة. قد نحدّد الكمية لكل عميل ونلغي الطلبات التي تبدو آلية أو لإعادة البيع.")] },
      { heading: L("Reviews you write", "التقييمات التي تكتبها"), body: [L("Only customers with an account can post a review, one per product. We check reviews before they appear and may decline anything abusive, off-topic or untrue. You keep ownership of what you write; you give us permission to show it on the product page.", "يمكن لأصحاب الحسابات فقط كتابة تقييم، واحد لكل منتج. نراجع التقييمات قبل ظهورها وقد نرفض ما هو مسيء أو خارج الموضوع أو غير صحيح. تظل ملكية ما تكتبه لك، وتمنحنا الإذن بعرضه في صفحة المنتج.")] },
      { heading: L("Liability", "المسؤولية"), body: [L("Nothing in these terms limits your rights under consumer protection law.", "لا شيء في هذه الشروط يحدّ من حقوقك بموجب قانون حماية المستهلك.")], todo: "TODO(owner): Legal review." },
      { heading: L("Contact", "التواصل"), body: [L("VAYRO, Cairo, Egypt. Company registration: (to be added).", "VAYRO، القاهرة، مصر. السجل التجاري: (يُضاف لاحقاً).")], todo: "TODO(owner): Add company name, address and registration number." },
    ],
  },
};
