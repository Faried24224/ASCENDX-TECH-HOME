import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Search,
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
const INITIAL_VISIBLE_COUNT = 12;

export const CategoryCatalog: React.FC<CategoryCatalogProps> = ({
  onQuickView,
  onAddToBag,
  wishlistIds,
  onToggleWishlist,
  compareIds,
  onToggleCompare,
}) => {
  const { ngnRate, status, lastUpdated, refreshRate } = useCurrency();
  const [selectedCategory, setSelectedCategory] = useState<'All' | GadgetCategory>('All');
  const [selectedBrand, setSelectedBrand] = useState<string>('All Brands');
  const [showMoreBrands, setShowMoreBrands] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [showAll, setShowAll] = useState(false);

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

  const visibleProducts = showAll ? filtered : filtered.slice(0, INITIAL_VISIBLE_COUNT);
  const remainingCount = Math.max(0, filtered.length - visibleProducts.length);
  const canToggleMore = filtered.length > INITIAL_VISIBLE_COUNT;

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setSelectedBrand('All Brands');
    setSavedOnly(false);
    setQuery('');
    setShowAll(false);
  };

  return (
    <section
      id="categories"
      className="max-w-[1280px] mx-auto px-5 sm:px-8 py-16 lg:py-20 border-b border-white/8 scroll-mt-20"
    >
      {/* Header & Compact Live Exchange Rate Chip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.08em] text-[#00F0FF] mb-1.5">
            Explore Catalog
          </p>
          <h2 className="text-[clamp(1.65rem,2.6vw,2.15rem)] font-bold text-white tracking-tight">
            Global flagships priced live in Naira
          </h2>
          <p className="mt-1.5 text-[14px] text-[#98A6C7]">
            {GADGETS.length} curated devices across 6 categories.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 self-start sm:self-auto rounded-xl border border-white/10 bg-[#0C0F1D] px-3.5 py-2.5 text-[12.5px] shrink-0">
          <div className="leading-tight">
            <p className="text-[#F5F8FF] font-mono tabular-nums font-medium">
              $1 = ₦{ngnRate.toLocaleString('en-NG', { maximumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-[#8F9EC0] mt-0.5">
              {status === 'loading'
                ? 'Updating...'
                : status === 'live'
                ? `Live · ${lastUpdated}`
                : `Ref · ${lastUpdated}`}
            </p>
          </div>
          <button
            type="button"
            onClick={refreshRate}
            disabled={status === 'loading'}
            aria-label="Refresh exchange rate"
            title="Refresh exchange rate"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/10 bg-[#14192E] text-[#00F0FF] hover:border-[#00F0FF]/55 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${status === 'loading' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Single Unified Category Tabs + Search + Sort Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/8">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0C0F1D] border border-white/8 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedBrand('All Brands');
                setShowAll(false);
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
              onChange={(e) => {
                setQuery(e.target.value);
                setShowAll(false);
              }}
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
              onClick={() => {
                setSelectedBrand(brand);
                setShowAll(false);
              }}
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
            onClick={() => {
              setSavedOnly((prev) => !prev);
              setShowAll(false);
            }}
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
      <div className="mb-6 flex items-center justify-between gap-4 text-[13px] text-[#98A6C7]">
        <span className="tabular-nums">
          {canToggleMore && !showAll
            ? `Showing ${visibleProducts.length} of ${filtered.length} devices`
            : `Showing ${filtered.length} ${filtered.length === 1 ? 'device' : 'devices'}`}
          {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          {activeBrand !== 'All Brands' ? ` · ${activeBrand}` : ''}
          {savedOnly ? ' · Saved' : ''}
        </span>
        {(selectedCategory !== 'All' || activeBrand !== 'All Brands' || savedOnly || query) && (
          <button
            type="button"
            onClick={resetAllFilters}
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
            onClick={resetAllFilters}
            className="mt-5 px-5 py-2.5 rounded-xl text-[13px] font-bold text-[#05070D] bg-[#00F0FF] cursor-pointer min-h-[42px] neon-glow-btn"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleProducts.map((item) => (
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

          {canToggleMore && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                aria-expanded={showAll}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-[#00F0FF]/35 bg-[#0C0F1D] text-[13.5px] font-semibold text-[#F5F8FF] hover:border-[#00F0FF] hover:bg-[#11172E] transition-colors cursor-pointer min-h-[46px]"
              >
                {showAll ? (
                  <>
                    <span>Show fewer devices</span>
                    <ChevronUp className="w-4 h-4 text-[#00F0FF]" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <span>See more devices ({remainingCount} more)</span>
                    <ChevronDown className="w-4 h-4 text-[#00F0FF]" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
