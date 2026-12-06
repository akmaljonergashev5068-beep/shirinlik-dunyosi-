import React, { useState } from 'react';
import { Tag, Copy, Check, Sparkles, Plus } from 'lucide-react';
import type { Product, Promo } from '../types';
import { formatPrice } from '../api';

interface DiscountsViewProps {
  promos: Promo[];
  products: Product[];
  onApplyPromoCode: (code: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const DiscountsView: React.FC<DiscountsViewProps> = ({
  promos,
  products,
  onApplyPromoCode,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const discountedProducts = products.filter((p) => p.discount_percent > 0);

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    onApplyPromoCode(code);
    setTimeout(() => setCopiedCode(null), 2200);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10 animate-fade-in">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#221712] via-[#3B261D] to-[#562B28] text-[#FAF6F0] rounded-3xl p-7 sm:p-10 shadow-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#E6B88A] text-xs font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>CHEGIRMALAR VA MAXSUS AKSIYALAR</span>
        </div>
        <h2 className="font-display text-3xl sm:text-5xl font-semibold">
          Bayramona Promo Kodlar va Maxsus Narxlar
        </h2>
        <p className="text-sm sm:text-base text-[#D8CBBF] mt-2 max-w-2xl">
          Promo kodni bir bosish bilan savatchangizga qo‘llang yoki chegirmadagi shirinliklardan
          foydalaning.
        </p>

        {/* Promo Cards */}
        <div className="mt-7 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {promos.map((promo) => {
            const copied = copiedCode === promo.code;
            return (
              <div
                key={promo.id}
                className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#C88A5B] text-[#221712] text-xs font-extrabold tracking-wider">
                      {promo.code}
                    </span>
                    <span className="text-xs font-bold text-[#E6B88A]">
                      {promo.discount_type === 'percent'
                        ? `-${promo.discount_value}%`
                        : `-${formatPrice(promo.discount_value)}`}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-white mt-3">
                    {promo.title}
                  </h3>
                  <p className="text-xs text-[#D8CBBF] mt-1">{promo.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] text-[#C6B6A7]">
                    Amal qiladi: {promo.expires_at} gacha
                  </span>
                  <button
                    onClick={() => handleCopy(promo.code)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#221712] text-xs font-bold hover:bg-[#E6B88A] transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#526E48]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Qo‘llandi!' : 'Nusxalash'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Discounted Products */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8E2E46] mb-1">
          <Tag className="w-4 h-4" />
          <span>Chegirmadagi Mahsulotlar</span>
        </div>
        <h3 className="font-display text-3xl font-semibold text-[#221712] mb-6">
          Bugungi Maxsus Takliflar ({discountedProducts.length})
        </h3>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {discountedProducts.map((product) => (
            <div
              key={product.id}
              className="bg-white rounded-3xl border border-[#EADFD2] overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <div
                onClick={() => onSelectProduct(product)}
                className="relative aspect-[4/3] cursor-pointer overflow-hidden"
              >
                <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-[#8E2E46] text-white text-xs font-bold">
                  -{product.discount_percent}% Chegirma
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-display text-2xl font-semibold text-[#221712]">
                    {product.name}
                  </h4>
                  <p className="text-sm text-[#6D5647] mt-1">{product.subtitle}</p>
                </div>
                <div className="mt-4 pt-4 border-t border-[#F1E7DB] flex items-center justify-between">
                  <div>
                    <span className="block text-xs text-[#9D8573] line-through">
                      {formatPrice(product.price)}
                    </span>
                    <span className="text-lg font-bold text-[#8E2E46]">
                      {formatPrice(product.final_price)}
                    </span>
                  </div>
                  <button
                    onClick={() => onQuickAdd(product)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#221712] hover:bg-[#8E2E46] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Savatga
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
