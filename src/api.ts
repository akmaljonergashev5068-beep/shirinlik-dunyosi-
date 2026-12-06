import type { AdminOverview, Branch, Category, Order, Product, Promo, StoreSettings } from './types';

export function formatPrice(amount: number): string {
  return `${Math.round(amount).toLocaleString('ru-RU')} so‘m`;
}

export async function fetchCatalog(): Promise<{
  categories: Category[];
  products: Product[];
  promos: Promo[];
  branches: Branch[];
  settings: StoreSettings;
}> {
  const res = await fetch('/api/catalog');
  if (!res.ok) throw new Error('Katalogni yuklashda xatolik yuz berdi');
  return res.json();
}

export async function validatePromo(
  code: string,
  subtotal: number
): Promise<{ valid: boolean; promo?: Promo; discountAmount?: number; message: string }> {
  const res = await fetch('/api/promos/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, subtotal }),
  });
  return res.json();
}

export async function createOrder(payload: {
  customer_name: string;
  customer_phone: string;
  fulfillment_type: 'delivery' | 'pickup';
  delivery_address?: string;
  delivery_note?: string;
  branch_id?: number;
  scheduled_time: string;
  payment_method: 'payme' | 'click' | 'card' | 'cash';
  promo_code?: string | null;
  items: Array<{
    productId: number;
    weightLabel: string;
    quantity: number;
    inscription?: string;
  }>;
}): Promise<{ order: Order }> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Buyurtma yaratishda xatolik');
  return data;
}

export async function trackOrder(code: string): Promise<{ order: Order }> {
  const res = await fetch(`/api/orders/${encodeURIComponent(code.trim())}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Buyurtma topilmadi');
  return data;
}

export async function payOrderOnline(code: string, payment_method: 'payme' | 'click' | 'card'): Promise<{ order: Order }> {
  const res = await fetch(`/api/orders/${encodeURIComponent(code)}/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payment_method }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'To‘lovni amalga oshirishda xatolik');
  return data;
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const res = await fetch('/api/admin/overview');
  if (!res.ok) throw new Error('Admin ma’lumotlarini yuklashda xatolik');
  return res.json();
}

export async function updateOrderStatus(code: string, status: string): Promise<{ order: Order }> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(code)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Holatni yangilashda xatolik');
  return data;
}

export async function createAdminProduct(payload: {
  name: string;
  subtitle: string;
  description: string;
  category_slug: string;
  price: number;
  discount_percent: number;
  image: string;
  prep_minutes: number;
  weight_label?: string;
}): Promise<{ product: Product }> {
  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Mahsulot qo‘shishda xatolik');
  return data;
}

export async function updateAdminProduct(
  id: number,
  payload: {
    name?: string;
    subtitle?: string;
    description?: string;
    category_slug?: string;
    price?: number;
    discount_percent?: number;
    image?: string;
    prep_minutes?: number;
    in_stock?: boolean;
  }
): Promise<{ product: Product }> {
  const res = await fetch(`/api/admin/products/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Mahsulotni yangilashda xatolik');
  return data;
}

export async function deleteAdminProduct(id: number): Promise<void> {
  const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Mahsulotni o‘chirishda xatolik');
}

export async function uploadProductImage(file: File): Promise<{ url: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi'));
    reader.readAsDataURL(file);
  });
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: file.name, dataUrl }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Rasm yuklashda xatolik');
  return data;
}

export async function updateStoreSettings(payload: Partial<StoreSettings>): Promise<{ settings: StoreSettings }> {
  const res = await fetch('/api/admin/settings', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Sozlamalarni saqlashda xatolik');
  return data;
}

export async function createAdminBranch(payload: {
  name: string;
  address: string;
  district: string;
  hours: string;
  phone: string;
  pickup_minutes: number;
}): Promise<{ branch: Branch }> {
  const res = await fetch('/api/admin/branches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Filial qo‘shishda xatolik');
  return data;
}

export async function updateAdminBranch(
  id: number,
  payload: Partial<Branch>
): Promise<{ branch: Branch }> {
  const res = await fetch(`/api/admin/branches/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Filialni yangilashda xatolik');
  return data;
}

export async function deleteAdminBranch(id: number): Promise<void> {
  const res = await fetch(`/api/admin/branches/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Filialni o‘chirishda xatolik');
}

export async function createAdminPromo(payload: {
  code: string;
  title: string;
  description: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_order: number;
}): Promise<{ promo: Promo }> {
  const res = await fetch('/api/admin/promos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Promo kod yaratishda xatolik');
  return data;
}

export async function toggleAdminPromo(id: number): Promise<{ promo: Promo }> {
  const res = await fetch(`/api/admin/promos/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Promo kod holatini o‘zgartirishda xatolik');
  return data;
}
