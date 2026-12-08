/**
 * Long-form copy for the information pages, in English and Arabic.
 *
 * TODO(owner): every section here is placeholder copy written in the brand voice.
 * Read each one, and have a lawyer review Privacy, Terms and Shipping & Returns before launch.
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
}

const L = (en: string, ar: string): Localized => ({ en, ar });

export const pages: Record<"story" | "shipping" | "privacy" | "terms" | "faq", ContentPage> = {
  story: {
    title: L("Stronger Together", "أقوى معاً"),
    intro: L(
      "VAYRO was built in Cairo, for people who train and move together.",
      "وُلدت VAYRO في القاهرة، لمن يتمرّنون ويتحرّكون معاً.",
    ),
    sections: [
      {
        heading: L("Where we started", "من أين بدأنا"),
        body: [
          L(
            "It started on concrete: a 6 a.m. run club along the Nile, a crew lifting in a garage gym in Maadi, friends who pushed each other further than any of them would go alone. We wanted gear that looked the way those mornings felt: dark, sharp, quietly confident.",
            "بدأت على الأسفلت: نادي جري في السادسة صباحاً على كورنيش النيل، ومجموعة تتمرّن في جيم صغير في المعادي، وأصدقاء دفعوا بعضهم أبعد مما كان أي منهم سيصل وحده. أردنا ملابس تشبه تلك الصباحات: داكنة، حادة، وواثقة بهدوء.",
          ),
        ],
        todo: "TODO(owner): Replace with the real founding story.",
      },
      {
        heading: L("What we make", "ماذا نصنع"),
        body: [
          L(
            "Training pieces that are lighter, stronger and bolder. Every silver line on a VAYRO garment follows the body, every panel has a job, and every drop is limited and numbered, so what you wear means something.",
            "قطع تمرين أخف وأقوى وأجرأ. كل خط فضي على قطعة VAYRO يتبع حركة الجسم، ولكل لوح وظيفة، وكل إصدار محدود ومرقّم، لتعني القطعة التي ترتديها شيئاً.",
          ),
        ],
        todo: "TODO(owner): Confirm fabrics, factory and production details.",
      },
      {
        heading: L("More than clothes. A movement.", "أكثر من مجرد ملابس. إنها حركة."),
        body: [
          L(
            "The V is two lines meeting at one point. That's the idea: you're stronger with your people. Wear it to train, wear it to show up, and tag #VAYRO so we can see you move.",
            "حرف V خطّان يلتقيان في نقطة واحدة. هذه هي الفكرة: أنت أقوى مع ناسك. البسها للتمرين، البسها لتحضر، واستخدم ‎#VAYRO لنراك تتحرّك.",
          ),
        ],
      },
    ],
  },

  shipping: {
    title: L("Shipping & Returns", "الشحن والإرجاع"),
    intro: L("Where we ship, how long it takes and how to send something back.", "إلى أين نشحن، وكم يستغرق، وكيف ترجع منتجاً."),
    sections: [
      {
        heading: L("Egypt", "مصر"),
        body: [
          L("Cairo and Giza: EGP 80, 2–3 business days. Other governorates: EGP 120, 3–5 business days. Free shipping on orders over EGP 5,000.", "القاهرة والجيزة: ٨٠ جنيه، من ٢ إلى ٣ أيام عمل. باقي المحافظات: ١٢٠ جنيه، من ٣ إلى ٥ أيام عمل. شحن مجاني للطلبات فوق ٥٬٠٠٠ جنيه."),
          L("Pay by card online or cash on delivery.", "ادفع بالبطاقة أونلاين أو نقداً عند الاستلام."),
        ],
        todo: "TODO(owner): Confirm courier, rates and delivery times.",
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
          L("Return or exchange unworn items with tags within 14 days of delivery. Message us on WhatsApp or email with your order number to start a return.", "يمكنك إرجاع أو استبدال المنتجات غير الملبوسة وبملصقاتها خلال ١٤ يوماً من الاستلام. راسلنا على واتساب أو البريد برقم طلبك لبدء الإرجاع."),
          L("Limited, numbered drop pieces are final sale unless faulty.", "قطع الإصدارات المحدودة المرقّمة غير قابلة للإرجاع إلا إذا كان بها عيب."),
          L("Refunds go back to the original payment method within 5–10 business days of us receiving the item. Cash-on-delivery orders are refunded by bank transfer or wallet.", "يُرد المبلغ لوسيلة الدفع الأصلية خلال ٥ إلى ١٠ أيام عمل من استلامنا للمنتج. طلبات الدفع عند الاستلام تُرد بتحويل بنكي أو محفظة إلكترونية."),
        ],
        todo: "TODO(owner): Legal review of return policy (Egyptian Consumer Protection Law 181/2018).",
      },
    ],
  },

  faq: {
    title: L("FAQ", "الأسئلة الشائعة"),
    intro: L("Quick answers. Still stuck? Message us.", "إجابات سريعة. ما زال لديك سؤال؟ راسلنا."),
    sections: [
      { heading: L("How do drops work?", "كيف تعمل الإصدارات؟"), body: [L("Each drop is a limited run of numbered pieces released at a set time. When it sells out, it's gone and moves to the archive.", "كل إصدار كمية محدودة من القطع المرقّمة تُطرح في موعد محدد. حين تنفد، تنتهي وتنتقل إلى الأرشيف.")] },
      { heading: L("What is early access?", "ما هو الوصول المبكر؟"), body: [L("VAYRO Members (free with an account) can shop each drop 24 hours before public release.", "أعضاء VAYRO (مجاناً مع الحساب) يمكنهم التسوّق من كل إصدار قبل الطرح العام بـ٢٤ ساعة.")] },
      { heading: L("How do your sizes fit?", "كيف تكون المقاسات؟"), body: [L("Training pieces are a regular athletic fit. Hoodies, drop pieces and wide-leg pants are oversized on purpose. See the size guide.", "قطع التمرين بقصّة رياضية عادية. الهوديز وقطع الإصدارات والبناطيل الواسعة واسعة عن قصد. راجع دليل المقاسات.")] },
      { heading: L("Will a sold-out item come back?", "هل يعود المنتج الذي نفد؟"), body: [L("Core Training and Future Motion pieces get restocked; join the restock waitlist on the product page. Numbered drops never come back.", "قطع التمرين وفيوتشر موشن الأساسية يُعاد توفيرها؛ انضم لقائمة إعادة التوفير في صفحة المنتج. الإصدارات المرقّمة لا تعود.")] },
      { heading: L("Can I pay cash on delivery?", "هل يمكنني الدفع عند الاستلام؟"), body: [L("Yes, anywhere in Egypt.", "نعم، في أي مكان في مصر.")] },
      { heading: L("How do I care for my pieces?", "كيف أعتني بقطعي؟"), body: [L("Wash cold, inside out. No tumble dryer. Don't iron over prints or silver piping.", "اغسل بماء بارد مقلوباً. بدون مجفف. لا تكوِ فوق الطباعة أو الخطوط الفضية.")] },
    ],
  },

  privacy: {
    title: L("Privacy Policy", "سياسة الخصوصية"),
    intro: L("What we collect, why, and your choices. Last updated: December 2026.", "ما نجمعه ولماذا وخياراتك. آخر تحديث: ديسمبر ٢٠٢٦."),
    sections: [
      { heading: L("What we collect", "ما نجمعه"), body: [L("Your name, email, phone and address when you order or create an account; your order history and wishlist; your email or WhatsApp number if you join drop alerts. Card details are handled by our payment partners (Paymob, Stripe) and never stored by us.", "اسمك وبريدك وهاتفك وعنوانك عند الطلب أو إنشاء حساب؛ سجل طلباتك وقائمة المفضّلة؛ بريدك أو رقم واتساب إذا انضممت لتنبيهات الإصدارات. بيانات البطاقة يتعامل معها شركاء الدفع (Paymob وStripe) ولا نخزّنها أبداً.")], todo: "TODO(owner): Legal review (Egypt Personal Data Protection Law 151/2020; US state laws if selling there)." },
      { heading: L("How we use it", "كيف نستخدمها"), body: [L("To deliver orders, provide customer support, send drop alerts you asked for, and keep the store secure.", "لتوصيل الطلبات وتقديم الدعم وإرسال تنبيهات الإصدارات التي طلبتها والحفاظ على أمان المتجر.")] },
      { heading: L("Cookies", "ملفات تعريف الارتباط"), body: [L("We use essential cookies for your language, region, cart and login. No advertising cookies.", "نستخدم ملفات ضرورية للغة والمنطقة والسلة وتسجيل الدخول. لا نستخدم ملفات إعلانية.")] },
      { heading: L("Your choices", "خياراتك"), body: [L("Unsubscribe from any message, or ask us to export or delete your data by emailing us.", "يمكنك إلغاء الاشتراك من أي رسالة، أو طلب تصدير أو حذف بياناتك بمراسلتنا.")] },
    ],
  },

  terms: {
    title: L("Terms of Sale", "شروط البيع"),
    intro: L("The rules for buying from VAYRO. Last updated: December 2026.", "قواعد الشراء من VAYRO. آخر تحديث: ديسمبر ٢٠٢٦."),
    sections: [
      { heading: L("Orders & pricing", "الطلبات والأسعار"), body: [L("Prices are shown in your region's currency and include VAT where applicable. An order is confirmed when payment succeeds, or when a cash-on-delivery order is accepted.", "تُعرض الأسعار بعملة منطقتك وتشمل ضريبة القيمة المضافة حيث تنطبق. يُؤكد الطلب عند نجاح الدفع أو عند قبول طلب الدفع عند الاستلام.")], todo: "TODO(owner): Confirm VAT registration and wording." },
      { heading: L("Limited drops", "الإصدارات المحدودة"), body: [L("Drop quantities are limited and numbered. We may limit quantities per customer and cancel orders that look automated.", "كميات الإصدارات محدودة ومرقّمة. قد نحدّد الكمية لكل عميل ونلغي الطلبات التي تبدو آلية.")] },
      { heading: L("Liability", "المسؤولية"), body: [L("Nothing in these terms limits your rights under consumer protection law.", "لا شيء في هذه الشروط يحدّ من حقوقك بموجب قانون حماية المستهلك.")], todo: "TODO(owner): Legal review." },
      { heading: L("Contact", "التواصل"), body: [L("VAYRO, Cairo, Egypt. Company registration: (to be added).", "VAYRO، القاهرة، مصر. السجل التجاري: (يُضاف لاحقاً).")], todo: "TODO(owner): Add company name, address and registration number." },
    ],
  },
};
