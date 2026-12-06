import React, { useState } from 'react';
import {
  X,
  Truck,
  Store,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import type { Branch, CartItem, FulfillmentType, Order, PaymentMethod } from '../types';
import { createOrder, formatPrice } from '../api';

interface CheckoutPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  fulfillment: FulfillmentType;
  setFulfillment: (type: FulfillmentType) => void;
  branches: Branch[];
  appliedPromo: { code: string; discountAmount: number } | null;
  onOrderSuccess: (order: Order) => void;
}

export const CheckoutPaymentModal: React.FC<CheckoutPaymentModalProps> = ({
  isOpen,
  onClose,
  items,
  fulfillment,
  setFulfillment,
  branches,
  appliedPromo,
  onOrderSuccess,
}) => {
  const [step, setStep] = useState<'details' | 'payment'>('details');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+998 ');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [branchId, setBranchId] = useState<number>(branches[0]?.id || 1);
  const [scheduledTime, setScheduledTime] = useState('Tez orada (45–60 daq)');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('payme');
  const [cardNumber, setCardNumber] = useState('8600 ');
  const [cardExpiry, setCardExpiry] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discountAmount = appliedPromo ? Math.min(subtotal, appliedPromo.discountAmount) : 0;
  const afterDiscount = subtotal - discountAmount;
  const deliveryFee = fulfillment === 'delivery' ? (afterDiscount >= 400000 ? 0 : 25000) : 0;
  const total = afterDiscount + deliveryFee;

  const formatCardInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!customerName.trim() || customerPhone.trim().length < 9) {
      setError('Ismingiz va telefon raqamingizni to‘liq kiriting');
      return;
    }
    if (fulfillment === 'delivery' && !deliveryAddress.trim()) {
      setError('Yetkazib berish manzilini kiriting');
      return;
    }
    setStep('payment');
  };

  const handleSubmitOrder = async () => {
    setError(null);
    if (paymentMethod === 'card' && cardNumber.replace(/\s/g, '').length < 16) {
      setError('16 xonali karta raqamini to‘liq kiriting');
      return;
    }
    setSubmitting(true);
    try {
      const { order } = await createOrder({
        customer_name: customerName,
        customer_phone: customerPhone,
        fulfillment_type: fulfillment,
        delivery_address: fulfillment === 'delivery' ? deliveryAddress : undefined,
        delivery_note: deliveryNote,
        branch_id: fulfillment === 'pickup' ? branchId : undefined,
        scheduled_time: scheduledTime,
        payment_method: paymentMethod,
        promo_code: appliedPromo?.code || null,
        items: items.map((i) => ({
          productId: i.product.id,
          weightLabel: i.weightLabel,
          quantity: i.quantity,
          inscription: i.inscription,
        })),
      });
      onOrderSuccess(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Buyurtmani saqlashda xatolik');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#221712]/65 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-[#FAF6F0] w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col animate-fade-in">
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#E5D7C6] flex items-center justify-between">
          <div className="flex items-center gap-3">
            {step === 'payment' && (
              <button
                onClick={() => setStep('details')}
                className="p-2 rounded-full bg-[#F4EDE4] hover:bg-[#E8DDD0] text-[#221712] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B46A41]">
                {step === 'details' ? '1-qadam • Yetkazish ma’lumotlari' : '2-qadam • Onlayn to‘lov'}
              </span>
              <h3 className="font-display text-2xl font-bold text-[#221712] leading-tight">
                {step === 'details' ? 'Buyurtmani rasmiylashtirish' : 'To‘lov usulini tanlang'}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F4EDE4] hover:bg-[#E8DDD0] flex items-center justify-center text-[#221712] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3.5 rounded-2xl bg-[#8E2E46]/10 border border-[#8E2E46]/30 text-[#8E2E46] text-xs font-semibold">
              {error}
            </div>
          )}

          {step === 'details' ? (
            <form id="checkout-details-form" onSubmit={handleContinueToPayment} className="space-y-4">
              {/* Fulfillment Switch */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFulfillment('delivery')}
                  className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                    fulfillment === 'delivery'
                      ? 'bg-[#221712] text-[#FAF6F0] border-[#221712]'
                      : 'bg-white text-[#221712] border-[#E2D4C3]'
                  }`}
                >
                  <Truck className="w-5 h-5 text-[#E6B88A]" />
                  <div>
                    <div className="text-xs font-bold">Yetkazib berish</div>
                    <div className="text-[11px] opacity-80">Kuryer eshikkacha</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillment('pickup')}
                  className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                    fulfillment === 'pickup'
                      ? 'bg-[#221712] text-[#FAF6F0] border-[#221712]'
                      : 'bg-white text-[#221712] border-[#E2D4C3]'
                  }`}
                >
                  <Store className="w-5 h-5 text-[#E6B88A]" />
                  <div>
                    <div className="text-xs font-bold">Olib ketish</div>
                    <div className="text-[11px] opacity-80">Do‘kon filialidan</div>
                  </div>
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4638] mb-1.5">Ismingiz *</label>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Masalan: Dilshodbek"
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-[#E2D4C3] text-sm focus:outline-none focus:border-[#B46A41]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4638] mb-1.5">Telefon raqam *</label>
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-[#E2D4C3] text-sm focus:outline-none focus:border-[#B46A41]"
                  />
                </div>
              </div>

              {fulfillment === 'delivery' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#5C4638] mb-1.5">
                    Yetkazib berish manzili *
                  </label>
                  <input
                    required
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Tuman, ko‘cha, uy va xonadon raqami"
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-[#E2D4C3] text-sm focus:outline-none focus:border-[#B46A41]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[#5C4638] mb-2">
                    Olib ketish filialini tanlang *
                  </label>
                  <div className="space-y-2">
                    {branches.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBranchId(b.id)}
                        className={`w-full p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          branchId === b.id
                            ? 'bg-white border-[#526E48] ring-2 ring-[#526E48]/20'
                            : 'bg-white/70 border-[#E2D4C3]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm text-[#221712]">{b.name}</span>
                          <span className="text-[11px] font-bold text-[#526E48]">
                            ~{b.pickup_minutes} daq tayyor
                          </span>
                        </div>
                        <p className="text-xs text-[#786151] mt-0.5">
                          {b.address} • {b.hours}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4638] mb-1.5">Vaqtni tanlang</label>
                  <select
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-[#E2D4C3] text-sm focus:outline-none focus:border-[#B46A41]"
                  >
                    <option>Tez orada (45–60 daq)</option>
                    <option>Bugun, 18:00 – 19:00</option>
                    <option>Bugun, 20:00 – 21:00</option>
                    <option>Ertaga, 10:00 – 12:00</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4638] mb-1.5">
                    Qo‘shimcha izoh
                  </label>
                  <input
                    type="text"
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    placeholder="Masalan: Domofon 14, qo‘ng‘iroq qiling"
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-[#E2D4C3] text-sm focus:outline-none focus:border-[#B46A41]"
                  />
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Summary banner */}
              <div className="bg-[#221712] text-[#FAF6F0] rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#D8CBBF]">To‘lanadigan summa</p>
                  <p className="text-2xl font-bold text-[#E6B88A] mt-0.5">{formatPrice(total)}</p>
                </div>
                <div className="text-right text-xs text-[#D8CBBF]">
                  <p>{fulfillment === 'delivery' ? 'Yetkazib berish' : 'Olib ketish'}</p>
                  <p className="font-semibold text-white">{scheduledTime}</p>
                </div>
              </div>

              {/* Payment Methods */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    id: 'payme' as PaymentMethod,
                    name: 'Payme',
                    desc: '1 bosishda onlayn to‘lov',
                    icon: <Smartphone className="w-5 h-5 text-[#14B8A6]" />,
                  },
                  {
                    id: 'click' as PaymentMethod,
                    name: 'Click Evolution',
                    desc: 'Click hamyon va karta',
                    icon: <Smartphone className="w-5 h-5 text-[#2563EB]" />,
                  },
                  {
                    id: 'card' as PaymentMethod,
                    name: 'Uzcard / Humo / Visa',
                    desc: 'Karta raqami orqali',
                    icon: <CreditCard className="w-5 h-5 text-[#B46A41]" />,
                  },
                  {
                    id: 'cash' as PaymentMethod,
                    name: 'Qabul qilishda',
                    desc: 'Naqd yoki terminal',
                    icon: <Banknote className="w-5 h-5 text-[#526E48]" />,
                  },
                ].map((m) => {
                  const selected = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-white border-[#B46A41] ring-2 ring-[#B46A41]/25 shadow-sm'
                          : 'bg-white/70 border-[#E2D4C3] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        {m.icon}
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#B46A41]" />}
                      </div>
                      <div className="font-bold text-sm text-[#221712]">{m.name}</div>
                      <div className="text-[11px] text-[#786151]">{m.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Card Entry when Uzcard/Humo/Visa selected */}
              {paymentMethod === 'card' && (
                <div className="bg-white rounded-2xl p-4 border border-[#E2D4C3] space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5C4638] mb-1">
                      Karta raqami (Uzcard / Humo / Visa)
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                      placeholder="8600 0000 0000 0000"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm font-mono tracking-wider focus:outline-none focus:border-[#B46A41]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#5C4638] mb-1">Amal qilish muddati</label>
                      <input
                        type="text"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="12/28"
                        className="w-full px-4 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E2D4C3] text-sm font-mono focus:outline-none focus:border-[#B46A41]"
                      />
                    </div>
                    <div className="flex items-end">
                      <div className="w-full px-3 py-2.5 rounded-xl bg-[#526E48]/10 text-[#526E48] text-xs font-semibold flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        SSL Himoyalangan
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {(paymentMethod === 'payme' || paymentMethod === 'click') && (
                <div className="bg-white rounded-2xl p-4 border border-[#E2D4C3] flex items-center gap-3 text-xs text-[#5C4638]">
                  <ShieldCheck className="w-5 h-5 text-[#526E48] shrink-0" />
                  <span>
                    Buyurtmani tasdiqlaganingizdan so‘ng <strong>{paymentMethod.toUpperCase()}</strong>{' '}
                    orqali to‘lov avtomatik tasdiqlanadi va buyurtmangiz darhol oshxonaga uzatiladi.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 bg-white border-t border-[#E5D7C6] flex items-center justify-between gap-4">
          {step === 'details' ? (
            <>
              <div>
                <span className="text-xs text-[#786151] block">Jami</span>
                <span className="text-lg font-bold text-[#221712]">{formatPrice(total)}</span>
              </div>
              <button
                type="submit"
                form="checkout-details-form"
                className="px-7 py-3.5 rounded-full bg-[#221712] hover:bg-[#B46A41] text-[#FAF6F0] font-semibold text-sm transition-colors cursor-pointer"
              >
                To‘lovga o‘tish
              </button>
            </>
          ) : (
            <button
              disabled={submitting}
              onClick={handleSubmitOrder}
              className="w-full py-3.5 px-6 rounded-full bg-[#221712] hover:bg-[#B46A41] disabled:opacity-60 text-[#FAF6F0] font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-md cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>To‘lov amalga oshirilmoqda...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#E6B88A]" />
                  <span>
                    {paymentMethod === 'cash'
                      ? `Buyurtmani tasdiqlash • ${formatPrice(total)}`
                      : `Onlayn to‘lash • ${formatPrice(total)}`}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
