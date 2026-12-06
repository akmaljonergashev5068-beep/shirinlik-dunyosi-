import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  CreditCard,
  Tag,
  ArrowRight,
  Plus,
  RefreshCw,
  CheckCircle2,
  Package,
  Settings,
  Pencil,
  Trash2,
  Upload,
  MapPin,
  Phone,
  Send,
  Instagram,
  UserCheck,
  Save,
  X,
} from 'lucide-react';
import type { AdminOverview, Branch, Category, Order, OrderStatus, Product } from '../types';
import {
  createAdminBranch,
  createAdminProduct,
  createAdminPromo,
  deleteAdminBranch,
  deleteAdminProduct,
  fetchAdminOverview,
  formatPrice,
  toggleAdminPromo,
  updateAdminBranch,
  updateAdminProduct,
  updateOrderStatus,
  updateStoreSettings,
  uploadProductImage,
} from '../api';

interface AdminPanelProps {
  categories: Category[];
  onCatalogMutated: () => void;
}

const NEXT_STATUS_MAP: Record<OrderStatus, { next: OrderStatus; label: string } | null> = {
  received: { next: 'preparing', label: 'Tayyorlashni boshlash' },
  preparing: { next: 'baking_decorating', label: 'Bezatishga o‘tkazish' },
  baking_decorating: { next: 'ready', label: 'Tayyor deb belgilash' },
  ready: { next: 'out_for_delivery', label: 'Kuryerga topshirish' },
  out_for_delivery: { next: 'completed', label: 'Topshirildi (Yakunlash)' },
  completed: null,
  cancelled: null,
};

const STATUS_BADGE: Record<OrderStatus, string> = {
  received: 'bg-sky-100 text-sky-800',
  preparing: 'bg-amber-100 text-amber-800',
  baking_decorating: 'bg-purple-100 text-purple-800',
  ready: 'bg-emerald-100 text-emerald-800',
  out_for_delivery: 'bg-orange-100 text-orange-800',
  completed: 'bg-[#526E48]/15 text-[#526E48]',
  cancelled: 'bg-rose-100 text-rose-800',
};

