import React, { Suspense, useEffect, useState } from 'react';
import {
  Box,
  Check,
  Heart,
  Image as ImageIcon,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { GadgetProduct } from '../data/mockups';
import { SafeImage } from './SafeImage';

const Product3DViewer = React.lazy(() =>
  import('./Product3DViewer').then((m) => ({ default: m.Product3DViewer }))
);

export interface BagEntry {
  product: GadgetProduct;
  qty: number;
}

const DELIVERY_OPTIONS = [
  { id: 'lagos-sameday', label: 'Lagos Same-Day Dispatch', feeUsd: 0 },
  { id: 'abuja-express', label: 'Abuja Express Air (24h)', feeUsd: 8 },
  { id: 'ph-express', label: 'Port Harcourt Express (24–48h)', feeUsd: 10 },
  { id: 'kano-express', label: 'Kano Air Courier (48h)', feeUsd: 12 },
  { id: 'nationwide', label: 'Nationwide Insured Courier (2–4d)', feeUsd: 6 },
];

const PAYMENT_METHODS = [
  'Card (Paystack / Flutterwave)',
  'Bank Transfer',
  'Pay on Delivery',
];

interface QuickViewModalProps {
  product: GadgetProduct | null;
  onClose: () => void;
  onAddToBag: (product: GadgetProduct) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: (id: string) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  onClose,
  onAddToBag,
  isWishlisted = false,
  onToggleWishlist,
}) => {
  const { formatNaira } = useCurrency();
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedStorage, setSelectedStorage] = useState(0);
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');

  useEffect(() => {
    setSelectedColor(0);
    setSelectedStorage(0);
    setViewMode('3d');
  }, [product?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (product) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const activeColor = product.colors[selectedColor] || { name: 'Obsidian', hex: '#232635' };
  const storageOpts = product.storageOptions ?? [];
  const activeStorage = storageOpts[selectedStorage] ?? null;
  const computedPriceUsd = product.price + (activeStorage?.deltaUsd ?? 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${product.brand} ${product.name} 3D view and official specifications`}
    >
      <div
        className="absolute inset-0 bg-black/82"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-[1040px] rounded-3xl border border-[#00F0FF]/25 bg-[#0C0F1D] overflow-hidden shadow-[0_0_80px_-20px_rgba(0,240,255,0.35)] grid md:grid-cols-12 max-h-[92vh]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product view"
          className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-[#05060D]/90 text-white hover:border-[#00F0FF] border border-white/14 cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Interactive 3D Model / Photo Stage */}
        <div className="md:col-span-6 relative h-[320px] sm:h-[390px] md:h-[620px] bg-[#070914] border-b md:border-b-0 md:border-r border-white/8">
          {viewMode === '3d' ? (
            <Suspense
              fallback={
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#0E1118] text-[#98A6C7] text-[13px] gap-2.5">
                  <Box className="w-6 h-6 text-[#00F0FF] opacity-80" aria-hidden="true" />
                  <span>Loading 3D studio model...</span>
                </div>
              }
            >
              <Product3DViewer product={product} colorHex={activeColor.hex} />
            </Suspense>
          ) : (
            <SafeImage
              src={product.image}
              alt={product.imageAlt}
              wrapperClassName="w-full h-full"
              loading="eager"
            />
          )}

          {/* 3D / Photo Switcher (no backdrop blur over WebGL) */}
          <div className="absolute top-3.5 right-14 md:right-3.5 z-10 flex items-center gap-1 p-1 rounded-xl bg-[#0C1022]/95 border border-white/12">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              aria-pressed={viewMode === '3d'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === '3d'
                  ? 'bg-[#00F0FF] text-[#05070D]'
                  : 'text-[#C8D4F0] hover:text-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" aria-hidden="true" />
              3D Model
            </button>
            <button
              type="button"
              onClick={() => setViewMode('photo')}
              aria-pressed={viewMode === 'photo'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'photo'
                  ? 'bg-[#00F0FF] text-[#05070D]'
                  : 'text-[#C8D4F0] hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Photo
            </button>
          </div>
        </div>

        {/* Full Official Specs & Purchase Panel */}
        <div className="md:col-span-6 flex flex-col max-h-[60vh] md:max-h-[620px]">
          <div className="flex-1 overflow-y-auto p-6 sm:p-7">
            <div className="flex items-center gap-2 text-[12px] text-[#98A6C7] pr-8">
              <span className="font-semibold text-[#00F0FF]">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#FF8DC2]">
                <Star className="w-3 h-3 fill-[#FF2E93] text-[#FF2E93]" aria-hidden="true" />
                <span className="tabular-nums">{product.rating}</span>
                <span className="text-[#8895B6]">({product.reviewCount})</span>
              </span>
            </div>

            <div className="flex items-start justify-between gap-3">
              <h2 className="mt-2 text-[24px] sm:text-[26px] font-bold text-white tracking-tight">
                {product.name}
              </h2>
              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label={isWishlisted ? `Remove ${product.name} from saved items` : `Save ${product.name}`}
                  aria-pressed={isWishlisted}
                  className={`mt-2 p-2.5 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                    isWishlisted
                      ? 'bg-[#FF2E93] border-[#FF2E93] text-white'
                      : 'bg-[#080B18] border-white/12 text-[#D8E2F8] hover:border-[#FF2E93] hover:text-[#FF8DC2]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${isWishlisted ? 'fill-white' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#A6B2CF]">
              {product.summary}
            </p>

            {product.colors.length > 0 && (
              <div className="mt-5">
                <p className="text-[12px] text-[#98A6C7] mb-2">
                  Official Finish:{' '}
                  <span className="text-white font-semibold">{activeColor.name}</span>
                </p>
                <div className="flex items-center gap-2.5">
                  {product.colors.map((c, idx) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(idx)}
                      aria-label={`Choose ${c.name}`}
                      aria-pressed={idx === selectedColor}
                      className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                        idx === selectedColor
                          ? 'border-[#00F0FF] scale-110 shadow-[0_0_12px_rgba(0,240,255,0.65)]'
                          : 'border-white/20 hover:border-white/45'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {storageOpts.length > 0 && (
              <div className="mt-5">
                <p className="text-[12px] text-[#98A6C7] mb-2">
                  Memory &amp; Storage:{' '}
                  <span className="text-white font-semibold">{activeStorage?.label}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {storageOpts.map((opt, idx) => {
                    const selected = idx === selectedStorage;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedStorage(idx)}
                        aria-pressed={selected}
                        className={`px-3.5 py-2 rounded-xl border text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#00F0FF]/14 border-[#00F0FF] text-[#00F0FF]'
                            : 'bg-[#080B18] border-white/12 text-[#C8D4F0] hover:border-white/30'
                        }`}
                      >
                        {opt.label}
                        {opt.deltaUsd > 0 && (
                          <span className="ml-1.5 font-mono text-[11px] text-[#98A6C7]">
                            +{formatNaira(opt.deltaUsd)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Official Technical Specification Sheet */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-[11.5px] font-semibold tracking-[0.06em] uppercase text-[#00F0FF]">
                  Official Technical Specifications
                </p>
                <span className="text-[11px] font-mono text-[#8895B6]">
                  {product.detailedSpecs.length} specs
                </span>
              </div>
              <dl className="rounded-2xl border border-white/10 bg-[#080B18] divide-y divide-white/8 overflow-hidden">
                {product.detailedSpecs.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 px-3.5 py-2.5 text-[12.5px]"
                  >
                    <dt className="sm:col-span-4 font-semibold text-[#98A6C7] shrink-0">
                      {row.label}
                    </dt>
                    <dd className="sm:col-span-8 text-[#F2F6FF] leading-snug tabular-nums">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Sticky Purchase Bar */}
          <div className="px-6 sm:px-7 py-4 border-t border-white/10 bg-[#090C19] flex items-center justify-between gap-4 shrink-0">
            <div>
              <p className="text-[11.5px] text-[#98A6C7]">
                {product.availability} · ≈ ${computedPriceUsd.toLocaleString()} USD
              </p>
              <p className="text-[21px] font-bold text-white font-mono tabular-nums">
                {formatNaira(computedPriceUsd)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const variantSuffix = activeStorage ? `-${activeStorage.label}` : '';
                const nameSuffix = activeStorage
                  ? ` · ${activeColor.name} · ${activeStorage.label}`
                  : ` · ${activeColor.name}`;
                const safeVariantId = `${product.id}-${activeColor.name}${variantSuffix}`
                  .replace(/[^a-zA-Z0-9_-]+/g, '-')
                  .replace(/-+/g, '-')
                  .replace(/^-|-$/g, '');
                onAddToBag({
                  ...product,
                  id: safeVariantId,
                  name: `${product.name}${nameSuffix}`,
                  price: computedPriceUsd,
                });
                onClose();
              }}
              className="px-6 py-3 rounded-xl text-[14px] font-bold text-[#05070D] bg-[#00F0FF] hover:bg-[#52F5FF] transition-colors cursor-pointer whitespace-nowrap min-h-[46px] neon-glow-btn"
            >
              Add to Bag
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BagDrawerProps {
  open: boolean;
  items: BagEntry[];
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onPlaceOrder?: (payload: {
    orderNo: string;
    deliveryLabel: string;
    paymentMethod: string;
    subtotalUsd: number;
    shippingNgn: number;
    totalNgn: number;
    itemCount: number;
    itemsSummary: string;
  }) => Promise<void> | void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
  onPlaceOrder,
}) => {
  const { convertToNgn, formatNaira, formatRawNaira } = useCurrency();
  const [checkedOut, setCheckedOut] = useState(false);
  const [deliveryId, setDeliveryId] = useState(DELIVERY_OPTIONS[0].id);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [orderSummary, setOrderSummary] = useState<{
    orderNo: string;
    deliveryLabel: string;
    paymentLabel: string;
    totalNgn: number;
    itemCount: number;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      setCheckedOut(false);
      setOrderSummary(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const deliveryOpt =
    DELIVERY_OPTIONS.find((d) => d.id === deliveryId) ?? DELIVERY_OPTIONS[0];
  const subtotalUsd = items.reduce((s, entry) => s + entry.product.price * entry.qty, 0);
  const subtotalNgn = convertToNgn(subtotalUsd);
  const freeShipGoalNgn = 200000;
  const qualifiesFree = subtotalNgn >= freeShipGoalNgn;
  const remainingNgn = Math.max(0, freeShipGoalNgn - subtotalNgn);
  const shippingNgn = qualifiesFree ? 0 : convertToNgn(deliveryOpt.feeUsd);
  const totalNgn = subtotalNgn + shippingNgn;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        className="absolute inset-0 bg-black/68 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative w-full max-w-[420px] bg-[#0A0D1B] border-l border-[#00F0FF]/20 h-full flex flex-col">
        <div className="px-6 py-5 border-b border-white/8 flex items-center justify-between gap-4">
          <h2 className="text-[19px] font-bold text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#00F0FF]" aria-hidden="true" />
            Your Bag
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-2 rounded-lg text-[#A6B2CF] hover:text-white hover:bg-white/8 cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {checkedOut && orderSummary ? (
            <div className="py-10 text-center">
              <div className="w-12 h-12 rounded-full bg-[#00F0FF]/18 text-[#00F0FF] flex items-center justify-center mx-auto mb-4">
                <Check className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-[20px] font-bold text-white">Order confirmed</h3>
              <p className="mt-2 text-[13.5px] text-[#A6B2CF] max-w-[32ch] mx-auto">
                Order <span className="font-mono text-white">{orderSummary.orderNo}</span> received
                at AscendX+ Tech Home.
              </p>
              <div className="mt-5 rounded-2xl border border-white/10 bg-[#080B18] p-4 text-left text-[12.5px] space-y-2">
                <div className="flex justify-between gap-3">
                  <span className="text-[#8E9BBA]">Items</span>
                  <span className="text-white font-mono tabular-nums">
                    {orderSummary.itemCount}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#8E9BBA]">Dispatch</span>
                  <span className="text-white text-right">{orderSummary.deliveryLabel}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#8E9BBA]">Payment</span>
                  <span className="text-white text-right">{orderSummary.paymentLabel}</span>
                </div>
                <div className="pt-2 border-t border-white/8 flex justify-between gap-3">
                  <span className="text-[#A6B2CF] font-semibold">Total</span>
                  <span className="text-[#00F0FF] font-mono tabular-nums font-bold">
                    {formatRawNaira(orderSummary.totalNgn)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-5 py-2.5 rounded-xl text-[13.5px] font-bold text-[#05070D] bg-[#00F0FF] cursor-pointer min-h-[44px] neon-glow-btn"
              >
                Continue Shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-[#A6B2CF]">
              <ShoppingBag className="w-8 h-8 opacity-40 mx-auto mb-3" aria-hidden="true" />
              <p className="text-[15px] font-semibold text-white">Your bag is empty</p>
              <p className="mt-1 text-[13.5px]">
                Add any iPhone, Samsung, Pixel, Xiaomi, laptop, gaming device, or audio gear to
                begin checkout.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((entry) => (
                <div
                  key={entry.product.id}
                  className="flex gap-3.5 rounded-2xl border border-white/8 bg-[#101426] p-3"
                >
                  <SafeImage
                    src={entry.product.image}
                    alt={entry.product.imageAlt}
                    wrapperClassName="w-20 h-20 rounded-xl shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13.5px] font-semibold text-white leading-snug line-clamp-2">
                        {entry.product.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => onRemove(entry.product.id)}
                        aria-label={`Remove ${entry.product.name}`}
                        className="text-[#8E9BBA] hover:text-[#FF2E93] p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#080B18]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.product.id, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#B5C1DD] hover:text-white cursor-pointer"
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <span className="px-2 text-[12.5px] font-mono tabular-nums text-white">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.product.id, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#B5C1DD] hover:text-white cursor-pointer"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                      <span className="text-[13.5px] font-mono tabular-nums font-semibold text-white">
                        {formatNaira(entry.product.price * entry.qty)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {!checkedOut && items.length > 0 && (
          <div className="px-6 py-5 border-t border-white/8 bg-[#070A16] space-y-3.5">
            <div className="grid grid-cols-1 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E9BBA] flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3 h-3 text-[#00F0FF]" aria-hidden="true" />
                  Nigerian Delivery Route
                </span>
                <select
                  value={deliveryId}
                  onChange={(e) => setDeliveryId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1122] border border-white/12 text-[12.5px] text-white cursor-pointer"
                >
                  {DELIVERY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                      {opt.feeUsd === 0 || qualifiesFree
                        ? ' (Free)'
                        : ` (+${formatNaira(opt.feeUsd)})`}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E9BBA] mb-1 block">
                  Payment Method
                </span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0D1122] border border-white/12 text-[12.5px] text-white cursor-pointer"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="text-[12px] text-[#A6B2CF] space-y-1 pt-2 border-t border-white/8">
              <p className="tabular-nums">
                {qualifiesFree
                  ? 'Unlocked free express shipping nationwide.'
                  : `Add ${formatRawNaira(remainingNgn)} more for free express shipping.`}
              </p>
              <div className="flex items-center justify-between">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-white">
                  {shippingNgn === 0 ? 'Free' : formatRawNaira(shippingNgn)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[14px] text-[#D8E2F8] font-semibold">Total</span>
                <span className="text-[21px] font-bold text-white font-mono tabular-nums">
                  {formatRawNaira(totalNgn)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const orderNo = `#AX-${Math.floor(1000 + Math.random() * 8999)}`;
                const itemCount = items.reduce((s, e) => s + e.qty, 0);
                const itemsSummary = items
                  .map((e) => `${e.qty}× ${e.product.name}`)
                  .join(', ')
                  .slice(0, 1000);
                setOrderSummary({
                  orderNo,
                  deliveryLabel: deliveryOpt.label,
                  paymentLabel: paymentMethod,
                  totalNgn,
                  itemCount,
                });
                void onPlaceOrder?.({
                  orderNo,
                  deliveryLabel: deliveryOpt.label,
                  paymentMethod,
                  subtotalUsd,
                  shippingNgn,
                  totalNgn,
                  itemCount,
                  itemsSummary,
                });
                setCheckedOut(true);
                onClear();
              }}
              className="w-full py-3 rounded-xl text-[14px] font-bold text-[#05070D] bg-[#00F0FF] hover:bg-[#52F5FF] transition-colors cursor-pointer min-h-[46px] neon-glow-btn"
            >
              Place Order
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
