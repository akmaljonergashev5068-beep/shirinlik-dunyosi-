import React, { useEffect, useState } from 'react';
import {
  Search,
  CheckCircle2,
  ChefHat,
  PackageCheck,
  Truck,
  Store,
  Clock,
  RefreshCw,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import type { Order, OrderStatus } from '../types';
import { formatPrice, payOrderOnline, trackOrder } from '../api';

interface OrderTrackingViewProps {
  initialOrder: Order | null;
  recentOrderCodes: string[];
}

const DELIVERY_STEPS: Array<{ status: OrderStatus; title: string; icon: React.ReactNode }> = [
  { status: 'received', title: 'Qabul qilindi', icon: <CheckCircle2 className="w-4 h-4" /> },
  { status: 'preparing', title: 'Tayyorlanmoqda', icon: <Clock className="w-4 h-4" /> },
  { status: 'baking_decorating', title: 'Bezatilmoqda', icon: <ChefHat className="w-4 h-4" /> },
  { status: 'ready', title: 'Qadoqlandi', icon: <PackageCheck className="w-4 h-4" /> },
  { status: 'out_for_delivery', title: 'Kuryer yo‘lda', icon: <Truck className="w-4 h-4" /> },
  { status: 'completed', title: 'Topshirildi', icon: <Sparkles className="w-4 h-4" /> },
];

const PICKUP_STEPS: Array<{ status: OrderStatus; title: string; icon: React.ReactNode }> = [
  { status: 'received', title: 'Qabul qilindi', icon: <CheckCircle2 className="w-4 h-4" /> },
  { status: 'preparing', title: 'Tayyorlanmoqda', icon: <Clock className="w-4 h-4" /> },
  { status: 'baking_decorating', title: 'Bezatilmoqda', icon: <ChefHat className="w-4 h-4" /> },
  { status: 'ready', title: 'Olib ketishga tayyor', icon: <Store className="w-4 h-4" /> },
  { status: 'completed', title: 'Topshirildi', icon: <Sparkles className="w-4 h-4" /> },
];

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  initialOrder,
  recentOrderCodes,
}) => {
  const [searchCode, setSearchCode] = useState(initialOrder?.order_code || '');
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const loadOrder = async (code: string) => {
    if (!code.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await trackOrder(code.trim());
      setOrder(res.order);
      setSearchCode(res.order.order_code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Buyurtma topilmadi');
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrder) {
      setOrder(initialOrder);
      setSearchCode(initialOrder.order_code);
    } else if (recentOrderCodes.length > 0) {
      loadOrder(recentOrderCodes[0]);
    }
  }, [initialOrder]);

  const handlePayNow = async () => {
    if (!order) return;
    setPaying(true);
    try {
      const res = await payOrderOnline(order.order_code, 'payme');
      setOrder(res.order);
    } finally {
      setPaying(false);
    }
  };

  const steps = order?.fulfillment_type === 'pickup' ? PICKUP_STEPS : DELIVERY_STEPS;
  const currentIdx = order ? steps.findIndex((s) => s.status === order.status) : -1;

  const sampleCodes = Array.from(new Set(recentOrderCodes)).slice(0, 5);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      {/* Search Card */}
      <div className="bg-white rounded-3xl border border-[#EADFD2] p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#B46A41]">
              Jonli Buyurtma Kuzatuvi
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#221712] mt-1">
              Buyurtmangiz qayerda ekanini ko‘ring
            </h2>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadOrder(searchCode);
            }}
            className="flex gap-2 w-full md:w-auto"
          >
            <div className="relative flex-1 md:w-56">
              <Search className="w-4 h-4 text-[#8A6B56] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
                placeholder="SD-1001"
                className="w-full pl-10 pr-4 py-3 rounded-full bg-[#FAF6F0] border border-[#E2D4C3] text-sm font-bold uppercase text-[#221712] focus:outline-none focus:border-[#B46A41]"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-full bg-[#221712] hover:bg-[#B46A41] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Tekshirish
            </button>
          </form>
        </div>

        {/* Quick Order Pills */}
        {sampleCodes.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#786151]">So‘nggi buyurtmalaringiz:</span>
            {sampleCodes.map((code) => (
              <button
                key={code}
                onClick={() => loadOrder(code)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  order?.order_code === code
                    ? 'bg-[#221712] text-[#E6B88A]'
                    : 'bg-[#F4EDE4] text-[#5C4638] hover:bg-[#E8DDD0]'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-xs text-[#786151]">
            Hozircha faol buyurtmalar yo‘q. Buyurtma berganingizdan so‘ng buyurtma kodi shu yerda paydo bo‘ladi.
          </p>
        )}
      </div>

      {error && (
        <div className="bg-white rounded-3xl border border-[#8E2E46]/30 p-8 text-center text-[#8E2E46] font-semibold">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white rounded-3xl border border-[#EADFD2] p-6 sm:p-8 shadow-sm space-y-7">
          {/* Top Order Summary */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#F1E7DB]">
            <div>
              <div className="flex items-center gap-3">
                <span className="font-display text-3xl font-bold text-[#221712]">
                  {order.order_code}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    order.fulfillment_type === 'delivery'
                      ? 'bg-[#B46A41]/15 text-[#B46A41]'
                      : 'bg-[#526E48]/15 text-[#526E48]'
                  }`}
                >
                  {order.fulfillment_type === 'delivery' ? 'Kuryer yetkazish' : 'Do‘kondan olib ketish'}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    order.payment_status === 'paid'
                      ? 'bg-[#526E48]/15 text-[#526E48]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {order.payment_status === 'paid' ? 'To‘langan' : 'To‘lov kutilmoqda'}
                </span>
              </div>
              <p className="text-sm text-[#6D5647] mt-1.5">
                Mijoz: <strong className="text-[#221712]">{order.customer_name}</strong> ({order.customer_phone}) •{' '}
                {order.scheduled_time}
              </p>
              {order.fulfillment_type === 'delivery' ? (
                <p className="text-xs text-[#786151] mt-1">Manzil: {order.delivery_address}</p>
              ) : (
                order.branch && (
                  <p className="text-xs text-[#526E48] font-medium mt-1">
                    Filial: {order.branch.name} — {order.branch.address} ({order.branch.hours})
                  </p>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              {order.payment_status === 'pending' && (
                <button
                  disabled={paying}
                  onClick={handlePayNow}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#14B8A6] hover:bg-[#0D9488] text-white text-xs font-bold cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  {paying ? 'To‘lanmoqda...' : 'Payme orqali to‘lash'}
                </button>
              )}
              <button
                onClick={() => loadOrder(order.order_code)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4EDE4] hover:bg-[#E8DDD0] text-[#221712] text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Yangilash
              </button>
            </div>
          </div>

          {/* Visual Stepper */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#786151] mb-4">
              Tayyorlanish va yetkazish bosqichlari
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {steps.map((step, idx) => {
                const completed = currentIdx >= idx;
                const active = currentIdx === idx;
                return (
                  <div
                    key={step.status}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      active
                        ? 'bg-[#221712] text-[#FAF6F0] border-[#221712] shadow-md'
                        : completed
                        ? 'bg-[#526E48]/10 text-[#221712] border-[#526E48]/30'
                        : 'bg-[#FAF6F0] text-[#9D8573] border-[#EADFD2]'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 ${
                        active
                          ? 'bg-[#C88A5B] text-[#221712]'
                          : completed
                          ? 'bg-[#526E48] text-white'
                          : 'bg-[#EFE5D8] text-[#9D8573]'
                      }`}
                    >
                      {step.icon}
                    </div>
                    <p className="text-xs font-bold leading-snug">{step.title}</p>
                    {active && (
                      <span className="inline-block mt-1 text-[10px] text-[#E6B88A] font-semibold">
                        Hozirgi holat
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Two-column Timeline + Receipt */}
          <div className="grid md:grid-cols-2 gap-6 pt-2">
            {/* History Log */}
            <div className="bg-[#FAF6F0] rounded-2xl p-5 border border-[#EADFD2]">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#786151] mb-3.5">
                Harakatlar tarixi
              </h4>
              <div className="space-y-3">
                {order.status_history.map((entry, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <span className="w-2 h-2 rounded-full bg-[#B46A41] mt-1.5 shrink-0" />
                    <div className="flex-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#221712]">{entry.label}</span>
                      <span className="text-[#786151] font-mono">{entry.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Items & Receipt */}
            <div className="bg-[#FAF6F0] rounded-2xl p-5 border border-[#EADFD2] space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#786151]">
                Buyurtma tarkibi va chek
              </h4>
              <div className="space-y-2.5">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    <img src={item.image} alt={item.name} className="w-11 h-11 rounded-lg object-cover" />
                    <div className="flex-1">
                      <p className="font-semibold text-[#221712]">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-[#786151]">{item.weightLabel}</p>
                    </div>
                    <span className="font-bold text-[#221712]">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E2D4C3] space-y-1 text-xs">
                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-[#526E48] font-semibold">
                    <span>Chegirma ({order.promo_code})</span>
                    <span>-{formatPrice(order.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#6D5647]">
                  <span>To‘lov usuli</span>
                  <span className="uppercase font-semibold">
                    {order.payment_method} {order.payment_ref ? `(${order.payment_ref})` : ''}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#221712] pt-1">
                  <span>Jami</span>
                  <span>{formatPrice(order.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
