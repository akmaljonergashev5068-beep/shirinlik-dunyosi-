import React from 'react';
import { ArrowRight, Clock, Sparkles, Store, Truck, ShieldCheck } from 'lucide-react';
import type { Branch, FulfillmentType } from '../types';

interface HeroSectionProps {
  fulfillment: FulfillmentType;
  setFulfillment: (type: FulfillmentType) => void;
  branches: Branch[];
  onExploreCatalog: () => void;
  onExploreDiscounts: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  fulfillment,
  setFulfillment,
  branches,
  onExploreCatalog,
  onExploreDiscounts,
}) => {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-6">
      <div className="relative overflow-hidden rounded-3xl bg-[#221712] text-[#FAF6F0] shadow-xl">
        <div className="grid lg:grid-cols-12 items-center">
          {/* Editorial Copy */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-14 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[#E6B88A] text-xs font-semibold tracking-wide mb-5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>YANGI QISHKI KOLLEKSIYA • CHEGIRMA -20% GACHA</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.06] tracking-tight text-[#FAF6F0]">
              Har bir lahzani{' '}
              <span className="italic text-[#E6B88A]">shohona ta’m</span> bilan bezang
            </h1>

            <p className="mt-4 sm:mt-5 text-sm sm:text-base text-[#D8CBBF] max-w-xl leading-relaxed">
              Belgiya shokoladi, Eron fistasi va fransuz sariyog‘idan qo‘lda tayyorlangan artizan
              tortlar hamda desertlar. Web va mobil ilovadan bir necha soniyada buyurtma bering.
            </p>

            {/* Primary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={onExploreCatalog}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#C88A5B] hover:bg-[#D59A6C] text-[#221712] font-semibold text-sm transition-all shadow-md cursor-pointer"
              >
                <span>Katalogni ko‘rish</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onExploreDiscounts}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-[#FAF6F0] font-semibold text-sm transition-all cursor-pointer"
              >
                <span>Aksiyalar va Promo kodlar</span>
              </button>
            </div>

            {/* Trust indicators */}
            <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-3 gap-4 text-xs">
              <div className="flex items-center gap-2 text-[#D8CBBF]">
                <Clock className="w-4 h-4 text-[#E6B88A] shrink-0" />
                <span>45 daqiqada yetkazish</span>
              </div>
              <div className="flex items-center gap-2 text-[#D8CBBF]">
                <ShieldCheck className="w-4 h-4 text-[#E6B88A] shrink-0" />
                <span>Payme • Click • Karta</span>
              </div>
              <div className="flex items-center gap-2 text-[#D8CBBF]">
                <Store className="w-4 h-4 text-[#E6B88A] shrink-0" />
                <span>{branches.length} ta filialdan olib ketish</span>
              </div>
            </div>
          </div>

          {/* Hero Photography */}
          <div className="lg:col-span-5 relative h-64 sm:h-80 lg:h-full min-h-[340px]">
            <img
              src="/images/hero-cake.jpg"
              alt="Shirinlik Dunyosi artizan torti"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#221712] via-[#221712]/35 to-transparent" />
            <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 bg-[#FAF6F0]/95 backdrop-blur-md text-[#221712] px-4 py-3 rounded-2xl shadow-lg max-w-[240px]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#B46A41]">
                Farg‘ona • Marg‘ilon
              </p>
              <p className="font-display text-lg font-bold leading-tight mt-0.5">
                Buyurtma asosida yangi
              </p>
              <p className="text-xs text-[#6D5647] mt-0.5">
                Yetkazib berish va olib ketish
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Fulfillment Selector Strip (Delivery vs Pickup) */}
      <div className="mt-5 grid sm:grid-cols-2 gap-3">
        <button
          onClick={() => setFulfillment('delivery')}
          className={`flex items-center justify-between p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            fulfillment === 'delivery'
              ? 'bg-white border-[#B46A41] ring-2 ring-[#B46A41]/20 shadow-sm'
              : 'bg-white/70 border-[#E5D7C6] hover:bg-white'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                fulfillment === 'delivery'
                  ? 'bg-[#B46A41] text-white'
                  : 'bg-[#F2E9DE] text-[#6D5647]'
              }`}
            >
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-[#221712] flex items-center gap-2">
                <span>Kuryer orqali yetkazib berish</span>
                {fulfillment === 'delivery' && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#B46A41]/15 text-[#B46A41] font-bold">
                    Tanlandi
                  </span>
                )}
              </div>
              <p className="text-xs text-[#786151] mt-0.5">
                45–60 daqiqada eshigingizgacha • 400 000 so‘mdan bepul
              </p>
            </div>
          </div>
        </button>

        <button
          onClick={() => setFulfillment('pickup')}
          className={`flex items-center justify-between p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            fulfillment === 'pickup'
              ? 'bg-white border-[#526E48] ring-2 ring-[#526E48]/20 shadow-sm'
              : 'bg-white/70 border-[#E5D7C6] hover:bg-white'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                fulfillment === 'pickup'
                  ? 'bg-[#526E48] text-white'
                  : 'bg-[#F2E9DE] text-[#6D5647]'
              }`}
            >
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-[#221712] flex items-center gap-2">
                <span>Do‘kondan o‘zi olib ketish</span>
                {fulfillment === 'pickup' && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#526E48]/15 text-[#526E48] font-bold">
                    Tanlandi
                  </span>
                )}
              </div>
              <p className="text-xs text-[#786151] mt-0.5">
                20 daqiqada tayyor • Yetkazish to‘lovi 0 so‘m • {branches.length} ta filial
              </p>
            </div>
          </div>
        </button>
      </div>
    </section>
  );
};
