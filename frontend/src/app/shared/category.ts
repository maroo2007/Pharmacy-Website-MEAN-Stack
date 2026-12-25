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
  'digestive-health': 'leaf',
  'oral-care': 'smile',
  'baby-care': 'baby',
  'eye-care': 'eye',
  'hair-and-body': 'bath',
};

/** The categories that have a picture of their own. */
const PICTURES = ['pain-relief', 'vitamins', 'allergy', 'cold-and-flu', 'first-aid', 'devices', 'skin-care'];

export const categoryIcon = (name: string) => ICONS[slug(name)] ?? 'briefcase-medical';

/** Shown when a product has no image of its own. The other categories get the plain box. */
export const categoryImage = (name: string) => `/img/category/${PICTURES.includes(slug(name)) ? slug(name) : 'default'}.webp`;
