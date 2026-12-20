import React, { useMemo, useState } from 'react';
import {
  Camera,
  Gamepad2,
  Headphones,
  Laptop,
  RefreshCw,
  Search,
  Smartphone,
  Watch,
  X,
} from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import {
  CATEGORIES,
  GADGETS,
  GadgetCategory,
  GadgetProduct,
} from '../data/mockups';
import { ProductCard } from './ProductCard';

interface CategoryCatalogProps {
  onQuickView: (product: GadgetProduct) => void;
  onAddToBag: (product: GadgetProduct) => void;
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
}

const PRIMARY_BRANDS = ['All Brands', 'Apple', 'Samsung', 'Google', 'Xiaomi', 'Sony'];

const CATEGORY_META: Record<
  GadgetCategory,
  { icon: React.FC<{ className?: string }>; desc: string }
> = {
  Smartphones: { icon: Smartphone, desc: 'iPhone, Galaxy, Pixel & Xiaomi' },
  Laptops: { icon: Laptop, desc: 'MacBook Pro, Galaxy Book & 5K' },
  Gaming: { icon: Gamepad2, desc: 'PS5 Pro, Switch OLED & rigs' },
  Audio: { icon: Headphones, desc: 'Sony XM5, AirPods & studio' },
  Wearables: { icon: Watch, desc: 'Watch Ultra, iPad Pro & VR' },
  Creator: { icon: Camera, desc: 'Alpha cameras & DJI drones' },
};

