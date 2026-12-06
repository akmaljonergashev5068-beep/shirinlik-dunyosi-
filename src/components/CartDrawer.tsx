import React, { useState } from 'react';
import {
  X,
  Trash2,
  Minus,
  Plus,
  Truck,
  Store,
  Tag,
  CheckCircle2,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import type { CartItem, FulfillmentType, Promo } from '../types';
import { formatPrice, validatePromo } from '../api';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  fulfillment: FulfillmentType;
  setFulfillment: (type: FulfillmentType) => void;
  promos: Promo[];
  appliedPromo: { code: string; discountAmount: number } | null;
  setAppliedPromo: (promo: { code: string; discountAmount: number } | null) => void;
  onProceedCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  fulfillment,
  setFulfillment,
  promos,
  appliedPromo,
  setAppliedPromo,
  onProceedCheckout,
}) => {
  const [promoInput, setPromoInput] = useState(appliedPromo?.code || '');
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [checkingPromo, setCheckingPromo] = useState(false);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discountAmount = appliedPromo ? Math.min(subtotal, appliedPromo.discountAmount) : 0;
  const afterDiscount = subtotal - discountAmount;
  const deliveryFee = fulfillment === 'delivery' ? (afterDiscount >= 400000 || items.length === 0 ? 0 : 25000) : 0;
  const total = afterDiscount + deliveryFee;
  const freeDeliveryRemaining = Math.max(0, 400000 - afterDiscount);

  const handleApplyPromo = async (codeOverride?: string) => {
    const code = (codeOverride ?? promoInput).trim().toUpperCase();
    if (!code) return;
    setPromoInput(code);
    setCheckingPromo(true);
    setPromoMsg(null);
    try {
      const res = await validatePromo(code, subtotal);
      if (res.valid && res.discountAmount !== undefined) {
        setAppliedPromo({ code, discountAmount: res.discountAmount });
        setPromoMsg({ ok: true, text: `${code} qo‘llandi (-${formatPrice(res.discountAmount)})` });
      } else {
        setAppliedPromo(null);
        setPromoMsg({ ok: false, text: res.message || 'Promo kod yaroqsiz' });
      }
    } catch {
      setPromoMsg({ ok: false, text: 'Promo kodni tekshirib bo‘lmadi' });
    } finally {
      setCheckingPromo(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#221712]/55 backdrop-blur-xs">
      <div className="w-full max-w-md bg-[#FAF6F0] h-full flex flex-col shadow-2xl animate-fade-in">
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#E5D7C6] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#B46A41]" />
            <h3 className="font-display text-2xl font-bold text-[#221712]">Savatcha</h3>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F2E9DE] text-[#5C4638]">
              {items.reduce((s, i) => s + i.quantity, 0)} ta
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F4EDE4] hover:bg-[#E8DDD0] flex items-center justify-center text-[#221712] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Delivery vs Pickup Switch */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#EFE5D8] border border-[#E2D4C3]">
            <button
              onClick={() => setFulfillment('delivery')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                fulfillment === 'delivery'
                  ? 'bg-[#221712] text-[#FAF6F0] shadow-xs'
                  : 'text-[#5C4638]'
              }`}
            >
              <Truck className="w-4 h-4" />
              Yetkazib berish
            </button>
            <button
              onClick={() => setFulfillment('pickup')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                fulfillment === 'pickup'
                  ? 'bg-[#221712] text-[#FAF6F0] shadow-xs'
                  : 'text-[#5C4638]'
              }`}
            >
              <Store className="w-4 h-4" />
              O‘zi olib ketish
            </button>
          </div>

          {/* Free delivery progress */}
          {fulfillment === 'delivery' && items.length > 0 && (
            <div className="bg-white rounded-2xl p-3.5 border border-[#EADFD2]">
              {freeDeliveryRemaining > 0 ? (
                <p className="text-xs text-[#5C4638]">
                  Bepul yetkazib berish uchun yana{' '}
                  <span className="font-bold text-[#B46A41]">{formatPrice(freeDeliveryRemaining)}</span>{' '}
                  lik mahsulot qo‘shing
                </p>
              ) : (
                <p className="text-xs font-semibold text-[#526E48] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Tabriklaymiz! Yetkazib berish siz uchun mutlaqo bepul.
                </p>
              )}
              <div className="mt-2 h-1.5 w-full rounded-full bg-[#F2E9DE] overflow-hidden">
                <div
                  className="h-full bg-[#B46A41] transition-all duration-300"
                  style={{ width: `${Math.min(100, (afterDiscount / 400000) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Items */}
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#EFE5D8] flex items-center justify-center text-[#B46A41] mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="font-display text-2xl font-semibold text-[#221712]">Savatchangiz bo‘sh</p>
              <p className="text-sm text-[#786151] mt-1">
                Katalogdan sevimli tort va shirinliklaringizni tanlang.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="bg-white rounded-2xl p-3.5 border border-[#EADFD2] flex gap-3.5 items-center"
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-20 h-20 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-sm text-[#221712] truncate">
                        {item.product.name}
                      </h4>
                      <button
                        onClick={() => onRemoveItem(item.key)}
                        className="text-[#9D8573] hover:text-[#8E2E46] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#786151]">{item.weightLabel}</p>
                    {item.inscription && (
                      <p className="text-[11px] text-[#B46A41] mt-0.5 truncate">
                        Yozuv: “{item.inscription}”
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-sm font-bold text-[#221712]">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                      <div className="flex items-center gap-1.5 bg-[#F4EDE4] rounded-full p-0.5">
                        <button
                          onClick={() => onUpdateQty(item.key, -1)}
                          className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-[#221712] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                        <button
                          onClick={() => onUpdateQty(item.key, 1)}
                          className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-[#221712] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Promo Code */}
          {items.length > 0 && (
            <div className="bg-white rounded-2xl p-4 border border-[#EADFD2] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#786151]">
                <Tag className="w-3.5 h-3.5 text-[#B46A41]" />
                <span>Promo kod bormi?</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="SHIRIN15"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm font-semibold uppercase text-[#221712] focus:outline-none focus:border-[#B46A41]"
                />
                <button
                  disabled={checkingPromo}
                  onClick={() => handleApplyPromo()}
                  className="px-4 py-2.5 rounded-xl bg-[#221712] hover:bg-[#3B261D] text-white text-xs font-bold cursor-pointer"
                >
                  {checkingPromo ? '...' : 'Qo‘llash'}
                </button>
              </div>
              {promoMsg && (
                <p className={`text-xs font-medium ${promoMsg.ok ? 'text-[#526E48]' : 'text-[#8E2E46]'}`}>
                  {promoMsg.text}
                </p>
              )}
              {promos.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {promos.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleApplyPromo(p.code)}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F4EDE4] hover:bg-[#E8DDD0] text-[#5C4638] cursor-pointer"
                    >
                      {p.code} ({p.discount_type === 'percent' ? `-${p.discount_value}%` : `-${formatPrice(p.discount_value)}`})
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="p-5 bg-white border-t border-[#E5D7C6] space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6D5647]">
                <span>Mahsulotlar</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#526E48] font-medium">
                  <span>Chegirma ({appliedPromo?.code})</span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6D5647]">
                <span>{fulfillment === 'delivery' ? 'Yetkazib berish' : 'Do‘kondan olib ketish'}</span>
                <span>{deliveryFee === 0 ? 'Bepul' : formatPrice(deliveryFee)}</span>
              </div>
              <div className="pt-2 border-t border-[#F1E7DB] flex justify-between text-base font-bold text-[#221712]">
                <span>Jami to‘lov</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            <button
              onClick={onProceedCheckout}
              className="w-full py-3.5 px-6 rounded-full bg-[#221712] hover:bg-[#B46A41] text-[#FAF6F0] font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-md cursor-pointer"
            >
              <span>Rasmiylashtirish va To‘lov</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
