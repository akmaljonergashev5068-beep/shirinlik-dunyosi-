import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Instagram, MapPin, Phone, Send, Sparkles, UserCheck } from 'lucide-react';
import type {
  AppView,
  Branch,
  CartItem,
  Category,
  FulfillmentType,
  Order,
  Product,
  Promo,
  StoreSettings,
} from './types';
import { fetchCatalog, validatePromo } from './api';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CatalogSection } from './components/CatalogSection';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutPaymentModal } from './components/CheckoutPaymentModal';
import { DiscountsView } from './components/DiscountsView';
import { OrderTrackingView } from './components/OrderTrackingView';
import { AdminPanel } from './components/AdminPanel';
import { MobileAppModal } from './components/MobileAppModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export function App() {
  const [activeView, setActiveView] = useState<AppView>('store');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({
    id: 1,
    shop_name: 'Shirinlik Dunyosi',
    creator_name: 'Akmaljon Ergashev',
    phone: '+998 33 234 09 09',
    location_text: 'Sultom Orifiy mosque',
    location_url: 'https://maps.app.goo.gl/B5fZzFt4FTji8spe8',
    telegram: 'https://t.me/onlayn011',
    instagram: 'https://www.instagram.com/_akmaljon__02?cnvx=d3JkaHVvNHNnbDdu',
  });
  const [loading, setLoading] = useState(true);

  const [fulfillment, setFulfillment] = useState<FulfillmentType>('delivery');
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('shirinlik_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountAmount: number } | null>(
    null
  );

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [recentOrderCodes, setRecentOrderCodes] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('shirinlik_recent_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [toast, setToast] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const loadCatalog = useCallback(async () => {
    try {
      const data = await fetchCatalog();
      setCategories(data.categories);
      setProducts(data.products);
      setPromos(data.promos);
      setBranches(data.branches);
      if (data.settings) setSettings(data.settings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    localStorage.setItem('shirinlik_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const addToCart = (
    product: Product,
    weightLabel: string,
    unitPrice: number,
    quantity: number,
    inscription?: string
  ) => {
    const key = `${product.id}-${weightLabel}-${inscription || ''}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [...prev, { key, product, weightLabel, unitPrice, quantity, inscription }];
    });
    showToast(`“${product.name}” savatchaga qo‘shildi`);
  };

  const handleQuickAdd = (product: Product) => {
    const defaultWeight = product.weight_options[0] || { label: 'Standart', multiplier: 1 };
    const unitPrice = Math.round(product.final_price * defaultWeight.multiplier);
    addToCart(product, defaultWeight.label, unitPrice, 1);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleApplyPromoFromView = async (code: string) => {
    const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    if (subtotal === 0) {
      showToast(`Promo kod ${code} nusxalandi! Savatga mahsulot qo‘shing`);
      return;
    }
    const res = await validatePromo(code, subtotal);
    if (res.valid && res.discountAmount !== undefined) {
      setAppliedPromo({ code, discountAmount: res.discountAmount });
      showToast(`${code} promo kodi savatchaga qo‘llandi!`);
    } else {
      showToast(res.message);
    }
  };

  const handleOrderSuccess = (order: Order) => {
    setCheckoutOpen(false);
    setCartOpen(false);
    setCart([]);
    setAppliedPromo(null);
    setTrackedOrder(order);
    const updatedCodes = [order.order_code, ...recentOrderCodes.filter((c) => c !== order.order_code)].slice(
      0,
      5
    );
    setRecentOrderCodes(updatedCodes);
    localStorage.setItem('shirinlik_recent_orders', JSON.stringify(updatedCodes));
    setActiveView('track');
    showToast(`Buyurtma ${order.order_code} muvaffaqiyatli qabul qilindi!`);
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  const toTelegramUrl = (val: string) => {
    if (!val) return 'https://t.me';
    if (val.startsWith('http')) return val;
    return `https://t.me/${val.replace(/^@/, '')}`;
  };

  const toInstagramUrl = (val: string) => {
    if (!val) return 'https://instagram.com';
    if (val.startsWith('http')) return val;
    return `https://instagram.com/${val.replace(/^@/, '')}`;
  };

  const formatSocialLabel = (val: string) => {
    if (!val) return '';
    try {
      if (val.startsWith('http')) {
        const pathname = new URL(val).pathname.replace(/^\/|\/$/g, '');
        return pathname ? `@${pathname.split('/')[0]}` : val;
      }
    } catch {
      // fall through
    }
    return val.startsWith('@') ? val : `@${val}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] pb-20 md:pb-0">
      <Navbar
        shopName={settings.shop_name}
        activeView={activeView}
        setActiveView={setActiveView}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setCartOpen(true)}
        fulfillment={fulfillment}
        setFulfillment={setFulfillment}
        onShowMobileGuide={() => setMobileModalOpen(true)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 right-4 sm:right-6 z-50 bg-[#221712] text-[#FAF6F0] px-4 py-3 rounded-2xl shadow-xl border border-[#C88A5B]/40 flex items-center gap-2.5 text-xs font-semibold animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#E6B88A] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 py-20 text-center">
            <Sparkles className="w-8 h-8 text-[#B46A41] mx-auto animate-pulse mb-3" />
            <p className="font-display text-2xl text-[#221712]">Shirinliklar yuklanmoqda...</p>
          </div>
        ) : (
          <>
            {activeView === 'store' && (
              <>
                <HeroSection
                  fulfillment={fulfillment}
                  setFulfillment={setFulfillment}
                  branches={branches}
                  onExploreCatalog={() =>
                    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' })
                  }
                  onExploreDiscounts={() => setActiveView('discounts')}
                />
                <CatalogSection
                  categories={categories}
                  products={products}
                  onSelectProduct={setSelectedProduct}
                  onQuickAdd={handleQuickAdd}
                />

                {/* Aloqa, Lokatsiya va Ijtimoiy Tarmoqlar */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
                  <div className="bg-white rounded-3xl border border-[#EADFD2] p-6 sm:p-8 shadow-xs">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#F1E7DB]">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-[#B46A41]">
                          Biz bilan bog‘lanish va Manzil
                        </span>
                        <h3 className="font-display text-3xl font-semibold text-[#221712] mt-1">
                          {settings.shop_name} — Aloqa va Lokatsiya
                        </h3>
                      </div>
                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4EDE4] text-xs font-semibold text-[#3B261D]">
                        <UserCheck className="w-4 h-4 text-[#B46A41]" />
                        <span>Yaratuvchi: {settings.creator_name}</span>
                      </div>
                    </div>

                    <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <a
                        href={settings.location_url || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D7C6] hover:border-[#B46A41] transition-all flex items-start gap-3"
                      >
                        <MapPin className="w-5 h-5 text-[#B46A41] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#221712] flex items-center gap-1">
                            Lokatsiya <ExternalLink className="w-3 h-3 text-[#8A6B56]" />
                          </p>
                          <p className="text-xs text-[#6D5647] mt-1 break-words">{settings.location_text}</p>
                        </div>
                      </a>

                      <a
                        href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                        className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D7C6] hover:border-[#B46A41] transition-all flex items-start gap-3"
                      >
                        <Phone className="w-5 h-5 text-[#526E48] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-[#221712]">Telefon raqam</p>
                          <p className="text-xs text-[#6D5647] mt-1 font-semibold">{settings.phone}</p>
                        </div>
                      </a>

                      <a
                        href={toTelegramUrl(settings.telegram)}
                        target="_blank"
                        rel="noreferrer"
                        className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D7C6] hover:border-[#229ED9] transition-all flex items-start gap-3"
                      >
                        <Send className="w-5 h-5 text-[#229ED9] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#221712]">Telegram</p>
                          <p className="text-xs text-[#6D5647] mt-1 font-semibold truncate">
                            {formatSocialLabel(settings.telegram)}
                          </p>
                        </div>
                      </a>

                      <a
                        href={toInstagramUrl(settings.instagram)}
                        target="_blank"
                        rel="noreferrer"
                        className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D7C6] hover:border-[#E1306C] transition-all flex items-start gap-3"
                      >
                        <Instagram className="w-5 h-5 text-[#E1306C] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#221712]">Instagram</p>
                          <p className="text-xs text-[#6D5647] mt-1 font-semibold truncate">
                            {formatSocialLabel(settings.instagram)}
                          </p>
                        </div>
                      </a>
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeView === 'discounts' && (
              <DiscountsView
                promos={promos}
                products={products}
                onApplyPromoCode={handleApplyPromoFromView}
                onSelectProduct={setSelectedProduct}
                onQuickAdd={handleQuickAdd}
              />
            )}

            {activeView === 'track' && (
              <OrderTrackingView initialOrder={trackedOrder} recentOrderCodes={recentOrderCodes} />
            )}

            {activeView === 'admin' && (
              <AdminPanel categories={categories} onCatalogMutated={loadCatalog} />
            )}
          </>
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="bg-[#221712] text-[#D8CBBF] mt-12 border-t border-[#3B261D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid sm:grid-cols-3 gap-8 text-xs">
          <div>
            <span className="font-display text-2xl font-bold text-[#FAF6F0]">
              {settings.shop_name}
            </span>
            <p className="mt-2 leading-relaxed text-[#B6A596]">
              Har kuni sarxil masalliqlardan tayyorlanadigan premium tortlar, makaronlar va Belgiya
              shokoladlari. Web va mobil platformalarda tezkor xizmat.
            </p>
            <p className="mt-3 text-[#E6B88A] font-semibold flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Yaratuvchi: {settings.creator_name}</span>
            </p>
          </div>
          <div>
            <p className="font-bold text-[#E6B88A] uppercase tracking-wider mb-2.5">Filiallarimiz</p>
            <ul className="space-y-1.5">
              {branches.map((b) => (
                <li key={b.id} className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#C88A5B] shrink-0 mt-0.5" />
                  <span>
                    {b.name} — {b.address} ({b.hours})
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-bold text-[#E6B88A] uppercase tracking-wider mb-2.5">Bog‘lanish</p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#C88A5B]" />
              <span>{settings.phone}</span>
            </p>
            <p className="flex items-center gap-2 mt-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C88A5B]" />
              <span>{settings.location_text}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <a
                href={toTelegramUrl(settings.telegram)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
              >
                <Send className="w-3 h-3 text-[#229ED9]" />
                {formatSocialLabel(settings.telegram)}
              </a>
              <a
                href={toInstagramUrl(settings.instagram)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
              >
                <Instagram className="w-3 h-3 text-[#E1306C]" />
                {formatSocialLabel(settings.instagram)}
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <ProductModal
        key={selectedProduct?.id || 'none'}
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        fulfillment={fulfillment}
        setFulfillment={setFulfillment}
        promos={promos}
        appliedPromo={appliedPromo}
        setAppliedPromo={setAppliedPromo}
        onProceedCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutPaymentModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cart}
        fulfillment={fulfillment}
        setFulfillment={setFulfillment}
        branches={branches}
        appliedPromo={appliedPromo}
        onOrderSuccess={handleOrderSuccess}
      />

      <MobileAppModal
        isOpen={mobileModalOpen}
        onClose={() => setMobileModalOpen(false)}
        canInstallPwa={Boolean(installPrompt)}
        onInstallPwa={() => {
          installPrompt?.prompt();
          setInstallPrompt(null);
        }}
      />
    </div>
  );
}

export default App;
