-- ============================================================================
-- VAYRO seed data — generated from data/products.ts by `npm run seed:sql`.
-- TODO(owner): prices, stock, edition sizes and drop dates are placeholders.
-- Run after schema.sql (Supabase → SQL Editor). Re-running replaces the catalogue.
-- ============================================================================

begin;
delete from public.product_stock;
delete from public.products;
delete from public.drops;
delete from public.collections;

insert into public.collections (slug, name_en, name_ar, tagline_en, tagline_ar, accent, tint, image, sort) values
  ('training', 'Training Collection', 'مجموعة التمرين', 'Lighter. Stronger. Bolder.', 'أخف. أقوى. أجرأ.', '#C9CBD1', '#17171A', '/editorial/set-training.jpg', 1),
  ('future-motion', 'Future Motion Collection', 'مجموعة فيوتشر موشن', 'Innovative designs. Superior comfort.', 'تصميمات مبتكرة. راحة فائقة.', '#3D5AFE', '#1B2240', '/products/future-motion-half-zip-hoodie-midnight/front.jpg', 2),
  ('drop-01', 'Drop 01 — Marble', 'الإصدار ٠١ — رخام', 'Limited drops. Never restocked.', 'إصدارات محدودة. لا تتكرر.', '#9BC53D', '#2A3020', '/products/drop-01-marble-hoodie-olive/front.jpg', 3),
  ('drop-02', 'Drop 02 — Storm', 'الإصدار ٠٢ — عاصفة', 'More than clothes. A movement.', 'أكثر من مجرد ملابس. إنها حركة.', '#5B63B7', '#1C1E3A', '/products/storm-hoodie-indigo/front.jpg', 4);

insert into public.drops (slug, number, name_en, name_ar, description_en, description_ar, collection_slug, release_at, early_access_hours, edition_size, image) values
  ('drop-01-marble', 1, 'Drop 01 — Marble', 'الإصدار ٠١ — رخام', 'Olive marble print on heavyweight fleece. 150 numbered pieces per style. Sold out in Cairo.', 'طبعة رخامية زيتونية على قماش فليس ثقيل. ١٥٠ قطعة مرقّمة لكل موديل. نفدت بالكامل.', 'drop-01', '2026-10-16T18:00:00+03:00', 24, 150, '/editorial/drop-01-board.jpg'),
  ('drop-02-storm', 2, 'Drop 02 — Storm', 'الإصدار ٠٢ — عاصفة', 'Indigo storm print, cut wide. 150 numbered pieces per style. Members get in 24 hours early.', 'طبعة العاصفة النيلية بقصّة واسعة. ١٥٠ قطعة مرقّمة لكل موديل. الأعضاء يشترون قبل الجميع بـ٢٤ ساعة.', 'drop-02', '2027-01-15T19:00:00+02:00', 24, 150, '/editorial/drop-02-board.jpg');

