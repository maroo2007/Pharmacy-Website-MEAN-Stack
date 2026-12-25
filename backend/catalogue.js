import { createHash } from 'node:crypto';

// Sample products for a new shop: slug, name, category, description, price, stock.
// The slug is also the picture: frontend/public/img/products/<slug>.webp
const rows = [
  ['paracetamol', 'Paracetamol 500 mg', 'Pain Relief', 'Tablets for pain and fever. Pack of 20.', 2.5, 120],
  ['ibuprofen', 'Ibuprofen 400 mg', 'Pain Relief', 'Anti-inflammatory tablets for pain and swelling. Pack of 20.', 3.75, 80],
  ['vitamin-c', 'Vitamin C 1000 mg', 'Vitamins', 'Effervescent tablets with an orange taste. Tube of 20.', 5.9, 60],
  ['vitamin-d3', 'Vitamin D3 1000 IU', 'Vitamins', 'Daily softgel capsules. Bottle of 60.', 8.25, 45],
  ['cetirizine', 'Cetirizine 10 mg', 'Allergy', 'Tablets for hay fever and allergies. Pack of 10.', 4.2, 70],
  ['nasal-spray', 'Saline Nasal Spray', 'Cold and Flu', 'Salt-water spray for a blocked nose. 30 ml.', 4.8, 35],
  ['lozenges', 'Honey Throat Lozenges', 'Cold and Flu', 'Lozenges for a sore throat. Pack of 16.', 3.1, 90],
  ['bandages', 'Adhesive Bandages', 'First Aid', 'Assorted sizes for small cuts. Box of 40.', 2.95, 100],
  ['thermometer', 'Digital Thermometer', 'Devices', 'Digital thermometer with a low-battery warning.', 7.5, 4],
  ['cleanser', 'Gentle Face Cleanser', 'Skin Care', 'Fragrance-free cleanser for dry skin. 200 ml.', 9.4, 0],

  [
    'soluble-paracetamol',
    'Soluble Paracetamol 500 mg',
    'Pain Relief',
    'Dissolves in water, for anyone who finds tablets hard to swallow. Tube of 20.',
    4.1,
    55,
  ],
  [
    'paracetamol-syrup',
    'Children’s Paracetamol Syrup',
    'Pain Relief',
    'Strawberry syrup for pain and fever, with a measuring spoon. 100 ml.',
    4.6,
    64,
  ],
  ['ibuprofen-gel', 'Ibuprofen Gel 5%', 'Pain Relief', 'Rub-on gel for sore muscles and joints. 50 g.', 5.5, 48],
  ['diclofenac-gel', 'Diclofenac Gel 1%', 'Pain Relief', 'Anti-inflammatory gel for back, neck and joint pain. 100 g.', 7.8, 36],
  ['heat-patches', 'Heat Patches', 'Pain Relief', 'Warming patches that stick on over a sore back or shoulder. Pack of 4.', 6.4, 42],

  ['omega-3', 'Omega-3 Fish Oil 1000 mg', 'Vitamins', 'Softgel capsules with EPA and DHA. Bottle of 60.', 11.5, 52],
  ['magnesium', 'Magnesium 375 mg', 'Vitamins', 'Effervescent tablets with a lemon taste. Tube of 20.', 6.2, 58],
  ['zinc', 'Zinc 25 mg', 'Vitamins', 'Small daily tablets. Bottle of 90.', 6.75, 73],
  ['b-complex', 'Vitamin B Complex', 'Vitamins', 'All eight B vitamins in one capsule. Bottle of 60.', 9.2, 40],
  ['iron', 'Iron 14 mg', 'Vitamins', 'Daily iron tablets with vitamin C. Pack of 30.', 5.4, 66],
  ['calcium-d3', 'Calcium and Vitamin D3', 'Vitamins', '600 mg of calcium with vitamin D3. Bottle of 60 tablets.', 8.9, 47],

  ['loratadine', 'Loratadine 10 mg', 'Allergy', 'One-a-day tablets for hay fever and allergies. Pack of 30.', 5.3, 61],
  ['fexofenadine', 'Fexofenadine 120 mg', 'Allergy', 'Hay fever tablets for sneezing and itchy eyes. Pack of 30.', 8.6, 38],
  ['cetirizine-syrup', 'Cetirizine Syrup', 'Allergy', 'Sugar-free allergy syrup for children from 6 years. 100 ml.', 5.75, 29],

  ['cold-sachets', 'Cold and Flu Relief Sachets', 'Cold and Flu', 'Hot lemon drink with paracetamol. Box of 10 sachets.', 5.2, 85],
  ['dry-cough-syrup', 'Dry Cough Syrup', 'Cold and Flu', 'Honey syrup that soothes a dry, tickly cough. 200 ml.', 5.95, 44],
  ['chesty-cough-syrup', 'Chesty Cough Syrup', 'Cold and Flu', 'Herbal syrup for a cough with phlegm. 200 ml.', 6.1, 39],
  ['vapour-rub', 'Vapour Rub', 'Cold and Flu', 'Menthol and eucalyptus ointment for the chest and back. 50 g.', 4.35, 57],
  ['throat-spray', 'Throat Spray', 'Cold and Flu', 'Fine spray for a sore throat. 30 ml.', 6.8, 5],

  ['antiseptic-cream', 'Antiseptic Cream', 'First Aid', 'For small cuts, grazes and insect bites. 30 g.', 3.6, 76],
  ['wound-spray', 'Wound Cleaning Spray', 'First Aid', 'Sterile saline that rinses dirt from cuts and grazes. 100 ml.', 5.1, 50],
  ['gauze-pads', 'Sterile Gauze Pads', 'First Aid', 'Individually wrapped, 7.5 × 7.5 cm. Box of 25.', 4.25, 68],
  ['elastic-bandage', 'Elastic Bandage', 'First Aid', 'Stretch support for wrists and ankles, with two clips. 7.5 cm × 4.5 m.', 3.85, 54],
  ['burn-gel', 'Cooling Burn Gel', 'First Aid', 'Water-based gel for minor burns and scalds. 50 g.', 5.65, 33],
  ['first-aid-kit', 'First Aid Kit', 'First Aid', '42 pieces in a case with a handle, for the car or the kitchen.', 18.5, 22],

  ['pulse-oximeter', 'Pulse Oximeter', 'Devices', 'Clips on a finger and shows blood oxygen and pulse.', 19.9, 18],
  ['glucose-meter', 'Blood Glucose Meter', 'Devices', 'Meter with 25 test strips and a carry case.', 24.5, 15],
  ['pill-organiser', 'Weekly Pill Organiser', 'Devices', 'Seven boxes, one for each day of the week.', 4.9, 60],

  ['moisturiser', 'Daily Moisturiser', 'Skin Care', 'Light, fragrance-free lotion for face and body. 250 ml.', 8.7, 46],
  ['sunscreen', 'Sunscreen SPF 50', 'Skin Care', 'Water-resistant cream with UVA and UVB protection. 75 ml.', 12.4, 53],
  ['hand-cream', 'Hand Cream', 'Skin Care', 'Rich cream for dry hands that sinks in quickly. 75 ml.', 4.45, 71],
  ['lip-balm', 'Lip Balm', 'Skin Care', 'Shea butter and vitamin E for dry lips. 4.8 g.', 2.75, 95],
  ['micellar-water', 'Micellar Water', 'Skin Care', 'Takes off make-up without rinsing. 400 ml.', 7.95, 49],
  ['aloe-gel', 'Aloe Vera Gel', 'Skin Care', 'Cooling gel for skin after a day in the sun. 150 ml.', 5.85, 0],

  ['antacid', 'Antacid Chewable Tablets', 'Digestive Health', 'Mint tablets for heartburn and indigestion. Bottle of 60.', 4.95, 62],
  [
    'rehydration-salts',
    'Oral Rehydration Salts',
    'Digestive Health',
    'Replaces water and salts after diarrhoea. Box of 6 sachets.',
    3.9,
    88,
  ],
  ['probiotic', 'Probiotic Capsules', 'Digestive Health', '10 billion live cultures in each capsule. Bottle of 30.', 13.6, 34],
  ['loperamide', 'Loperamide 2 mg', 'Digestive Health', 'Capsules for short-term diarrhoea in adults. Pack of 12.', 3.45, 59],
  ['simeticone', 'Simeticone 125 mg', 'Digestive Health', 'Capsules for bloating and trapped wind. Pack of 24.', 5.25, 41],

  ['toothpaste', 'Fluoride Toothpaste', 'Oral Care', 'Everyday fresh mint toothpaste. 75 ml.', 2.9, 110],
  ['sensitive-toothpaste', 'Sensitive Toothpaste', 'Oral Care', 'For teeth that hurt with hot or cold drinks. 75 ml.', 4.7, 67],
  ['mouthwash', 'Mint Mouthwash', 'Oral Care', 'Alcohol-free mouthwash with fluoride. 500 ml.', 5.35, 56],
  ['toothbrush', 'Soft Toothbrushes', 'Oral Care', 'Soft bristles and a small head. Pack of 2.', 3.3, 92],

  ['nappy-cream', 'Nappy Cream', 'Baby Care', 'Zinc cream that protects against nappy rash. 100 g.', 5.6, 45],
  ['baby-lotion', 'Baby Lotion', 'Baby Care', 'Gentle daily lotion for soft skin. 300 ml.', 6.3, 51],
  ['baby-wipes', 'Baby Wipes', 'Baby Care', 'Thick, unscented wipes. Pack of 72.', 2.6, 130],
  ['baby-saline', 'Baby Saline Drops', 'Baby Care', 'Salt-water drops for a small blocked nose. 15 ml.', 4.15, 37],

  ['eye-drops', 'Lubricating Eye Drops', 'Eye Care', 'Relief for dry, tired eyes. 10 ml.', 6.9, 43],
  ['allergy-eye-drops', 'Allergy Eye Drops', 'Eye Care', 'For itchy, watery eyes in hay fever season. 10 ml.', 7.4, 3],
  ['lens-solution', 'Contact Lens Solution', 'Eye Care', 'Cleans, rinses and stores soft lenses. 360 ml.', 9.8, 31],

  ['shampoo', 'Anti-dandruff Shampoo', 'Hair and Body', 'For a dry, itchy scalp. 400 ml.', 7.6, 48],
  ['hand-sanitiser', 'Hand Sanitiser', 'Hair and Body', 'Gel with 70% alcohol. 250 ml.', 3.95, 104],
  ['body-wash', 'Olive Oil Body Wash', 'Hair and Body', 'Mild shower gel for every day. 500 ml.', 6.45, 63],

  // The last four are the newest, so they open the "New arrivals" row on the home page.
  ['multivitamin', 'Daily Multivitamin', 'Vitamins', 'Vitamins and minerals in one small tablet. Bottle of 90.', 10.75, 65],
  ['baby-wash', 'Baby Wash', 'Baby Care', 'Tear-free wash for hair and body. 300 ml.', 6.95, 47],
  ['hyaluronic-serum', 'Hyaluronic Serum 2%', 'Skin Care', 'Light serum that keeps moisture in the skin. 30 ml.', 14.2, 26],
  ['blood-pressure-monitor', 'Blood Pressure Monitor', 'Devices', 'Upper-arm monitor with a large, clear screen.', 34.9, 14],
];

/** The same id on every database, so a link to a product keeps working after a fresh start. */
function idOf(slug) {
  const h = createHash('sha256').update(`mend:${slug}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export const catalogue = rows.map(([slug, name, category, description, price, stock]) => ({
  id: idOf(slug),
  name,
  category,
  description,
  price,
  stock,
  image: `/img/products/${slug}.webp`,
}));

/** Adds the products the shop doesn't have yet. Existing ones, renamed or archived included, stay as they are. */
export async function addCatalogue(db) {
  const have = await db.query('select id, name from products');
  const missing = catalogue.filter((p) => !have.some((h) => h.name === p.name || h.id === p.id));
  for (const [i, p] of missing.entries()) {
    await db.query(
      `insert into products (id, name, category, description, price, count_in_stock, image_path, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, now() - $8 * interval '1 second') on conflict do nothing`,
      [p.id, p.name, p.category, p.description, p.price, p.stock, p.image, missing.length - i],
    );
  }
  return missing.length;
}
