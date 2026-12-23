import React, { useMemo, useState } from 'react';
import {
  Box,
  Headphones,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { GADGETS, GadgetProduct, PHOTO } from '../data/mockups';
import { CategoryCatalog } from './CategoryCatalog';
import { CompareSection } from './CompareSection';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface StorefrontHomeProps {
  onQuickView: (product: GadgetProduct) => void;
  onAddToBag: (product: GadgetProduct) => void;
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onSetCompareSlot: (slotIndex: number, productId: string) => void;
}

const HERO_IPHONE = GADGETS.find((g) => g.id === 'apple-iphone-16-pro-max')!;
const HERO_GALAXY = GADGETS.find((g) => g.id === 'samsung-galaxy-s25-ultra')!;
const GAMING_ITEMS = GADGETS.filter((g) => g.category === 'Gaming');
const GAMING_HERO_MAIN =
  GADGETS.find((g) => g.id === 'nintendo-switch-oled-handheld') ?? GAMING_ITEMS[0];
const GAMING_HERO_TOP =
  GADGETS.find((g) => g.id === 'asus-rog-azoth-key-75') ?? GAMING_ITEMS[2];
const GAMING_HERO_BOTTOM =
  GADGETS.find((g) => g.id === 'logitech-gpx-superlight-mouse') ?? GAMING_ITEMS[3];
const FEATURED_AUDIO = GADGETS.filter((g) => g.category === 'Audio').slice(0, 3);

export const StorefrontHome: React.FC<StorefrontHomeProps> = ({
  onQuickView,
  onAddToBag,
  wishlistIds,
  onToggleWishlist,
  compareIds,
  onToggleCompare,
  onSetCompareSlot,
}) => {
  const { formatNaira } = useCurrency();
  const [bundleIds, setBundleIds] = useState<string[]>([
    'nintendo-switch-oled-handheld',
    'asus-rog-azoth-key-75',
  ]);

  const iphone = HERO_IPHONE;
  const galaxy = HERO_GALAXY;
  const gaming = GAMING_ITEMS;
  const gamingHeroMain = GAMING_HERO_MAIN;
  const gamingHeroTop = GAMING_HERO_TOP;
  const gamingHeroBottom = GAMING_HERO_BOTTOM;
  const audioItems = FEATURED_AUDIO;

  const { bundleItems, hasDiscount, finalTotal } = useMemo(() => {
    const items = gaming.filter((g) => bundleIds.includes(g.id));
    const raw = items.reduce((sum, g) => sum + g.price, 0);
    const discount = items.length >= 2;
    return {
      bundleItems: items,
      hasDiscount: discount,
      finalTotal: discount ? Math.round(raw * 0.85) : raw,
    };
  }, [bundleIds, gaming]);

  const toggleBundle = (id: string) =>
    setBundleIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div className="relative overflow-hidden">
      {/* Electric Neon Ambient Radial Glows */}
      <div
        className="pointer-events-none absolute -top-28 right-[-8%] w-[620px] h-[620px] rounded-full opacity-38 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(0,240,255,0.42) 0%, rgba(139,92,246,0.34) 44%, transparent 72%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-[240px] left-[22%] w-[420px] h-[420px] rounded-full opacity-22 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(255,46,147,0.48) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Flagship Hero */}
      <section className="relative px-5 sm:px-8 pt-12 pb-16 lg:pt-18 lg:pb-20 max-w-[1280px] mx-auto border-b border-white/8">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <p className="text-[12.5px] font-semibold text-[#00F0FF] tracking-wide mb-5">
              Apple · Samsung · Google Pixel · Xiaomi
            </p>
            <h1 className="text-[clamp(2.45rem,4.6vw,3.95rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-white">
              Flagship tech in{' '}
              <span className="gradient-neon">pure neon clarity.</span>
            </h1>
            <p className="mt-5 text-[16px] leading-[1.65] text-[#A6B2CF] max-w-[46ch]">
              Flagship smartphones, pro laptops, consoles, and studio audio — priced live in
              Nigerian Naira (₦) with interactive 3D inspection.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#categories"
                className="px-6 py-3 rounded-xl text-[14px] font-bold text-[#05070D] bg-[#00F0FF] hover:bg-[#52F5FF] transition-colors cursor-pointer whitespace-nowrap min-h-[46px] inline-flex items-center neon-glow-btn"
              >
                Shop All Brands
              </a>
              <button
                type="button"
                onClick={() => onQuickView(iphone)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-[14px] font-semibold text-[#F2F6FF] bg-[#101426] border border-[#FF2E93]/40 hover:border-[#FF2E93] transition-colors cursor-pointer whitespace-nowrap min-h-[46px]"
              >
                <Box className="w-4 h-4 text-[#FF2E93]" aria-hidden="true" />
                Rotate iPhone 16 Pro Max in 3D
              </button>
            </div>
          </div>

          {/* Tilted Dual-Device Hero Cards (clickable into 3D Viewer) */}
          <div className="lg:col-span-6 relative flex items-center justify-center min-h-[360px] sm:min-h-[430px]">
            <button
              type="button"
              onClick={() => onQuickView(iphone)}
              className="group w-[54%] max-w-[274px] rounded-[26px] border border-[#00F0FF]/28 bg-[#0C0F1D] overflow-hidden shadow-[0_32px_70px_-15px_rgba(0,240,255,0.28)] transition-all duration-500 -rotate-[6deg] -translate-x-5 translate-y-4 hover:-rotate-[1deg] hover:translate-y-0 hover:border-[#00F0FF] z-10 text-left cursor-pointer"
              aria-label={`Inspect ${iphone.brand} ${iphone.name} in 3D`}
            >
              <div className="px-4 pt-3.5 pb-2 flex items-center justify-between text-[11px] text-[#98A6C7]">
                <span className="font-mono font-semibold text-[#C8D4F0]">{iphone.brand}</span>
                <span className="font-mono tabular-nums text-[#00F0FF]">
                  {formatNaira(iphone.price)}
                </span>
              </div>
              <div className="relative aspect-[4/5] w-full overflow-hidden">
                <SafeImage
                  src={iphone.image}
                  alt={iphone.imageAlt}
                  wrapperClassName="w-full h-full"
                  loading="eager"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-[#05060D]/90 opacity-0 translate-y-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0">
                  <p className="text-[10.5px] font-mono text-[#00F0FF] truncate">
                    {iphone.specs.slice(0, 2).join(' · ')}
                  </p>
                </div>
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <p className="text-[14px] font-bold text-white truncate">{iphone.name}</p>
                <span className="text-[11px] font-medium text-[#00F0FF] shrink-0">3D →</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onQuickView(galaxy)}
              className="group w-[54%] max-w-[274px] rounded-[26px] border border-[#FF2E93]/32 bg-[#0F1224] overflow-hidden shadow-[0_36px_80px_-18px_rgba(255,46,147,0.34)] transition-all duration-500 rotate-[5deg] -translate-x-3 -translate-y-5 hover:rotate-[1deg] hover:-translate-y-7 hover:border-[#FF2E93] z-20 text-left cursor-pointer"
              aria-label={`Inspect ${galaxy.brand} ${galaxy.name} in 3D`}
            >
              <div className="px-4 pt-3.5 pb-2 flex items-center justify-between text-[11px] text-[#98A6C7]">
                <span className="font-mono font-semibold text-[#C8D4F0]">{galaxy.brand}</span>
                <span className="font-mono tabular-nums text-[#FF8DC2]">
                  {formatNaira(galaxy.price)}
                </span>
              </div>
              <div className="relative aspect-[4/5] w-full overflow-hidden">
                <SafeImage
                  src={galaxy.image}
                  alt={galaxy.imageAlt}
                  wrapperClassName="w-full h-full"
                  loading="eager"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-[#05060D]/90 opacity-0 translate-y-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0">
                  <p className="text-[10.5px] font-mono text-[#FF8DC2] truncate">
                    {galaxy.specs.slice(0, 2).join(' · ')}
                  </p>
                </div>
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <p className="text-[14px] font-bold text-white truncate">{galaxy.name}</p>
                <span className="text-[11px] font-medium text-[#FF8DC2] shrink-0">3D →</span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Complete Category & Brand Storefront with Real-Time Naira Prices */}
      <CategoryCatalog
        onQuickView={onQuickView}
        onAddToBag={onAddToBag}
        wishlistIds={wishlistIds}
        onToggleWishlist={onToggleWishlist}
        compareIds={compareIds}
        onToggleCompare={onToggleCompare}
      />

      {/* Gaming Bento & Loadout Bundle — Dark Neon-Matched Photography */}
      <section
        id="gaming"
        className="max-w-[1280px] mx-auto px-5 sm:px-8 py-16 lg:py-20 border-b border-white/8 scroll-mt-20"
      >
        <div className="mb-8">
          <p className="text-[12px] font-semibold tracking-[0.08em] text-[#FF2E93] mb-1.5">
            Gaming Hardware
          </p>
          <h2 className="text-[clamp(1.65rem,2.8vw,2.25rem)] font-bold text-white tracking-tight">
            Built for <span className="gradient-neon-magenta">high frames &amp; zero lag</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <button
            type="button"
            onClick={() => onQuickView(gamingHeroMain)}
            className="md:col-span-7 relative rounded-3xl overflow-hidden border border-white/10 aspect-[16/10] md:aspect-auto md:h-[420px] cursor-pointer group text-left hover:border-[#00F0FF]/55 transition-colors bg-[#070914]"
          >
            <SafeImage
              src={PHOTO.gamingSwitch}
              alt={gamingHeroMain.imageAlt}
              wrapperClassName="absolute inset-0 w-full h-full"
              className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05060D]/92 via-[#05060D]/30 to-transparent" />
            <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-8">
              <p className="text-[12px] font-mono text-[#00F0FF] mb-1.5 opacity-95">
                {gamingHeroMain.specs.slice(0, 3).join(' · ')}
              </p>
              <h3 className="text-[26px] font-bold text-white">{gamingHeroMain.name}</h3>
              <div className="mt-2 flex items-center justify-between gap-4">
                <span className="font-mono tabular-nums text-[18px] font-semibold text-white">
                  {formatNaira(gamingHeroMain.price)}
                </span>
                <span className="text-[13px] font-semibold text-[#00F0FF]">
                  Inspect in 3D →
                </span>
              </div>
            </div>
          </button>

          <div className="md:col-span-5 flex flex-col gap-5">
            {[
              { item: gamingHeroTop, img: PHOTO.gamingKbRgb },
              { item: gamingHeroBottom, img: PHOTO.gamingMouseDark },
            ].map(({ item, img }) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onQuickView(item)}
                className="relative rounded-3xl overflow-hidden border border-white/10 aspect-[16/9] md:aspect-auto md:h-[200px] cursor-pointer group text-left hover:border-[#FF2E93]/55 transition-colors bg-[#070914]"
              >
                <SafeImage
                  src={img}
                  alt={item.imageAlt}
                  wrapperClassName="absolute inset-0 w-full h-full"
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.05]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05060D]/92 via-[#05060D]/28 to-transparent" />
                <div className="relative z-10 h-full flex flex-col justify-end p-5">
                  <p className="text-[11px] font-mono text-[#FF8DC2] truncate opacity-0 group-hover:opacity-100 transition-opacity mb-0.5">
                    {item.specs.slice(0, 2).join(' · ')}
                  </p>
                  <h3 className="text-[17px] font-bold text-white">{item.name}</h3>
                  <p className="text-[13px] font-mono tabular-nums mt-0.5 text-[#E8F0FF]">
                    {formatNaira(item.price)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Gaming Bundle Bar */}
        <div className="mt-8 rounded-3xl border border-[#FF2E93]/25 bg-[#0C0F1D] p-6 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex-1">
              <p className="text-[12px] font-semibold text-[#FF8DC2] mb-2.5">
                Loadout Builder · Save 15% when bundling 2 or more gaming devices
              </p>
              <div className="flex flex-wrap gap-2">
                {gaming.slice(0, 5).map((item) => {
                  const selected = bundleIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleBundle(item.id)}
                      aria-pressed={selected}
                      className={`px-3.5 py-2 rounded-xl text-[12.5px] font-semibold border transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
                        selected
                          ? 'bg-[#FF2E93] text-white border-transparent shadow-[0_0_18px_-4px_rgba(255,46,147,0.65)]'
                          : 'bg-[#070914] border-white/10 text-[#C8D4F0] hover:border-white/25'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-5 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/8 shrink-0">
              <div>
                <p className="text-[12px] text-[#98A6C7]">
                  {hasDiscount ? 'Bundle total (15% off)' : 'Select 2+ to save 15%'}
                </p>
                <p className="text-[22px] font-bold text-white font-mono tabular-nums">
                  {formatNaira(finalTotal)}
                </p>
              </div>
              <button
                type="button"
                disabled={bundleItems.length === 0}
                onClick={() => bundleItems.forEach((it) => onAddToBag(it))}
                className="px-5 py-3 rounded-xl text-[13.5px] font-bold text-[#05070D] bg-[#00F0FF] hover:bg-[#52F5FF] disabled:opacity-40 cursor-pointer whitespace-nowrap min-h-[46px] neon-glow-btn"
              >
                Add Loadout
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Side-by-Side Device Comparison */}
      <CompareSection
        compareIds={compareIds}
        onSetCompareSlot={onSetCompareSlot}
        onRemoveCompare={onToggleCompare}
        onQuickView={onQuickView}
        onAddToBag={onAddToBag}
      />

      {/* Compact Featured Audio Shelf */}
      <section
        id="audio"
        className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-16 pb-20 scroll-mt-20"
      >
        <div className="mb-8">
          <p className="text-[12px] font-semibold tracking-[0.08em] text-[#8B5CF6] mb-1.5 flex items-center gap-1.5">
            <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
            Featured Audio
          </p>
          <h2 className="text-[clamp(1.65rem,2.8vw,2.25rem)] font-bold text-white tracking-tight">
            Studio precision &amp; spatial listening
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {audioItems.slice(0, 3).map((item) => (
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

        {/* Store Guarantees */}
        <div className="mt-14 pt-8 border-t border-white/8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-[13.5px] text-[#A6B2CF]">
          <div className="flex items-start gap-3">
            <Truck className="w-4 h-4 text-[#00F0FF] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Free 48-hour dispatch</p>
              <p className="mt-0.5">Insured nationwide delivery on orders over ₦200,000.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#8B5CF6] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Official manufacturer warranty</p>
              <p className="mt-0.5">Sealed units with verified brand serial numbers.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Smartphone className="w-4 h-4 text-[#FF2E93] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Verified live pricing</p>
              <p className="mt-0.5">All device prices update directly in Nigerian Naira (₦).</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
