// Database rows -> what the API returns.
export const toProduct = (storage) => (p) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  category: p.category,
  price: Number(p.price),
  imageUrl: storage.productUrl(p.image_path),
  countInStock: p.count_in_stock,
  isActive: p.is_active,
});

export const toUser = (storage) => async (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  isActive: u.is_active,
  photoUrl: await storage.photoUrl(u.photo_path),
  createdAt: u.created_at,
});

export const toOrder = (o) => ({
  id: o.id,
  status: o.status,
  totalPrice: Number(o.total_price),
  paymentMethod: o.payment_method,
  address: { city: o.city, street: o.street, building: o.building, floor: o.floor, apartment: o.apartment, phone: o.phone },
  customer: o.customer_name ? { name: o.customer_name, email: o.customer_email } : undefined,
  itemCount: o.item_count,
  createdAt: o.created_at,
});

export const toApplication = (a) => ({
  id: a.id,
  firstName: a.first_name,
  lastName: a.last_name,
  address: a.address,
  email: a.email,
  phone: a.phone,
  education: a.education,
  position: a.position,
  expectedSalary: a.expected_salary,
  startDate: a.start_date,
  createdAt: a.created_at,
});
