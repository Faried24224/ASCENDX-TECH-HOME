/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Heart, ShoppingBag, User } from 'lucide-react';
import { AiChatbox } from './components/AiChatbox';
import type { BagEntry } from './components/BagAndQuickView';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteFooter } from './components/SiteFooter';
import { StorefrontHome } from './components/StorefrontHome';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { GADGETS, GadgetProduct } from './data/mockups';

const AuthModal = React.lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const BagDrawer = React.lazy(() =>
  import('./components/BagAndQuickView').then((m) => ({ default: m.BagDrawer }))
);
const QuickViewModal = React.lazy(() =>
  import('./components/BagAndQuickView').then((m) => ({ default: m.QuickViewModal }))
);

const GADGET_MAP = new Map<string, GadgetProduct>(GADGETS.map((g) => [g.id, g]));
const BAG_STORAGE_KEY = 'ascendx-bag-v1';
const WISHLIST_STORAGE_KEY = 'ascendx-wishlist-v1';
const DEFAULT_COMPARE_IDS = [
  'apple-iphone-16-pro-max',
  'samsung-galaxy-s25-ultra',
  'xiaomi-15-ultra',
];

function loadInitialBag(): BagEntry[] {
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialWishlist(): string[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function StorefrontApp() {
  const {
    user,
    profile,
    emailVerified,
    profileReady,
    syncWishlistToCloud,
    loadCloudBag,
    upsertCloudBagItem,
    deleteCloudBagItem,
    clearCloudBag,
    recordOrder,
  } = useAuth();

  const [bagOpen, setBagOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<GadgetProduct | null>(null);
  const [bag, setBag] = useState<BagEntry[]>(loadInitialBag);
  const [wishlistIds, setWishlistIds] = useState<string[]>(loadInitialWishlist);
  const [compareIds, setCompareIds] = useState<string[]>(DEFAULT_COMPARE_IDS);
  const [toast, setToast] = useState<string | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // ignore storage quota errors
    }
  }, [bag]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlistIds]);

  // One-time cloud hydration when a verified user signs in
  useEffect(() => {
    if (!user || !emailVerified || !profileReady || !profile) {
      if (!user) syncedUidRef.current = null;
      return;
    }
    if (syncedUidRef.current === user.uid) return;
    syncedUidRef.current = user.uid;

    // Merge wishlist: union of local guest items + cloud items
    setWishlistIds((prevLocal) => {
      const merged = Array.from(new Set([...profile.wishlistIds, ...prevLocal])).slice(0, 50);
      if (merged.length !== profile.wishlistIds.length) {
        void syncWishlistToCloud(merged);
      }
      return merged;
    });

    // Hydrate cloud bag
    void loadCloudBag()
      .then((cloudItems) => {
        if (cloudItems.length === 0) return;
        setBag((prevLocal) => {
          const map = new Map<string, BagEntry>();
          for (const entry of prevLocal) {
            map.set(entry.product.id, entry);
          }
          for (const item of cloudItems) {
            if (map.has(item.itemId)) continue;
            const catalogBase = GADGET_MAP.get(item.productId) ?? GADGETS[0];
            map.set(item.itemId, {
              product: {
                ...catalogBase,
                id: item.itemId,
                name: item.name || catalogBase.name,
                brand: item.brand || catalogBase.brand,
                price: item.priceUsd || catalogBase.price,
                image: item.image || catalogBase.image,
              },
              qty: item.qty,
            });
          }
          return Array.from(map.values());
        });
      })
      .catch(() => {
        // structured error already logged inside AuthContext
      });
  }, [user, emailVerified, profileReady, profile, loadCloudBag, syncWishlistToCloud]);

  const bagCount = useMemo(() => bag.reduce((s, e) => s + e.qty, 0), [bag]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  const resolveBaseProductId = useCallback((variantId: string): string => {
    const exact = GADGET_MAP.get(variantId);
    if (exact) return exact.id;
    const prefix = GADGETS.find((g) => variantId.startsWith(`${g.id}-`));
    return prefix ? prefix.id : variantId;
  }, []);

  const handleAddToBag = useCallback((product: GadgetProduct) => {
    let nextQty = 1;
    setBag((prev) => {
      const idx = prev.findIndex((e) => e.product.id === product.id);
      if (idx >= 0) {
        nextQty = Math.min(20, prev[idx].qty + 1);
        return prev.map((e, i) => (i === idx ? { ...e, qty: nextQty } : e));
      }
      return [...prev, { product, qty: 1 }];
    });
    if (user && emailVerified && profile) {
      void upsertCloudBagItem({
        itemId: product.id,
        productId: resolveBaseProductId(product.id),
        name: product.name,
        brand: product.brand,
        priceUsd: product.price,
        qty: nextQty,
        image: product.image,
      });
    }
    showToast(`Added ${product.name}`);
  }, [user, emailVerified, profile, upsertCloudBagItem, resolveBaseProductId, showToast]);

  const handleToggleWishlist = useCallback((id: string) => {
    const product = GADGET_MAP.get(id);
    setWishlistIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 50);
      if (user && emailVerified && profile) {
        void syncWishlistToCloud(next);
      }
      if (product) {
        showToast(exists ? `Removed ${product.name} from saved` : `Saved ${product.name}`);
      }
      return next;
    });
  }, [user, emailVerified, profile, syncWishlistToCloud, showToast]);

  const handleToggleCompare = useCallback((id: string) => {
    const product = GADGET_MAP.get(id);
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) {
          showToast('Keep at least 2 devices in comparison');
          return prev;
        }
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        showToast(
          product
            ? `Replaced oldest slot with ${product.name}`
            : 'Comparison supports up to 3 devices'
        );
        return [...prev.slice(1), id];
      }
      if (product) showToast(`Added ${product.name} to compare`);
      return [...prev, id];
    });
  }, [showToast]);

  const handleSetCompareSlot = useCallback((slotIndex: number, productId: string) => {
    setCompareIds((prev) => {
      const next = [...prev];
      while (next.length < 3) {
        const fallback = GADGETS.find((g) => !next.includes(g.id))?.id ?? GADGETS[0].id;
        next.push(fallback);
      }
      next[slotIndex] = productId;
      return next;
    });
  }, []);

  const handleUpdateQty = (id: string, delta: number) => {
    const target = bag.find((e) => e.product.id === id);
    if (!target) return;
    const nextQty = target.qty + delta;
    setBag((prev) =>
      prev
        .map((e) => (e.product.id === id ? { ...e, qty: Math.min(20, e.qty + delta) } : e))
        .filter((e) => e.qty > 0)
    );
    if (user && emailVerified && profile) {
      if (nextQty <= 0) {
        void deleteCloudBagItem(id);
      } else {
        void upsertCloudBagItem({
          itemId: target.product.id,
          productId: resolveBaseProductId(target.product.id),
          name: target.product.name,
          brand: target.product.brand,
          priceUsd: target.product.price,
          qty: Math.min(20, nextQty),
          image: target.product.image,
        });
      }
    }
  };

  const handleRemove = (id: string) => {
    setBag((prev) => prev.filter((e) => e.product.id !== id));
    if (user && emailVerified && profile) {
      void deleteCloudBagItem(id);
    }
  };

  const handleClearBag = () => {
    const ids = bag.map((e) => e.product.id);
    setBag([]);
    if (user && emailVerified && profile && ids.length > 0) {
      void clearCloudBag(ids);
    }
  };

  const handlePlaceOrder = async (payload: {
    orderNo: string;
    deliveryLabel: string;
    paymentMethod: string;
    subtotalUsd: number;
    shippingNgn: number;
    totalNgn: number;
    itemCount: number;
    itemsSummary: string;
  }) => {
    if (user && emailVerified && profile) {
      await recordOrder(payload);
    }
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const accountLabel = user
    ? (profile?.fullName || user.displayName || user.email || 'Account').split(' ')[0]
    : 'Sign In';

  return (
    <div className="min-h-screen flex flex-col bg-[#05060D] text-[#F5F8FF]">
      {/* Top Bar Contract: Brand / Nav / Actions */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 border-b border-white/8 bg-[#05060D]/90 backdrop-blur-md flex items-center justify-between gap-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="AscendX+ Tech Home"
        >
          <BrandLogo />
        </a>

        <nav className="hidden lg:flex items-center gap-7 text-[13.5px] font-medium text-[#A6B2CF]">
          <button
            type="button"
            onClick={() => scrollTo('categories')}
            className="hover:text-[#00F0FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() => scrollTo('gaming')}
            className="hover:text-[#FF2E93] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Gaming
          </button>
          <button
            type="button"
            onClick={() => scrollTo('compare')}
            className="hover:text-[#00F0FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Compare
          </button>
          <button
            type="button"
            onClick={() => scrollTo('audio')}
            className="hover:text-[#8B5CF6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Audio
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {wishlistIds.length > 0 && (
            <button
              type="button"
              onClick={() => scrollTo('categories')}
              aria-label={`${wishlistIds.length} saved items`}
              title={`${wishlistIds.length} saved items`}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#FF2E93]/35 bg-[#101426] text-[12.5px] font-semibold text-[#FF8DC2] hover:border-[#FF2E93] transition-colors cursor-pointer min-h-[40px]"
            >
              <Heart className="w-3.5 h-3.5 fill-[#FF2E93] text-[#FF2E93]" aria-hidden="true" />
              <span className="font-mono tabular-nums">{wishlistIds.length}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg border text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] max-w-[140px] ${
              user
                ? 'border-[#00F0FF]/55 bg-[#00F0FF]/10 text-[#00F0FF] hover:bg-[#00F0FF]/16'
                : 'border-white/14 bg-[#101426] text-[#E9EFFD] hover:border-[#00F0FF] hover:text-[#00F0FF]'
            }`}
          >
            <User className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline truncate">{accountLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-[13px] font-bold text-[#05070D] bg-[#00F0FF] hover:bg-[#52F5FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] neon-glow-btn"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Bag</span>
            {bagCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded bg-black/15">
                {bagCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        <StorefrontHome
          onQuickView={setQuickViewProduct}
          onAddToBag={handleAddToBag}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          compareIds={compareIds}
          onToggleCompare={handleToggleCompare}
          onSetCompareSlot={handleSetCompareSlot}
        />
      </main>

      <SiteFooter
        onNavigateSection={scrollTo}
        onOpenAccount={() => setAuthOpen(true)}
        onOpenBag={() => setBagOpen(true)}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#0C0F1D] border border-[#00F0FF]/55 text-[13px] font-medium text-white shadow-[0_0_24px_-6px_rgba(0,240,255,0.55)] whitespace-nowrap"
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}

      <Suspense fallback={null}>
        {quickViewProduct && (
          <QuickViewModal
            product={quickViewProduct}
            onClose={() => setQuickViewProduct(null)}
            onAddToBag={handleAddToBag}
            isWishlisted={wishlistIds.includes(quickViewProduct.id)}
            onToggleWishlist={handleToggleWishlist}
          />
        )}
        {bagOpen && (
          <BagDrawer
            open={bagOpen}
            items={bag}
            onClose={() => setBagOpen(false)}
            onUpdateQty={handleUpdateQty}
            onRemove={handleRemove}
            onClear={handleClearBag}
            onPlaceOrder={handlePlaceOrder}
          />
        )}
        {authOpen && (
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onToast={showToast} />
        )}
      </Suspense>
      <AiChatbox onQuickView={setQuickViewProduct} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CurrencyProvider>
          <StorefrontApp />
        </CurrencyProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
