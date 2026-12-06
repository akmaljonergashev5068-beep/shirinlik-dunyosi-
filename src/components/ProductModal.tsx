import React, { useState } from 'react';
import { X, Star, Clock, Minus, Plus, PenLine, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { formatPrice } from '../api';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, weightLabel: string, unitPrice: number, quantity: number, inscription?: string) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({ product, onClose, onAddToCart }) => {
  const [selectedWeightIdx, setSelectedWeightIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [inscription, setInscription] = useState('');

  if (!product) return null;

  const weightOption = product.weight_options[selectedWeightIdx] || product.weight_options[0] || {
    label: 'Standart',
    multiplier: 1,
  };
  const unitPrice = Math.round(product.final_price * weightOption.multiplier);
  const totalPrice = unitPrice * quantity;

  const handleAdd = () => {
    onAddToCart(product, weightOption.label, unitPrice, quantity, inscription.trim() || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#221712]/60 backdrop-blur-xs p-0 sm:p-4 animate-fade-in">
      <div className="bg-[#FAF6F0] w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
        {/* Top Image */}
        <div className="relative h-60 sm:h-72 bg-[#E8DDD0] shrink-0">
          <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#221712] flex items-center justify-center shadow-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {product.discount_percent > 0 && (
            <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#8E2E46] text-white text-xs font-bold shadow">
              -{product.discount_percent}% Chegirma
            </span>
          )}
        </div>

        {/* Scrollable Details */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div>
            <div className="flex items-center gap-3 text-xs font-semibold text-[#8A6B56]">
              <span className="inline-flex items-center gap-1 text-[#221712]">
                <Star className="w-4 h-4 fill-[#C88A5B] text-[#C88A5B]" />
                {product.rating.toFixed(2)} ({product.reviews_count} ta sharh)
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#B46A41]" />
                {product.prep_minutes} daqiqada tayyor
              </span>
            </div>
            <h3 className="font-display text-3xl font-bold text-[#221712] mt-1.5">{product.name}</h3>
            <p className="text-sm text-[#5C4638] mt-2 leading-relaxed">{product.description}</p>
          </div>

          {/* Weight / Size Options */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#786151] mb-2.5">
              Hajm / Vaznni tanlang
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {product.weight_options.map((opt, idx) => {
                const optPrice = Math.round(product.final_price * opt.multiplier);
                const active = idx === selectedWeightIdx;
                return (
                  <button
                    key={opt.label}
                    onClick={() => setSelectedWeightIdx(idx)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#221712] text-[#FAF6F0] border-[#221712] shadow-sm'
                        : 'bg-white text-[#221712] border-[#E2D4C3] hover:border-[#B46A41]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className={`text-sm font-bold mt-0.5 ${active ? 'text-[#E6B88A]' : 'text-[#B46A41]'}`}>
                      {formatPrice(optPrice)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Cake Inscription */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#786151] mb-2">
              <PenLine className="w-3.5 h-3.5 text-[#B46A41]" />
              <span>Tabrik yozuvi yoki izoh (ixtiyoriy)</span>
            </label>
            <input
              type="text"
              maxLength={100}
              value={inscription}
              onChange={(e) => setInscription(e.target.value)}
              placeholder="Masalan: Tug‘ilgan kuningiz muborak, Aziza!"
              className="w-full px-4 py-3 rounded-2xl bg-white border border-[#E2D4C3] text-sm text-[#221712] placeholder:text-[#A48E7E] focus:outline-none focus:border-[#B46A41]"
            />
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="p-5 bg-white border-t border-[#E5D7C6] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-[#F4EDE4] rounded-full p-1">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-[#221712] shadow-xs cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-7 text-center font-bold text-sm">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => q + 1)}
              className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-[#221712] shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            disabled={!product.in_stock}
            onClick={handleAdd}
            className="flex-1 flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-full bg-[#221712] hover:bg-[#3B261D] disabled:opacity-40 text-[#FAF6F0] font-semibold text-sm shadow-md transition-all cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#E6B88A]" />
            <span>Savatga qo‘shish • {formatPrice(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
