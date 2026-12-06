import React, { useMemo, useState } from 'react';
import { Search, Star, Clock, Plus, Tag, Sparkles } from 'lucide-react';
import type { Category, Product } from '../types';
import { formatPrice } from '../api';

interface CatalogSectionProps {
  categories: Category[];
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  initialDiscountOnly?: boolean;
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  categories,
  products,
  onSelectProduct,
  onQuickAdd,
  initialDiscountOnly = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyDiscounts, setOnlyDiscounts] = useState(initialDiscountOnly);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category_slug !== selectedCategory) return false;
      if (onlyDiscounts && p.discount_percent <= 0) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, selectedCategory, onlyDiscounts, searchQuery]);

  return (
    <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Header + Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#B46A41]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Kundalik Pishiriqlar Katalogi</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#221712] mt-1">
            Sarxil Tortlar va Shirinliklar
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#8A6B56] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tort, makaron yoki shokolad qidirish..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#E2D4C3] text-sm text-[#221712] placeholder:text-[#9D8573] focus:outline-none focus:border-[#B46A41]"
            />
          </div>
          <button
            onClick={() => setOnlyDiscounts((v) => !v)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold border transition-all cursor-pointer ${
              onlyDiscounts
                ? 'bg-[#8E2E46] text-white border-[#8E2E46]'
                : 'bg-white text-[#5C4638] border-[#E2D4C3] hover:border-[#B46A41]'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Chegirmalar</span>
          </button>
        </div>
      </div>

      {/* Category Pills (Swipeable on Mobile) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-7">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#221712] text-[#FAF6F0] shadow-sm'
              : 'bg-white text-[#5C4638] border border-[#E5D7C6] hover:border-[#B46A41]'
          }`}
        >
          Barchasi ({products.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.slug}
            onClick={() => setSelectedCategory(cat.slug)}
            className={`shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
              selectedCategory === cat.slug
                ? 'bg-[#221712] text-[#FAF6F0] shadow-sm'
                : 'bg-white text-[#5C4638] border border-[#E5D7C6] hover:border-[#B46A41]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E5D7C6] p-12 text-center">
          <p className="font-display text-2xl text-[#221712]">
            {products.length === 0 ? 'Katalog hozircha bo‘sh' : 'Hech qanday shirinlik topilmadi'}
          </p>
          <p className="text-sm text-[#786151] mt-1">
            {products.length === 0
              ? 'Admin Panel → Mahsulotlar va Narxlar bo‘limidan o‘z mahsulotlaringizni qo‘shing.'
              : 'Qidiruv so‘zini o‘zgartiring yoki barcha toifalarni tanlang.'}
          </p>
          {products.length > 0 && (
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setOnlyDiscounts(false);
              }}
              className="mt-4 px-5 py-2.5 rounded-full bg-[#221712] text-white text-sm font-semibold cursor-pointer"
            >
              Filtrlarni tozalash
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="group bg-white rounded-3xl border border-[#EADFD2] overflow-hidden shadow-xs hover:shadow-xl hover:border-[#D5BFA8] transition-all duration-300 flex flex-col"
            >
              {/* Image Area */}
              <div
                onClick={() => onSelectProduct(product)}
                className="relative aspect-[4/3] overflow-hidden bg-[#F4EDE4] cursor-pointer"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {/* Top Badges */}
                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between gap-2">
                  {product.discount_percent > 0 ? (
                    <span className="px-3 py-1 rounded-full bg-[#8E2E46] text-white text-xs font-bold shadow-sm">
                      -{product.discount_percent}% Aksiya
                    </span>
                  ) : product.badge ? (
                    <span className="px-3 py-1 rounded-full bg-[#221712]/85 backdrop-blur-sm text-[#E6B88A] text-xs font-semibold">
                      {product.badge}
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[#221712] text-xs font-semibold shadow-xs">
                    <Star className="w-3.5 h-3.5 fill-[#C88A5B] text-[#C88A5B]" />
                    {product.rating.toFixed(1)}
                  </span>
                </div>

                {!product.in_stock && (
                  <div className="absolute inset-0 bg-[#221712]/60 backdrop-blur-[2px] flex items-center justify-center">
                    <span className="px-4 py-2 rounded-full bg-white text-[#221712] text-xs font-bold uppercase tracking-wider">
                      Vaqtincha tugagan
                    </span>
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div onClick={() => onSelectProduct(product)} className="cursor-pointer">
                  <div className="flex items-center gap-2 text-xs text-[#8A6B56] font-medium mb-1">
                    <Clock className="w-3.5 h-3.5 text-[#B46A41]" />
                    <span>{product.prep_minutes} daq tayyorlanadi</span>
                    <span>•</span>
                    <span>{product.weight_options[0]?.label}</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#221712] leading-snug group-hover:text-[#B46A41] transition-colors">
                    {product.name}
                  </h3>
                  <p className="text-sm text-[#6D5647] mt-1 line-clamp-2">{product.subtitle}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#F1E7DB] flex items-center justify-between gap-3">
                  <div>
                    {product.discount_percent > 0 && (
                      <span className="block text-xs text-[#9D8573] line-through">
                        {formatPrice(product.price)}
                      </span>
                    )}
                    <span className="text-lg font-bold text-[#221712]">
                      {formatPrice(product.final_price)}
                    </span>
                  </div>

                  <button
                    disabled={!product.in_stock}
                    onClick={() => onQuickAdd(product)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#221712] hover:bg-[#B46A41] disabled:opacity-40 disabled:cursor-not-allowed text-[#FAF6F0] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Savatga</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