insert into public.products (id, slug, collection_slug, category, name_en, name_ar, description_en, description_ar, materials_en, materials_ar, colour_name_en, colour_name_ar, colour_hex, prices, images, fit, drop_slug, edition_size, editions_claimed, featured, look_group, sort, active) values
  ('11111111-0000-4000-8000-000000000001', 'training-tee-black-silver', 'training', 'tees', 'Training Tee — Black/Silver', 'تيشيرت تمرين — أسود/فضي', 'Our everyday training tee. Bonded silver piping follows the body''s lines, mesh panels vent heat, and the V chevron sits on the chest.', 'تيشيرت التمرين اليومي. خطوط فضية ملتصقة تتبع حركة الجسم، ولوحات شبكية للتهوية، وشعار V على الصدر.', '88% recycled polyester, 12% elastane. Breathable mesh side panels.', '٨٨٪ بوليستر معاد تدويره، ١٢٪ إيلاستين. لوحات جانبية شبكية للتهوية.', 'Black/Silver', 'أسود/فضي', '#0A0A0B', '{"EGP":1800,"USD":55}'::jsonb, '{"front":"/products/training-tee-black-silver/front.jpg","back":"/products/training-tee-black-silver/back.jpg","details":["/products/training-tee-black-silver/detail-1.jpg","/products/training-tee-black-silver/detail-2.jpg","/products/training-tee-black-silver/detail-3.jpg"]}'::jsonb, 'regular', null, null, 0, true, 'training-set', 1, true),
  ('11111111-0000-4000-8000-000000000002', 'training-shirt-black-silver', 'training', 'training-shirts', 'Raglan Training Shirt — Black/Silver', 'قميص تمرين راجلان — أسود/فضي', 'Raglan sleeves with triple shoulder stripes and sweeping silver side panels. Cut for full range of motion.', 'أكمام راجلان مع ثلاثة خطوط على الكتف ولوحات جانبية فضية. مصمم لحرية حركة كاملة.', 'A-DRY knit: 92% polyester, 8% elastane. 4-way stretch.', 'نسيج A-DRY: ٩٢٪ بوليستر، ٨٪ إيلاستين. مرونة في أربعة اتجاهات.', 'Black/Silver', 'أسود/فضي', '#0A0A0B', '{"EGP":1950,"USD":60}'::jsonb, '{"front":"/products/training-shirt-black-silver/front.jpg","back":"/products/training-shirt-black-silver/back.jpg","details":["/products/training-shirt-black-silver/detail-1.jpg","/products/training-shirt-black-silver/detail-2.jpg"]}'::jsonb, 'regular', null, null, 0, true, 'training-set', 2, true),
  ('11111111-0000-4000-8000-000000000003', 'training-track-jacket-black-silver', 'training', 'jackets', 'Track Jacket — Black/Silver', 'جاكيت تراك — أسود/فضي', 'Full-zip track jacket with a stand collar, silver piping and chevron marks on both sleeves.', 'جاكيت تراك بسحاب كامل وياقة واقفة وخطوط فضية وشعار V على الكمّين.', 'Brushed tricot, 100% recycled polyester.', 'تريكو مصقول، ١٠٠٪ بوليستر معاد تدويره.', 'Black/Silver', 'أسود/فضي', '#0A0A0B', '{"EGP":3200,"USD":95}'::jsonb, '{"front":"/products/training-track-jacket-black-silver/front.jpg","back":"/products/training-track-jacket-black-silver/back.jpg","details":["/products/training-track-jacket-black-silver/detail-1.jpg"]}'::jsonb, 'regular', null, null, 0, true, 'training-set', 3, true),
  ('11111111-0000-4000-8000-000000000004', 'training-track-pant-black-silver', 'training', 'pants', 'Track Pant — Black/Silver', 'بنطلون تراك — أسود/فضي', 'Tapered track pant with silver sweep panels, zip pockets and an elastic drawcord waist.', 'بنطلون تراك بقصّة مستدقّة ولوحات فضية وجيوب بسحاب وخصر مطاطي برباط.', 'Brushed tricot, 100% recycled polyester.', 'تريكو مصقول، ١٠٠٪ بوليستر معاد تدويره.', 'Black/Silver', 'أسود/فضي', '#0A0A0B', '{"EGP":2600,"USD":80}'::jsonb, '{"front":"/products/training-track-pant-black-silver/front.jpg","back":"/products/training-track-pant-black-silver/back.jpg","details":["/products/training-track-pant-black-silver/detail-1.jpg"]}'::jsonb, 'regular', null, null, 0, false, 'training-set', 4, true),
  ('11111111-0000-4000-8000-000000000005', 'future-motion-training-shirt-midnight', 'future-motion', 'training-shirts', 'Future Motion Training Shirt — Midnight', 'قميص تمرين فيوتشر موشن — ميدنايت', 'Midnight navy with electric-blue contour lines that map the muscles underneath. Laser-cut ventilation down the spine.', 'كحلي داكن مع خطوط زرقاء كهربائية ترسم العضلات. فتحات تهوية مقصوصة بالليزر على طول الظهر.', 'Lightweight performance knit with laser-cut mesh.', 'نسيج رياضي خفيف مع شبك مقصوص بالليزر.', 'Midnight/Electric Blue', 'كحلي/أزرق كهربائي', '#1B2240', '{"EGP":2100,"USD":65}'::jsonb, '{"front":"/products/future-motion-training-shirt-midnight/front.jpg","back":"/products/future-motion-training-shirt-midnight/back.jpg","details":["/products/future-motion-training-shirt-midnight/detail-1.jpg","/products/future-motion-training-shirt-midnight/detail-2.jpg","/products/future-motion-training-shirt-midnight/detail-3.jpg"]}'::jsonb, 'regular', null, null, 0, true, 'future-motion-set', 5, true),
  ('11111111-0000-4000-8000-000000000006', 'future-motion-half-zip-hoodie-midnight', 'future-motion', 'hoodies', 'Future Motion Half-Zip Hoodie — Midnight', 'هودي نصف سحاب فيوتشر موشن — ميدنايت', 'Funnel-neck half-zip with angular graphite panels, a kangaroo pocket and VAYRO down the sleeve.', 'هودي بياقة عالية ونصف سحاب، بلوحات رمادية زاوية وجيب أمامي وكلمة VAYRO على الكم.', '380 gsm brushed-back cotton fleece.', 'فليس قطني مصقول من الداخل بوزن ٣٨٠ جم/م².', 'Midnight', 'ميدنايت', '#1B2240', '{"EGP":3600,"USD":110}'::jsonb, '{"front":"/products/future-motion-half-zip-hoodie-midnight/front.jpg","back":"/products/future-motion-half-zip-hoodie-midnight/back.jpg","details":["/products/future-motion-half-zip-hoodie-midnight/side.jpg","/products/future-motion-half-zip-hoodie-midnight/detail-1.jpg","/products/future-motion-half-zip-hoodie-midnight/detail-2.jpg","/products/future-motion-half-zip-hoodie-midnight/detail-3.jpg"]}'::jsonb, 'oversized', null, null, 0, true, 'future-motion-set', 6, true),
  ('11111111-0000-4000-8000-000000000007', 'future-motion-wide-leg-pant-midnight', 'future-motion', 'pants', 'Future Motion Wide-Leg Pant — Midnight', 'بنطلون واسع فيوتشر موشن — ميدنايت', 'Wide-leg fleece pant with silver blade panels, a zip side pocket and a heavy drawcord.', 'بنطلون فليس واسع بلوحات فضية حادة وجيب جانبي بسحاب ورباط سميك.', '380 gsm brushed-back cotton fleece.', 'فليس قطني مصقول من الداخل بوزن ٣٨٠ جم/م².', 'Midnight', 'ميدنايت', '#1B2240', '{"EGP":3000,"USD":90}'::jsonb, '{"front":"/products/future-motion-wide-leg-pant-midnight/front.jpg","back":"/products/future-motion-wide-leg-pant-midnight/back.jpg","details":["/products/future-motion-wide-leg-pant-midnight/side.jpg","/products/future-motion-wide-leg-pant-midnight/detail-1.jpg"]}'::jsonb, 'oversized', null, null, 0, true, 'future-motion-set', 7, true),
  ('11111111-0000-4000-8000-000000000008', 'drop-01-marble-hoodie-olive', 'drop-01', 'hoodies', 'Drop 01 Marble Hoodie — Olive', 'هودي رخام الإصدار ٠١ — زيتوني', 'All-over olive marble print with acid-green veins and an oversized back chevron. Numbered inside the neck.', 'طبعة رخامية زيتونية كاملة بعروق خضراء حمضية وشعار V كبير على الظهر. مرقّم من الداخل عند الرقبة.', '420 gsm cotton fleece, all-over sublimation print.', 'فليس قطني ٤٢٠ جم/م² بطباعة كاملة.', 'Olive Marble', 'رخام زيتوني', '#7A8B4E', '{"EGP":4200,"USD":130}'::jsonb, '{"front":"/products/drop-01-marble-hoodie-olive/front.jpg","back":"/products/drop-01-marble-hoodie-olive/back.jpg","details":["/products/drop-01-marble-hoodie-olive/detail-1.jpg"]}'::jsonb, 'oversized', 'drop-01-marble', 150, 150, false, 'drop-01-set', 8, true),
  ('11111111-0000-4000-8000-000000000009', 'drop-01-wide-leg-pant-olive-marble', 'drop-01', 'pants', 'Drop 01 Wide-Leg Pant — Olive Marble', 'بنطلون واسع الإصدار ٠١ — رخام زيتوني', 'The matching wide-leg pant, VAYRO printed down the leg. Cargo pocket, heavy drawcord.', 'البنطلون الواسع المطابق مع كلمة VAYRO مطبوعة على الساق. جيب كارجو ورباط سميك.', '420 gsm cotton fleece, all-over sublimation print.', 'فليس قطني ٤٢٠ جم/م² بطباعة كاملة.', 'Olive Marble', 'رخام زيتوني', '#7A8B4E', '{"EGP":3600,"USD":110}'::jsonb, '{"front":"/products/drop-01-wide-leg-pant-olive-marble/front.jpg","back":"/products/drop-01-wide-leg-pant-olive-marble/back.jpg","details":[]}'::jsonb, 'oversized', 'drop-01-marble', 150, 150, false, 'drop-01-set', 9, true),
  ('11111111-0000-4000-8000-000000000010', 'storm-hoodie-indigo', 'drop-02', 'hoodies', 'Storm Hoodie — Indigo', 'هودي العاصفة — نيلي', 'Indigo lightning print with a wolf''s eye across the back. Numbered limited edition.', 'طبعة برق نيلية مع عين ذئب على الظهر. إصدار محدود ومرقّم.', '420 gsm cotton fleece, all-over sublimation print.', 'فليس قطني ٤٢٠ جم/م² بطباعة كاملة.', 'Indigo Storm', 'عاصفة نيلية', '#5B63B7', '{"EGP":4200,"USD":130}'::jsonb, '{"front":"/products/storm-hoodie-indigo/front.jpg","back":"/products/storm-hoodie-indigo/back.jpg","details":["/products/storm-hoodie-indigo/detail-1.jpg"]}'::jsonb, 'oversized', 'drop-02-storm', 150, 0, true, 'storm-set', 10, true),
  ('11111111-0000-4000-8000-000000000011', 'storm-wide-leg-pant-indigo', 'drop-02', 'pants', 'Storm Wide-Leg Pant — Indigo', 'بنطلون العاصفة الواسع — نيلي', 'Wide-leg storm-print pant with VAYRO down the leg and a chevron at the hip.', 'بنطلون واسع بطبعة العاصفة مع كلمة VAYRO على الساق وشعار V عند الورك.', '420 gsm cotton fleece, all-over sublimation print.', 'فليس قطني ٤٢٠ جم/م² بطباعة كاملة.', 'Indigo Storm', 'عاصفة نيلية', '#5B63B7', '{"EGP":3600,"USD":110}'::jsonb, '{"front":"/products/storm-wide-leg-pant-indigo/front.jpg","back":"/products/storm-wide-leg-pant-indigo/back.jpg","details":[]}'::jsonb, 'oversized', 'drop-02-storm', 150, 0, false, 'storm-set', 11, true),
  ('11111111-0000-4000-8000-000000000012', 'star-cap-black', 'training', 'caps', 'Star Cap — Black', 'كاب النجمة — أسود', 'Six-panel curved-brim cap with the embroidered four-point star and a graphite mesh back.', 'كاب بستة ألواح وحافة مقوّسة مع نجمة رباعية مطرزة وظهر شبكي رمادي.', 'Cotton twill front, polyester mesh back. Adjustable strap.', 'قطن تويل من الأمام وشبك بوليستر من الخلف. حزام قابل للتعديل.', 'Black', 'أسود', '#0A0A0B', '{"EGP":900,"USD":30}'::jsonb, '{"front":"/products/star-cap-black/front.jpg","back":"/products/star-cap-black/back.jpg","details":[]}'::jsonb, 'one-size', null, null, 0, false, null, 12, true),
  ('11111111-0000-4000-8000-000000000013', 'star-beanie-black', 'training', 'beanies', 'Star Beanie — Black', 'بيني النجمة — أسود', 'Ribbed cuffed beanie with the silver four-point star.', 'طاقية محبوكة مضلّعة بثنية مع النجمة الرباعية الفضية.', '100% acrylic rib knit.', '١٠٠٪ أكريليك محبوك.', 'Black', 'أسود', '#0A0A0B', '{"EGP":700,"USD":25}'::jsonb, '{"front":"/products/star-beanie-black/front.jpg","details":[]}'::jsonb, 'one-size', null, null, 0, false, null, 13, true),
  ('11111111-0000-4000-8000-000000000014', 'crossbody-bag-black', 'training', 'bags', 'Crossbody Bag — Black', 'حقيبة كروس — أسود', 'Water-resistant crossbody with a padded strap, quick-release buckles and the four-point star.', 'حقيبة كروس مقاومة للماء بحزام مبطّن وأبازيم سريعة الفتح والنجمة الرباعية.', 'Recycled nylon ripstop, YKK zips.', 'نايلون ريبستوب معاد تدويره وسحّابات YKK.', 'Black', 'أسود', '#0A0A0B', '{"EGP":1600,"USD":50}'::jsonb, '{"front":"/products/crossbody-bag-black/front.jpg","back":"/products/crossbody-bag-black/back.jpg","details":[]}'::jsonb, 'one-size', null, null, 0, false, null, 14, true);