export const AdminPanel: React.FC<AdminPanelProps> = ({ categories, onCatalogMutated }) => {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'orders' | 'products' | 'promos' | 'settings'>('products');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Add/Edit Product Form State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodSubtitle, setProdSubtitle] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('250000');
  const [prodDiscount, setProdDiscount] = useState('0');
  const [prodCat, setProdCat] = useState(categories[0]?.slug || 'tortlar');
  const [prodWeight, setProdWeight] = useState('1 kg (Standart)');
  const [prodPrep, setProdPrep] = useState('40');
  const [prodImg, setProdImg] = useState('/images/hero-cake.jpg');
  const [uploadingImg, setUploadingImg] = useState(false);

  // Promo Form
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoTitle, setNewPromoTitle] = useState('');
  const [newPromoType, setNewPromoType] = useState<'percent' | 'fixed'>('percent');
  const [newPromoVal, setNewPromoVal] = useState('15');
  const [newPromoMin, setNewPromoMin] = useState('150000');

  // Store Settings Form
  const [shopName, setShopName] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [phone, setPhone] = useState('');
  const [locationText, setLocationText] = useState('');
  const [locationUrl, setLocationUrl] = useState('');
  const [telegram, setTelegram] = useState('');
  const [instagram, setInstagram] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Branch Form
  const [editingBranchId, setEditingBranchId] = useState<number | null>(null);
  const [branchName, setBranchName] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchDistrict, setBranchDistrict] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [branchHours, setBranchHours] = useState('09:00 – 22:00');
  const [branchPickupMin, setBranchPickupMin] = useState('25');

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const loadOverview = async () => {
    setLoading(true);
    try {
      const overview = await fetchAdminOverview();
      setData(overview);
      if (overview.settings) {
        setShopName(overview.settings.shop_name);
        setCreatorName(overview.settings.creator_name);
        setPhone(overview.settings.phone);
        setLocationText(overview.settings.location_text);
        setLocationUrl(overview.settings.location_url);
        setTelegram(overview.settings.telegram);
        setInstagram(overview.settings.instagram);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const resetProductForm = () => {
    setEditingId(null);
    setProdName('');
    setProdSubtitle('');
    setProdDesc('');
    setProdPrice('250000');
    setProdDiscount('0');
    setProdCat(categories[0]?.slug || 'tortlar');
    setProdWeight('1 kg (Standart)');
    setProdPrep('40');
    setProdImg('/images/hero-cake.jpg');
  };

  const startEditProduct = (p: Product) => {
    setEditingId(p.id);
    setProdName(p.name);
    setProdSubtitle(p.subtitle);
    setProdDesc(p.description);
    setProdPrice(String(p.price));
    setProdDiscount(String(p.discount_percent));
    setProdCat(p.category_slug);
    setProdPrep(String(p.prep_minutes));
    setProdImg(p.image);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const { url } = await uploadProductImage(file);
      setProdImg(url);
      notify('Rasm muvaffaqiyatli yuklandi!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Rasm yuklashda xatolik');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;
    if (editingId) {
      await updateAdminProduct(editingId, {
        name: prodName,
        subtitle: prodSubtitle || 'Mualliflik shirinligi',
        description: prodDesc || 'Tabiiy mahsulotlardan tayyorlangan shirinlik.',
        category_slug: prodCat,
        price: Number(prodPrice) || 100000,
        discount_percent: Number(prodDiscount) || 0,
        image: prodImg,
        prep_minutes: Number(prodPrep) || 30,
      });
      notify(`“${prodName}” yangilandi!`);
    } else {
      await createAdminProduct({
        name: prodName,
        subtitle: prodSubtitle || 'Mualliflik shirinligi',
        description: prodDesc || 'Tabiiy mahsulotlardan tayyorlangan shirinlik.',
        category_slug: prodCat,
        price: Number(prodPrice) || 100000,
        discount_percent: Number(prodDiscount) || 0,
        image: prodImg,
        prep_minutes: Number(prodPrep) || 30,
        weight_label: prodWeight,
      });
      notify(`“${prodName}” katalogga qo‘shildi!`);
    }
    resetProductForm();
    await loadOverview();
    onCatalogMutated();
  };

  const handleDeleteProduct = async (p: Product) => {
    await deleteAdminProduct(p.id);
    if (editingId === p.id) resetProductForm();
    notify(`“${p.name}” o‘chirildi`);
    await loadOverview();
    onCatalogMutated();
  };

  const handleInlinePriceUpdate = async (id: number, newPrice: number) => {
    if (!newPrice || newPrice < 1000) return;
    await updateAdminProduct(id, { price: newPrice });
    notify('Narx yangilandi!');
    await loadOverview();
    onCatalogMutated();
  };

  const handleToggleStock = async (id: number, current: boolean) => {
    await updateAdminProduct(id, { in_stock: !current });
    await loadOverview();
    onCatalogMutated();
  };

  const handleUpdateDiscount = async (id: number, discount: number) => {
    await updateAdminProduct(id, { discount_percent: discount });
    await loadOverview();
    onCatalogMutated();
  };

  const handleAdvanceOrder = async (order: Order) => {
    let nextStep = NEXT_STATUS_MAP[order.status];
    if (!nextStep) return;
    if (order.fulfillment_type === 'pickup' && order.status === 'ready') {
      nextStep = { next: 'completed', label: 'Mijoz olib ketdi' };
    }
    await updateOrderStatus(order.order_code, nextStep.next);
    await loadOverview();
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode.trim() || !newPromoTitle.trim()) return;
    await createAdminPromo({
      code: newPromoCode,
      title: newPromoTitle,
      description: `${newPromoTitle} (${newPromoCode.toUpperCase()})`,
      discount_type: newPromoType,
      discount_value: Number(newPromoVal) || 10,
      min_order: Number(newPromoMin) || 0,
    });
    setNewPromoCode('');
    setNewPromoTitle('');
    notify('Yangi promo kod yaratildi!');
    await loadOverview();
    onCatalogMutated();
  };

  const handleTogglePromo = async (id: number) => {
    await toggleAdminPromo(id);
    await loadOverview();
    onCatalogMutated();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateStoreSettings({
        shop_name: shopName,
        creator_name: creatorName,
        phone,
        location_text: locationText,
        location_url: locationUrl,
        telegram,
        instagram,
      });
      notify('Do‘kon sozlamalari va muallif ma’lumotlari saqlandi!');
      await loadOverview();
      onCatalogMutated();
    } finally {
      setSavingSettings(false);
    }
  };

  const resetBranchForm = () => {
    setEditingBranchId(null);
    setBranchName('');
    setBranchAddress('');
    setBranchDistrict('');
    setBranchPhone('');
    setBranchHours('09:00 – 22:00');
    setBranchPickupMin('25');
  };

  const startEditBranch = (b: Branch) => {
    setEditingBranchId(b.id);
    setBranchName(b.name);
    setBranchAddress(b.address);
    setBranchDistrict(b.district);
    setBranchPhone(b.phone);
    setBranchHours(b.hours);
    setBranchPickupMin(String(b.pickup_minutes));
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim() || !branchAddress.trim()) return;
    if (editingBranchId) {
      await updateAdminBranch(editingBranchId, {
        name: branchName,
        address: branchAddress,
        district: branchDistrict || 'Shahar markazi',
        hours: branchHours,
        phone: branchPhone || phone || '+998 90 000 00 00',
        pickup_minutes: Number(branchPickupMin) || 25,
      });
      notify('Filial ma’lumotlari yangilandi!');
    } else {
      await createAdminBranch({
        name: branchName,
        address: branchAddress,
        district: branchDistrict || 'Shahar markazi',
        hours: branchHours,
        phone: branchPhone || phone || '+998 90 000 00 00',
        pickup_minutes: Number(branchPickupMin) || 25,
      });
      notify('Yangi filial qo‘shildi!');
    }
    resetBranchForm();
    await loadOverview();
    onCatalogMutated();
  };

  const handleDeleteBranch = async (id: number) => {
    await deleteAdminBranch(id);
    await loadOverview();
    onCatalogMutated();
  };

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-[#786151]">
        Admin panel yuklanmoqda...
      </div>
    );
  }

  if (!data) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#B46A41]">
            Boshqaruv Markazi
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#221712]">
            Admin Panel — {data.settings?.shop_name || 'Shirinlik Dunyosi'}
          </h2>
        </div>
        <button
          onClick={loadOverview}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#E2D4C3] text-xs font-bold text-[#221712] hover:bg-[#F4EDE4] cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Ma’lumotlarni yangilash
        </button>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-2xl bg-[#526E48] text-white text-xs font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-[#EADFD2]">
          <div className="flex items-center justify-between text-[#8A6B56]">
            <span className="text-xs font-semibold">Umumiy tushum</span>
            <TrendingUp className="w-4 h-4 text-[#526E48]" />
          </div>
          <p className="text-2xl font-bold text-[#221712] mt-2">
            {formatPrice(data.metrics.totalRevenue)}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#EADFD2]">
          <div className="flex items-center justify-between text-[#8A6B56]">
            <span className="text-xs font-semibold">Faol buyurtmalar</span>
            <ShoppingBag className="w-4 h-4 text-[#B46A41]" />
          </div>
          <p className="text-2xl font-bold text-[#221712] mt-2">
            {data.metrics.activeOrders} ta{' '}
            <span className="text-xs font-normal text-[#786151]">/ {data.metrics.totalOrders} jami</span>
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#EADFD2]">
          <div className="flex items-center justify-between text-[#8A6B56]">
            <span className="text-xs font-semibold">Onlayn to‘lovlar</span>
            <CreditCard className="w-4 h-4 text-[#14B8A6]" />
          </div>
          <p className="text-2xl font-bold text-[#221712] mt-2">
            {data.metrics.paidOrders} ta tasdiqlangan
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#EADFD2]">
          <div className="flex items-center justify-between text-[#8A6B56]">
            <span className="text-xs font-semibold">Aksiyadagi tovarlar</span>
            <Tag className="w-4 h-4 text-[#8E2E46]" />
          </div>
          <p className="text-2xl font-bold text-[#221712] mt-2">
            {data.metrics.discountedProducts} ta mahsulot
          </p>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'products', label: `Mahsulotlar va Narxlar (${data.products.length})`, icon: <Package className="w-4 h-4" /> },
          { id: 'settings', label: 'Do‘kon sozlamalari va Aloqa', icon: <Settings className="w-4 h-4" /> },
          { id: 'orders', label: `Buyurtmalar (${data.orders.length})`, icon: <ShoppingBag className="w-4 h-4" /> },
          { id: 'promos', label: `Promo kodlar (${data.promos.length})`, icon: <Tag className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as 'orders' | 'products' | 'promos' | 'settings')}
            className={`shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
              tab === t.id
                ? 'bg-[#221712] text-[#FAF6F0]'
                : 'bg-white text-[#5C4638] border border-[#E2D4C3]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* PRODUCTS & PRICES TAB */}
      {tab === 'products' && (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Add / Edit Product Form */}
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 bg-white rounded-3xl border border-[#EADFD2] p-6 space-y-4 h-fit shadow-xs"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-2xl font-bold text-[#221712]">
                <Package className="w-5 h-5 text-[#B46A41]" />
                <span>{editingId ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot qo‘shish'}</span>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#8E2E46] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  Bekor qilish
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C4638] mb-1">
                Mahsulot nomi *
              </label>
              <input
                required
                type="text"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Masalan: Qulupnayli Chizkeyk"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C4638] mb-1">
                Qisqa tavsif (masalliqlar)
              </label>
              <input
                type="text"
                value={prodSubtitle}
                onChange={(e) => setProdSubtitle(e.target.value)}
                placeholder="Masalan: Maskarpone kremi va yangi qulupnay"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C4638] mb-1">
                To‘liq ma’lumot
              </label>
              <textarea
                rows={2}
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                placeholder="Shirinlik haqida batafsil..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5C4638] mb-1">
                  Narxi (so‘m) *
                </label>
                <input
                  required
                  type="number"
                  min={1000}
                  step={1000}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4638] mb-1">
                  Chegirma (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={prodDiscount}
                  onChange={(e) => setProdDiscount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5C4638] mb-1">Toifa</label>
                <select
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4638] mb-1">
                  {editingId ? 'Tayyorlash (daq)' : 'Og‘irlik / Hajm'}
                </label>
                {editingId ? (
                  <input
                    type="number"
                    value={prodPrep}
                    onChange={(e) => setProdPrep(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
                  />
                ) : (
                  <input
                    type="text"
                    value={prodWeight}
                    onChange={(e) => setProdWeight(e.target.value)}
                    placeholder="1 kg / 12 dona"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
                  />
                )}
              </div>
            </div>

            {/* Image Upload + Gallery */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-semibold text-[#5C4638]">
                Mahsulot rasmi (kompyuter/telefondan yuklang yoki tanlang)
              </label>
              <div className="flex items-center gap-3">
                <img
                  src={prodImg}
                  alt="Preview"
                  className="w-16 h-16 rounded-xl object-cover border border-[#E2D4C3] shrink-0"
                />
                <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-[#B46A41] bg-[#FAF6F0] hover:bg-[#F2E9DE] text-xs font-bold text-[#221712] cursor-pointer">
                  <Upload className="w-4 h-4 text-[#B46A41]" />
                  <span>{uploadingImg ? 'Yuklanmoqda...' : 'O‘z rasmingizni yuklash'}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
              <select
                value={prodImg}
                onChange={(e) => setProdImg(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-xs"
              >
                <option value="/images/hero-cake.jpg">Tayyor rasm: Shokoladli Artizan Tort</option>
                <option value="/images/honey-cake.jpg">Tayyor rasm: Karamelli Medovik</option>
                <option value="/images/pistachio-tart.jpg">Tayyor rasm: Fistali Tart</option>
                <option value="/images/macarons-box.jpg">Tayyor rasm: Makaronlar Qutisi</option>
                <option value="/images/truffle-box.jpg">Tayyor rasm: Belgiya Tryufellari</option>
                <option value="/images/croissant-box.jpg">Tayyor rasm: Fransuz Kruassanlari</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#221712] hover:bg-[#B46A41] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingId ? 'O‘zgarishlarni saqlash' : 'Katalogga qo‘shish'}</span>
            </button>
          </form>

          {/* Product List with Quick Price Editor */}
          <div className="lg:col-span-7 space-y-3">
            {data.products.map((prod) => (
              <div
                key={prod.id}
                className="bg-white rounded-2xl border border-[#EADFD2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={prod.image}
                    alt={prod.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="font-semibold text-sm text-[#221712] truncate">{prod.name}</h4>
                    <p className="text-xs text-[#786151] mt-0.5">
                      Yakuniy narx: <strong className="text-[#221712]">{formatPrice(prod.final_price)}</strong>
                      {prod.discount_percent > 0 && (
                        <span className="ml-1.5 text-[#8E2E46] font-semibold">(-{prod.discount_percent}%)</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Inline Price Input */}
                  <div className="flex items-center gap-1 bg-[#FAF6F0] border border-[#E2D4C3] rounded-xl px-2.5 py-1">
                    <input
                      type="number"
                      defaultValue={prod.price}
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        if (val !== prod.price) handleInlinePriceUpdate(prod.id, val);
                      }}
                      className="w-24 bg-transparent text-xs font-bold text-[#221712] focus:outline-none"
                      title="Narxni o‘zgartiring"
                    />
                    <span className="text-[11px] text-[#786151]">so‘m</span>
                  </div>

                  <select
                    value={prod.discount_percent}
                    onChange={(e) => handleUpdateDiscount(prod.id, Number(e.target.value))}
                    className="px-2.5 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-xs font-bold"
                  >
                    <option value={0}>0%</option>
                    <option value={10}>-10%</option>
                    <option value={15}>-15%</option>
                    <option value={20}>-20%</option>
                    <option value={25}>-25%</option>
                  </select>

                  <button
                    onClick={() => handleToggleStock(prod.id, prod.in_stock)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      prod.in_stock
                        ? 'bg-[#526E48]/15 text-[#526E48]'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {prod.in_stock ? 'Mavjud' : 'Tugagan'}
                  </button>

                  <button
                    onClick={() => startEditProduct(prod)}
                    title="Tahrirlash"
                    className="p-2 rounded-full bg-[#F4EDE4] hover:bg-[#E8DDD0] text-[#221712] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteProduct(prod)}
                    title="O‘chirish"
                    className="p-2 rounded-full bg-rose-50 hover:bg-rose-100 text-[#8E2E46] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SETTINGS TAB: LOCATION, CONTACTS, SOCIALS & CREATOR */}
      {tab === 'settings' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-7 bg-white rounded-3xl border border-[#EADFD2] p-6 space-y-4"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#B46A41]">
                Shaxsiy ma’lumotlar va Aloqa
              </span>
              <h3 className="font-display text-3xl font-bold text-[#221712] mt-1">
                Do‘kon, Lokatsiya va Yaratuvchi Sozlamalari
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5C4638] mb-1.5">
                  <Package className="w-3.5 h-3.5 text-[#B46A41]" />
                  <span>Do‘kon nomi</span>
                </label>
                <input
                  required
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5C4638] mb-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#B46A41]" />
                  <span>Yaratgan inson ism-familiyasi</span>
                </label>
                <input
                  required
                  type="text"
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  placeholder="Masalan: Alisher Valiyev"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm font-semibold"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5C4638] mb-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#B46A41]" />
                  <span>Telefon raqamingiz</span>
                </label>
                <input
                  required
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5C4638] mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#B46A41]" />
                  <span>Lokatsiya (Manzilingiz)</span>
                </label>
                <input
                  required
                  type="text"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="Shahar, tuman, ko‘cha, uy"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5C4638] mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#526E48]" />
                <span>Xarita havolasi (Google Maps / Yandex Maps URL)</span>
              </label>
              <input
                type="text"
                value={locationUrl}
                onChange={(e) => setLocationUrl(e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5C4638] mb-1.5">
                  <Send className="w-3.5 h-3.5 text-[#229ED9]" />
                  <span>Telegram (@username yoki havola)</span>
                </label>
                <input
                  type="text"
                  value={telegram}
                  onChange={(e) => setTelegram(e.target.value)}
                  placeholder="@username"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5C4638] mb-1.5">
                  <Instagram className="w-3.5 h-3.5 text-[#E1306C]" />
                  <span>Instagram (@username yoki havola)</span>
                </label>
                <input
                  type="text"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="@username"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
                />
              </div>
            </div>

            <button
              disabled={savingSettings}
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#221712] hover:bg-[#B46A41] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saqlanmoqda...' : 'Barcha ma’lumotlarni saqlash'}</span>
            </button>
          </form>

          {/* Branches Manager */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#EADFD2] p-6 space-y-4 h-fit">
            <h4 className="font-display text-2xl font-bold text-[#221712]">
              Olib ketish filiallari ({data.branches.length})
            </h4>

            <div className="space-y-2.5">
              {data.branches.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-2xl bg-[#FAF6F0] border border-[#E2D4C3] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-xs text-[#221712]">{b.name}</p>
                    <p className="text-[11px] text-[#786151]">
                      {b.address} • {b.district} • {b.hours}
                    </p>
                    <p className="text-[11px] text-[#526E48] font-medium">
                      {b.phone} • ~{b.pickup_minutes} daq
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditBranch(b)}
                      title="Filialni tahrirlash"
                      className="p-1.5 rounded-full text-[#221712] hover:bg-[#E8DDD0] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBranch(b.id)}
                      title="Filialni o‘chirish"
                      className="p-1.5 rounded-full text-[#8E2E46] hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSaveBranch} className="pt-3 border-t border-[#F1E7DB] space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#5C4638]">
                  {editingBranchId ? 'Filialni tahrirlash' : 'O‘z filialingizni qo‘shing'}
                </p>
                {editingBranchId && (
                  <button
                    type="button"
                    onClick={resetBranchForm}
                    className="text-[11px] font-semibold text-[#8E2E46] cursor-pointer"
                  >
                    Bekor qilish
                  </button>
                )}
              </div>
              <input
                required
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Filial nomi (masalan: Chorsu Filiali)"
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-xs"
              />
              <input
                required
                type="text"
                value={branchAddress}
                onChange={(e) => setBranchAddress(e.target.value)}
                placeholder="To‘liq manzili"
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={branchDistrict}
                  onChange={(e) => setBranchDistrict(e.target.value)}
                  placeholder="Tuman / Shahar"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-xs"
                />
                <input
                  type="text"
                  value={branchPhone}
                  onChange={(e) => setBranchPhone(e.target.value)}
                  placeholder="Filial telefoni"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={branchHours}
                  onChange={(e) => setBranchHours(e.target.value)}
                  placeholder="Ish vaqti (09:00 – 22:00)"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-xs"
                />
                <input
                  type="number"
                  value={branchPickupMin}
                  onChange={(e) => setBranchPickupMin(e.target.value)}
                  placeholder="Tayyorlash (daq)"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-[#221712] hover:bg-[#B46A41] text-white text-xs font-bold cursor-pointer"
              >
                {editingBranchId ? 'Filialni saqlash' : '+ Filial qo‘shish'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {data.orders.map((order) => {
            let nextAction = NEXT_STATUS_MAP[order.status];
            if (order.fulfillment_type === 'pickup' && order.status === 'ready') {
              nextAction = { next: 'completed', label: 'Mijoz olib ketdi' };
            }
            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-[#EADFD2] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-2xl font-bold text-[#221712]">
                      {order.order_code}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        STATUS_BADGE[order.status] || 'bg-stone-100'
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4EDE4] text-[#5C4638] text-xs font-semibold">
                      {order.fulfillment_type === 'delivery' ? 'Yetkazish' : 'Olib ketish'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4EDE4] text-[#5C4638] text-xs font-semibold uppercase">
                      {order.payment_method} ({order.payment_status === 'paid' ? 'To‘langan' : 'Kutilmoqda'})
                    </span>
                  </div>
                  <p className="text-sm text-[#5C4638]">
                    <strong>{order.customer_name}</strong> • {order.customer_phone} •{' '}
                    {order.fulfillment_type === 'delivery'
                      ? order.delivery_address
                      : order.branch?.name || 'Filial'}
                  </p>
                  <p className="text-xs text-[#786151]">
                    Tarkibi:{' '}
                    {order.items.map((i) => `${i.name} (${i.weightLabel}) ×${i.quantity}`).join(', ')}
                  </p>
                </div>

                <div className="flex items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#F1E7DB]">
                  <div className="text-left lg:text-right">
                    <span className="text-xs text-[#786151] block">Summa</span>
                    <span className="text-lg font-bold text-[#221712]">{formatPrice(order.total)}</span>
                  </div>

                  {nextAction ? (
                    <button
                      onClick={() => handleAdvanceOrder(order)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#221712] hover:bg-[#B46A41] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <span>{nextAction.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#526E48]">
                      <CheckCircle2 className="w-4 h-4" />
                      Yakunlangan
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PROMOS TAB */}
      {tab === 'promos' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {data.promos.map((promo) => (
              <div
                key={promo.id}
                className="bg-white rounded-2xl border border-[#EADFD2] p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#221712] text-[#E6B88A] text-xs font-bold">
                      {promo.code}
                    </span>
                    <span className="font-semibold text-sm text-[#221712]">{promo.title}</span>
                  </div>
                  <p className="text-xs text-[#786151] mt-1">
                    Minimal buyurtma: {formatPrice(promo.min_order)} • Amal qiladi: {promo.expires_at}
                  </p>
                </div>
                <button
                  onClick={() => handleTogglePromo(promo.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    promo.active ? 'bg-[#526E48]/15 text-[#526E48]' : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {promo.active ? 'Faol' : 'O‘chirilgan'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreatePromo}
            className="bg-white rounded-3xl border border-[#EADFD2] p-5 space-y-3.5 h-fit"
          >
            <h4 className="font-display text-2xl font-bold text-[#221712]">Yangi promo kod</h4>
            <input
              required
              type="text"
              value={newPromoCode}
              onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
              placeholder="KOD (masalan: BAHOR20)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm uppercase font-bold"
            />
            <input
              required
              type="text"
              value={newPromoTitle}
              onChange={(e) => setNewPromoTitle(e.target.value)}
              placeholder="Aksiya nomi"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={newPromoType}
                onChange={(e) => setNewPromoType(e.target.value as 'percent' | 'fixed')}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-xs font-semibold"
              >
                <option value="percent">Foiz (%)</option>
                <option value="fixed">Summa (so‘m)</option>
              </select>
              <input
                type="number"
                value={newPromoVal}
                onChange={(e) => setNewPromoVal(e.target.value)}
                placeholder="Miqdor"
                className="px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
              />
            </div>
            <input
              type="number"
              value={newPromoMin}
              onChange={(e) => setNewPromoMin(e.target.value)}
              placeholder="Min. buyurtma (so‘m)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#221712] hover:bg-[#B46A41] text-white text-xs font-bold cursor-pointer"
            >
              Promo kod yaratish
            </button>
          </form>
        </div>
      )}
    </section>
  );
};
