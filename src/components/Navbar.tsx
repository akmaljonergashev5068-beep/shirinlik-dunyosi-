import React from 'react';
import {
  ShoppingBag,
  Sparkles,
  Tag,
  MapPin,
  ShieldCheck,
  Store,
  Smartphone,
  Truck,
} from 'lucide-react';
import type { AppView, FulfillmentType } from '../types';
import { formatPrice } from '../api';

interface NavbarProps {
  shopName?: string;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  cartCount: number;
  cartTotal: number;
  onOpenCart: () => void;
  fulfillment: FulfillmentType;
  setFulfillment: (type: FulfillmentType) => void;
  onShowMobileGuide: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  shopName = 'Shirinlik Dunyosi',
  activeView,
  setActiveView,
  cartCount,
  cartTotal,
  onOpenCart,
  fulfillment,
  setFulfillment,
  onShowMobileGuide,
}) => {
  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'store', label: 'Katalog', icon: <Store className="w-4 h-4" /> },
    { id: 'discounts', label: 'Chegirmalar', icon: <Tag className="w-4 h-4" /> },
    { id: 'track', label: 'Buyurtma kuzatuvi', icon: <MapPin className="w-4 h-4" /> },
    { id: 'admin', label: 'Admin Panel', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <>
      {/* Top Desktop & Mobile Header */}
      <header className="sticky top-0 z-40 bg-[#FAF6F0]/90 backdrop-blur-md border-b border-[#E6DACB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            onClick={() => setActiveView('store')}
            className="flex items-center gap-3 text-left group cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#221712] text-[#E6B88A] flex items-center justify-center shadow-sm group-hover:bg-[#3B261D] transition-colors">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#221712] block leading-none">
                {shopName}
              </span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#8A6B56] font-medium">
                Artizan Qandolat • Farg‘ona, Marg‘ilon
              </span>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[#F2E9DE] p-1.5 rounded-full border border-[#E5D7C6]">
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-[#221712] text-[#FAF6F0] shadow-sm'
                      : 'text-[#5C4638] hover:text-[#221712] hover:bg-white/60'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Fulfillment Mini Pill (Desktop) */}
            <div className="hidden lg:flex items-center bg-[#F2E9DE] rounded-full p-1 border border-[#E5D7C6]">
              <button
                onClick={() => setFulfillment('delivery')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  fulfillment === 'delivery'
                    ? 'bg-white text-[#221712] shadow-xs'
                    : 'text-[#6D5647] hover:text-[#221712]'
                }`}
              >
                <Truck className="w-3.5 h-3.5 text-[#B46A41]" />
                Yetkazish
              </button>
              <button
                onClick={() => setFulfillment('pickup')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  fulfillment === 'pickup'
                    ? 'bg-white text-[#221712] shadow-xs'
                    : 'text-[#6D5647] hover:text-[#221712]'
                }`}
              >
                <Store className="w-3.5 h-3.5 text-[#526E48]" />
                Olib ketish
              </button>
            </div>

            {/* Mobile App / PWA Button */}
            <button
              onClick={onShowMobileGuide}
              title="Mobil ilova sifatida o‘rnatish"
              className="flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#DECDBA] bg-white/80 hover:bg-white text-xs font-semibold text-[#3B261D] transition-all cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[#B46A41]" />
              <span className="hidden sm:inline">Mobil ilova</span>
            </button>

            {/* Mobile Admin Shortcut */}
            <button
              onClick={() => setActiveView('admin')}
              className={`md:hidden p-2.5 rounded-full border transition-all cursor-pointer ${
                activeView === 'admin'
                  ? 'bg-[#221712] text-[#FAF6F0] border-[#221712]'
                  : 'bg-white border-[#DECDBA] text-[#3B261D]'
              }`}
              title="Admin Panel"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>

            {/* Cart Button */}
            <button
              onClick={onOpenCart}
              className="relative flex items-center gap-2.5 bg-[#221712] hover:bg-[#3B261D] text-[#FAF6F0] px-4 py-2.5 rounded-full text-sm font-semibold shadow-sm transition-all cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#E6B88A]" />
              <span className="hidden sm:inline">
                {cartCount > 0 ? formatPrice(cartTotal) : 'Savat'}
              </span>
              {cartCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#C88A5B] text-[#221712] text-xs font-bold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Native-Style Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#221712]/95 backdrop-blur-lg text-[#FAF6F0] border-t border-[#3B261D] px-2 py-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-4 gap-1">
          <button
            onClick={() => setActiveView('store')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
              activeView === 'store' ? 'text-[#E6B88A] bg-white/10' : 'text-[#C6B6A7]'
            }`}
          >
            <Store className="w-5 h-5 mb-0.5" />
            Do‘kon
          </button>
          <button
            onClick={() => setActiveView('discounts')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
              activeView === 'discounts' ? 'text-[#E6B88A] bg-white/10' : 'text-[#C6B6A7]'
            }`}
          >
            <Tag className="w-5 h-5 mb-0.5" />
            Aksiyalar
          </button>
          <button
            onClick={() => setActiveView('track')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
              activeView === 'track' ? 'text-[#E6B88A] bg-white/10' : 'text-[#C6B6A7]'
            }`}
          >
            <MapPin className="w-5 h-5 mb-0.5" />
            Kuzatuv
          </button>
          <button
            onClick={onOpenCart}
            className="relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium text-[#C6B6A7] hover:text-[#FAF6F0]"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5 mb-0.5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-[#C88A5B] text-[#221712] text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </div>
            Savat
          </button>
        </div>
      </nav>
    </>
  );
};
