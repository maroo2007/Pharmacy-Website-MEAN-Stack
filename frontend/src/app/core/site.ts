/** Everything about the pharmacy that is not in the database. Empty contact details stay hidden on the site. */
export const SITE = {
  name: 'PharmaCo',
  phone: '',
  email: '',
  address: '',
  hours: '',
  currency: 'USD',
  locale: 'en-US',
};

export const LOW_STOCK = 5;

const priceFormat = new Intl.NumberFormat(SITE.locale, { style: 'currency', currency: SITE.currency });
export const formatPrice = (value: number) => priceFormat.format(value);