insert into public.product_stock (product_id, size, quantity) values
  ('11111111-0000-4000-8000-000000000001', 'XS', 6),
  ('11111111-0000-4000-8000-000000000001', 'S', 14),
  ('11111111-0000-4000-8000-000000000001', 'M', 4),
  ('11111111-0000-4000-8000-000000000001', 'L', 18),
  ('11111111-0000-4000-8000-000000000001', 'XL', 9),
  ('11111111-0000-4000-8000-000000000001', 'XXL', 2),
  ('11111111-0000-4000-8000-000000000002', 'XS', 0),
  ('11111111-0000-4000-8000-000000000002', 'S', 8),
  ('11111111-0000-4000-8000-000000000002', 'M', 12),
  ('11111111-0000-4000-8000-000000000002', 'L', 3),
  ('11111111-0000-4000-8000-000000000002', 'XL', 10),
  ('11111111-0000-4000-8000-000000000002', 'XXL', 5),
  ('11111111-0000-4000-8000-000000000003', 'XS', 3),
  ('11111111-0000-4000-8000-000000000003', 'S', 7),
  ('11111111-0000-4000-8000-000000000003', 'M', 9),
  ('11111111-0000-4000-8000-000000000003', 'L', 11),
  ('11111111-0000-4000-8000-000000000003', 'XL', 4),
  ('11111111-0000-4000-8000-000000000003', 'XXL', 1),
  ('11111111-0000-4000-8000-000000000004', 'XS', 2),
  ('11111111-0000-4000-8000-000000000004', 'S', 6),
  ('11111111-0000-4000-8000-000000000004', 'M', 10),
  ('11111111-0000-4000-8000-000000000004', 'L', 8),
  ('11111111-0000-4000-8000-000000000004', 'XL', 5),
  ('11111111-0000-4000-8000-000000000004', 'XXL', 0),
  ('11111111-0000-4000-8000-000000000005', 'XS', 4),
  ('11111111-0000-4000-8000-000000000005', 'S', 9),
  ('11111111-0000-4000-8000-000000000005', 'M', 13),
  ('11111111-0000-4000-8000-000000000005', 'L', 7),
  ('11111111-0000-4000-8000-000000000005', 'XL', 3),
  ('11111111-0000-4000-8000-000000000005', 'XXL', 2),
  ('11111111-0000-4000-8000-000000000006', 'XS', 2),
  ('11111111-0000-4000-8000-000000000006', 'S', 5),
  ('11111111-0000-4000-8000-000000000006', 'M', 4),
  ('11111111-0000-4000-8000-000000000006', 'L', 9),
  ('11111111-0000-4000-8000-000000000006', 'XL', 6),
  ('11111111-0000-4000-8000-000000000006', 'XXL', 3),
  ('11111111-0000-4000-8000-000000000007', 'XS', 1),
  ('11111111-0000-4000-8000-000000000007', 'S', 4),
  ('11111111-0000-4000-8000-000000000007', 'M', 7),
  ('11111111-0000-4000-8000-000000000007', 'L', 6),
  ('11111111-0000-4000-8000-000000000007', 'XL', 2),
  ('11111111-0000-4000-8000-000000000007', 'XXL', 0),
  ('11111111-0000-4000-8000-000000000008', 'XS', 0),
  ('11111111-0000-4000-8000-000000000008', 'S', 0),
  ('11111111-0000-4000-8000-000000000008', 'M', 0),
  ('11111111-0000-4000-8000-000000000008', 'L', 0),
  ('11111111-0000-4000-8000-000000000008', 'XL', 0),
  ('11111111-0000-4000-8000-000000000008', 'XXL', 0),
  ('11111111-0000-4000-8000-000000000009', 'XS', 0),
  ('11111111-0000-4000-8000-000000000009', 'S', 0),
  ('11111111-0000-4000-8000-000000000009', 'M', 0),
  ('11111111-0000-4000-8000-000000000009', 'L', 0),
  ('11111111-0000-4000-8000-000000000009', 'XL', 0),
  ('11111111-0000-4000-8000-000000000009', 'XXL', 0),
  ('11111111-0000-4000-8000-000000000010', 'XS', 10),
  ('11111111-0000-4000-8000-000000000010', 'S', 25),
  ('11111111-0000-4000-8000-000000000010', 'M', 40),
  ('11111111-0000-4000-8000-000000000010', 'L', 40),
  ('11111111-0000-4000-8000-000000000010', 'XL', 25),
  ('11111111-0000-4000-8000-000000000010', 'XXL', 10),
  ('11111111-0000-4000-8000-000000000011', 'XS', 10),
  ('11111111-0000-4000-8000-000000000011', 'S', 25),
  ('11111111-0000-4000-8000-000000000011', 'M', 40),
  ('11111111-0000-4000-8000-000000000011', 'L', 40),
  ('11111111-0000-4000-8000-000000000011', 'XL', 25),
  ('11111111-0000-4000-8000-000000000011', 'XXL', 10),
  ('11111111-0000-4000-8000-000000000012', 'OS', 22),
  ('11111111-0000-4000-8000-000000000013', 'OS', 3),
  ('11111111-0000-4000-8000-000000000014', 'OS', 0);

commit;
