export interface WeightOption {
  label: string;
  multiplier: number;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  category_slug: string;
  price: number;
  discount_percent: number;
  final_price: number;
  image: string;
  badge: string | null;
  weight_options: WeightOption[];
  rating: number;
  reviews_count: number;
  is_featured: boolean;
  in_stock: boolean;
  prep_minutes: number;
}

export interface Promo {
  id: number;
  code: string;
  title: string;
  description: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_order: number;
  active: number | boolean;
  expires_at: string;
}

export interface Branch {
  id: number;
  name: string;
  address: string;
  district: string;
  hours: string;
  phone: string;
  pickup_minutes: number;
}

export interface StoreSettings {
  id: number;
  shop_name: string;
  creator_name: string;
  phone: string;
  location_text: string;
  location_url: string;
  telegram: string;
  instagram: string;
}

export interface CartItem {
  key: string;
  product: Product;
  weightLabel: string;
  unitPrice: number;
  quantity: number;
  inscription?: string;
}

export type FulfillmentType = 'delivery' | 'pickup';
export type PaymentMethod = 'payme' | 'click' | 'card' | 'cash';
export type OrderStatus =
  | 'received'
  | 'preparing'
  | 'baking_decorating'
  | 'ready'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled';

export interface OrderItem {
  productId: number;
  name: string;
  weightLabel: string;
  quantity: number;
  unitPrice: number;
  image: string;
  inscription?: string;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  label: string;
  time: string;
}

export interface Order {
  id: number;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  fulfillment_type: FulfillmentType;
  delivery_address: string | null;
  delivery_note: string | null;
  branch_id: number | null;
  branch: Branch | null;
  scheduled_time: string;
  payment_method: PaymentMethod;
  payment_status: 'paid' | 'pending';
  payment_ref: string | null;
  subtotal: number;
  discount_amount: number;
  delivery_fee: number;
  total: number;
  promo_code: string | null;
  status: OrderStatus;
  items: OrderItem[];
  status_history: StatusHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface AdminOverview {
  metrics: {
    totalRevenue: number;
    totalOrders: number;
    activeOrders: number;
    paidOrders: number;
    discountedProducts: number;
  };
  orders: Order[];
  products: Product[];
  promos: Promo[];
  branches: Branch[];
  settings: StoreSettings;
}

export type AppView = 'store' | 'discounts' | 'track' | 'admin';
