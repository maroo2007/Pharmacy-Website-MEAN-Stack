const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const ICONS: Record<string, string> = {
  'pain-relief': 'pill',
  vitamins: 'sparkles',
  allergy: 'flower-2',
  'cold-and-flu': 'snowflake',
  'first-aid': 'bandage',
  devices: 'thermometer',
  'skin-care': 'droplets',
};

export const categoryIcon = (name: string) => ICONS[slug(name)] ?? 'briefcase-medical';

/** Shown when a product has no image of its own. A category added later gets the plain box. */
export const categoryImage = (name: string) => `/img/category/${ICONS[slug(name)] ? slug(name) : 'default'}.webp`;