export const CategoryCatalog: React.FC<CategoryCatalogProps> = ({
  onQuickView,
  onAddToBag,
  wishlistIds,
  onToggleWishlist,
  compareIds,
  onToggleCompare,
}) => {
  const { ngnRate, status, lastUpdated, refreshRate, formatNaira } = useCurrency();
  const [selectedCategory, setSelectedCategory] = useState<'All' | GadgetCategory>('All');
  const [selectedBrand, setSelectedBrand] = useState<string>('All Brands');
  const [showMoreBrands, setShowMoreBrands] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const categoryStats = useMemo(() => {
    const map = new Map<GadgetCategory, { count: number; minUsd: number }>();
    for (const item of GADGETS) {
      const existing = map.get(item.category);
      if (!existing) {
        map.set(item.category, { count: 1, minUsd: item.price });
      } else {
        map.set(item.category, {
          count: existing.count + 1,
          minUsd: Math.min(existing.minUsd, item.price),
        });
      }
    }
    return map;
  }, []);

  const { primaryBrands, extraBrands } = useMemo(() => {
    const scope =
      selectedCategory === 'All'
        ? GADGETS
        : GADGETS.filter((g) => g.category === selectedCategory);
    const unique = new Set(scope.map((g) => g.brand));
    const ordered = ['All Brands', ...Array.from(unique)];
    if (selectedCategory !== 'All' || ordered.length <= 7) {
      return { primaryBrands: ordered, extraBrands: [] as string[] };
    }
    const primary = PRIMARY_BRANDS.filter((b) => b === 'All Brands' || unique.has(b));
    const extra = ordered.filter((b) => !primary.includes(b));
    return { primaryBrands: primary, extraBrands: extra };
  }, [selectedCategory]);

  const availableBrands = [...primaryBrands, ...extraBrands];
  const activeBrand = availableBrands.includes(selectedBrand) ? selectedBrand : 'All Brands';
  const visibleBrands =
    showMoreBrands || extraBrands.includes(activeBrand) ? availableBrands : primaryBrands;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = GADGETS.filter((g) => {
      const catOk = selectedCategory === 'All' || g.category === selectedCategory;
      const brandOk = activeBrand === 'All Brands' || g.brand === activeBrand;
      const savedOk = !savedOnly || wishlistIds.includes(g.id);
      const textOk =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.brand.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q);
      return catOk && brandOk && savedOk && textOk;
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [selectedCategory, activeBrand, savedOnly, wishlistIds, query, sortBy]);

  return (
    <section
      id="categories"
      className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-14 pb-16 border-b border-white/8 scroll-mt-20"
    >
      {/* Header & Real-time Naira Exchange Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.08em] text-[#00F0FF] mb-1.5">
            Shop by Category &amp; Brand
          </p>
          <h2 className="text-[clamp(1.65rem,2.8vw,2.25rem)] font-bold text-white tracking-tight">
            Global flagships priced live in Naira
          </h2>
          <p className="mt-1.5 text-[14px] text-[#A6B2CF]">
            Explore {GADGETS.length} official-spec devices from Apple, Samsung, Google, Xiaomi,
            Sony, and more.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#00F0FF]/25 bg-[#0C0F1D] px-4 py-3 text-[12.5px] shrink-0">
          <div>
            <p className="text-[#F5F8FF] font-mono tabular-nums font-medium">
              $1 = ₦{ngnRate.toLocaleString('en-NG', { maximumFractionDigits: 2 })}
            </p>
            <p className="text-[11.5px] text-[#98A6C7] mt-0.5">
              {status === 'loading'
                ? 'Refreshing exchange rate...'
                : status === 'live'
                ? `Live rate · ${lastUpdated}`
                : `Reference rate · ${lastUpdated}`}
            </p>
          </div>
          <button
            type="button"
            onClick={refreshRate}
            disabled={status === 'loading'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/12 bg-[#14192E] text-[#E9EFFD] hover:border-[#00F0FF]/55 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap min-h-[38px]"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#00F0FF] ${status === 'loading' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Category Tile Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-7">
        {(Object.keys(CATEGORY_META) as GadgetCategory[]).map((cat) => {
          const meta = CATEGORY_META[cat];
          const Icon = meta.icon;
          const stats = categoryStats.get(cat);
          const active = selectedCategory === cat;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory((prev) => (prev === cat ? 'All' : cat));
                setSelectedBrand('All Brands');
              }}
              aria-pressed={active}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between min-h-[126px] ${
                active
                  ? 'bg-[#00F0FF]/12 border-[#00F0FF] text-white shadow-[0_0_24px_-10px_rgba(0,240,255,0.65)]'
                  : 'bg-[#0C0F1D] border-white/8 text-[#D8E2F8] hover:border-[#00F0FF]/35 hover:bg-[#11162B]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon
                  className={`w-5 h-5 ${active ? 'text-[#00F0FF]' : 'text-[#98A6C7]'}`}
                  aria-hidden="true"
                />
                <span className="text-[11.5px] font-mono tabular-nums text-[#8F9EC0]">
                  {stats?.count ?? 0}
                </span>
              </div>
              <div className="mt-4">
                <p className="text-[14.5px] font-semibold text-white">{cat}</p>
                <p className="text-[11.5px] text-[#98A6C7] font-mono tabular-nums mt-0.5 truncate">
                  From {stats ? formatNaira(stats.minUsd) : '—'}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Category Tabs + Search + Sort Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/8">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0C0F1D] border border-white/8 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedBrand('All Brands');
              }}
              aria-pressed={cat === selectedCategory}
              className={`px-3.5 py-2 rounded-lg text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cat === selectedCategory
                  ? 'bg-[#00F0FF] text-[#05070D] neon-glow-btn'
                  : 'text-[#A6B2CF] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <label className="relative flex-1 sm:w-[240px]">
            <span className="sr-only">Search gadgets</span>
            <Search
              className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search iPhone, Pixel, Xiaomi..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#0C0F1D] border border-white/10 text-[13.5px] text-white placeholder-[#7C89AA] min-h-[42px]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B98B8] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </label>

          <label className="shrink-0">
            <span className="sr-only">Sort gadgets</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3.5 py-2 rounded-xl bg-[#0C0F1D] border border-white/10 text-[13px] font-medium text-[#E9EFFD] min-h-[42px] cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </label>
        </div>
      </div>

      {/* Tightened Brand Quick-Filter Row */}
      <div className="flex flex-wrap items-center gap-2 py-4 mb-3">
        {visibleBrands.map((brand) => {
          const isSelected = activeBrand === brand;
          return (
            <button
              key={brand}
              type="button"
              onClick={() => setSelectedBrand(brand)}
              aria-pressed={isSelected}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-[#FF2E93]/16 border-[#FF2E93] text-[#FF8DC2]'
                  : 'bg-[#0C0F1D] border-white/8 text-[#A6B2CF] hover:text-white hover:border-white/25'
              }`}
            >
              {brand}
            </button>
          );
        })}

        {extraBrands.length > 0 && (
          <button
            type="button"
            onClick={() => setShowMoreBrands((prev) => !prev)}
            className="px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-white/12 bg-[#11162B] text-[#00F0FF] hover:border-[#00F0FF]/55 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showMoreBrands || extraBrands.includes(activeBrand)
              ? 'Fewer brands'
              : `+${extraBrands.length} more brands`}
          </button>
        )}

        {wishlistIds.length > 0 && (
          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            aria-pressed={savedOnly}
            className={`ml-auto px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              savedOnly
                ? 'bg-[#FF2E93] border-[#FF2E93] text-white'
                : 'bg-[#0C0F1D] border-[#FF2E93]/35 text-[#FF8DC2] hover:border-[#FF2E93]'
            }`}
          >
            Saved ({wishlistIds.length})
          </button>
        )}
      </div>

      {/* Result Count */}
      <div className="mb-5 flex items-center justify-between gap-4 text-[13px] text-[#98A6C7]">
        <span className="tabular-nums">
          Showing {filtered.length} {filtered.length === 1 ? 'device' : 'devices'}
          {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          {activeBrand !== 'All Brands' ? ` · ${activeBrand}` : ''}
          {savedOnly ? ' · Saved' : ''}
        </span>
        {(selectedCategory !== 'All' || activeBrand !== 'All Brands' || savedOnly || query) && (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSelectedBrand('All Brands');
              setSavedOnly(false);
              setQuery('');
            }}
            className="text-[#00F0FF] hover:underline font-medium cursor-pointer"
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-white/8 bg-[#0C0F1D] p-12 text-center">
          <h3 className="text-[18px] font-bold text-white">No matching devices found</h3>
          <p className="mt-1.5 text-[14px] text-[#A6B2CF]">
            Try clearing your search or selecting another brand or category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSelectedBrand('All Brands');
              setSavedOnly(false);
              setQuery('');
            }}
            className="mt-5 px-5 py-2.5 rounded-xl text-[13px] font-bold text-[#05070D] bg-[#00F0FF] cursor-pointer min-h-[42px] neon-glow-btn"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              accentHex="#00F0FF"
              surfaceHex="#0E1224"
              onQuickView={onQuickView}
              onAddToBag={onAddToBag}
              isWishlisted={wishlistIds.includes(item.id)}
              onToggleWishlist={onToggleWishlist}
              isComparing={compareIds.includes(item.id)}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      )}
    </section>
  );
};
