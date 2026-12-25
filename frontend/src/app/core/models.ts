export type Role = 'customer' | 'staff' | 'admin';
export type OrderStatus = 'placed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type ProductSort = 'name' | 'price_asc' | 'price_desc' | 'newest';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
  photoUrl: string | null;
  createdAt: string;
}

export interface Session {
  accessToken: string;
  user: User;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  imageUrl: string | null;
  countInStock: number;
  isActive: boolean;
}

export interface Category {
  name: string;
  count: number;
}

/** A category on the home page, with its first few products. */
export interface Shelf extends Category {
  products: Product[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  lineTotal: number;
  available: boolean;
}

export interface Cart {
  items: CartItem[];
  count: number;
  totalPrice: number;
}

export interface Address {
  city: string;
  street: string;
  building: string;
  floor: string;
  apartment: string;
  phone: string;
}

export interface OrderSummary {
  id: number;
  status: OrderStatus;
  totalPrice: number;
  paymentMethod: string;
  address: Address;
  customer?: { name: string; email: string };
  itemCount: number;
  createdAt: string;
}

export interface Order extends OrderSummary {
  items: { productId: string; name: string; price: number; quantity: number }[];
  history: { status: OrderStatus; reason: string | null; changedAt: string; changedBy?: string | null }[];
}

export interface Application {
  id: string;
  firstName: string;
  lastName: string;
  address: string;
  email: string;
  phone: string;
  education: string;
  position: string;
  expectedSalary: number | null;
  startDate: string;
  createdAt: string;
}

export interface Stats {
  ordersToday: number;
  salesThisMonth: number;
  ordersWaiting: number;
  lowStock: number;
}

export interface List<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const POSITIONS = ['Pharmacist', 'Pharmacy Technician', 'Cashier', 'Store Manager'];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Placed',
  preparing: 'Preparing',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const HOME: Record<Role, string> = { customer: '/', staff: '/staff', admin: '/admin' };
