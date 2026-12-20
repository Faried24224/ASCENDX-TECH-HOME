import React, { useState } from 'react';
import {
  ArrowUp,
  Check,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { BrandLogo } from './BrandLogo';

interface SiteFooterProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenAccount: () => void;
  onOpenBag: () => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  onNavigateSection,
  onOpenAccount,
  onOpenBag,
}) => {
  const { ngnRate, status, lastUpdated } = useCurrency();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative border-t border-[#00F0FF]/18 bg-[#04050B] text-[#A6B2CF] overflow-hidden">
      {/* Subtle Neon Ambient Footer Glow */}
      <div
        className="pointer-events-none absolute -bottom-32 left-1/2 -translate-x-1/2 w-[720px] h-[280px] rounded-full opacity-20 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse, rgba(0,240,255,0.4) 0%, rgba(139,92,246,0.3) 45%, rgba(255,46,147,0.18) 72%, transparent 85%)',
        }}
        aria-hidden="true"
      />

      <div className="relative max-w-[1280px] mx-auto px-5 sm:px-8 pt-14 pb-8">
        {/* Newsletter & Drop Alerts Strip */}
        <div className="rounded-3xl border border-white/10 bg-[#0A0D1B] p-6 sm:p-8 mb-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-[46ch]">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#00F0FF] mb-1.5">
              Drop Alerts &amp; Price Updates
            </p>
            <h2 className="text-[20px] sm:text-[22px] font-bold text-white tracking-tight">
              Get first access to flagship launches &amp; Naira price drops
            </h2>
            <p className="mt-1 text-[13.5px] text-[#98A6C7]">
              Be the first to know when new iPhone, Galaxy, Pixel, Xiaomi, and gaming bundles land
              in Kano &amp; nationwide.
            </p>
          </div>

          {subscribed ? (
            <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl border border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[13.5px] font-semibold text-[#E6FAFF] shrink-0">
              <Check className="w-4 h-4 text-[#00F0FF]" aria-hidden="true" />
              Subscribed to AscendX+ drop alerts
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto lg:min-w-[390px]"
            >
              <label className="relative flex-1">
                <span className="sr-only">Email address for product updates</span>
                <Mail
                  className="w-4 h-4 text-[#7D8AAD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#050712] border border-white/12 text-[13.5px] text-white placeholder-[#6D7A9C] min-h-[44px]"
                />
              </label>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-[13.5px] font-bold text-[#05070D] bg-[#00F0FF] hover:bg-[#52F5FF] transition-colors cursor-pointer whitespace-nowrap min-h-[44px] neon-glow-btn"
              >
                Notify Me
              </button>
            </form>
          )}
        </div>

        {/* Main 5-Column Footer Directory */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-12 gap-x-8 gap-y-10 pb-12 border-b border-white/8">
          {/* Brand & Nigerian Showroom Contact */}
          <div className="col-span-2 md:col-span-3 lg:col-span-4 pr-0 lg:pr-6">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                scrollToTop();
              }}
              className="inline-block cursor-pointer"
              aria-label="AscendX+ Tech Home"
            >
              <BrandLogo />
            </a>
            <p className="mt-4 text-[13.5px] leading-relaxed text-[#98A6C7] max-w-[38ch]">
              Authentic flagship smartphones, pro laptops, gaming hardware, and studio audio —
              verified with official specs, interactive 3D inspection, and live Nigerian Naira
              pricing.
            </p>

            <div className="mt-5 space-y-2.5 text-[13px] text-[#C8D4F0]">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#00F0FF] mt-0.5 shrink-0" aria-hidden="true" />
                <span>1B Medina Plaza Farm Centre, Kano, Nigeria</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#FF2E93] shrink-0" aria-hidden="true" />
                <a
                  href="tel:+2348161893982"
                  className="hover:text-[#00F0FF] transition-colors font-mono tabular-nums"
                >
                  +2348161893982
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#8B5CF6] shrink-0" aria-hidden="true" />
                <a
                  href="mailto:support@ascendxtech.ng"
                  className="hover:text-[#00F0FF] transition-colors"
                >
                  support@ascendxtech.ng
                </a>
              </p>
              <p className="flex items-center gap-2.5 text-[#98A6C7]">
                <Clock className="w-4 h-4 text-[#00F0FF] shrink-0" aria-hidden="true" />
                <span>Mon–Sat · 9:00 AM – 7:00 PM WAT</span>
              </p>
            </div>
          </div>

          {/* Shop Categories */}
          <div className="lg:col-span-2">
            <h3 className="text-[12.5px] font-bold uppercase tracking-[0.07em] text-white mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-[13px]">
              {['Smartphones', 'Laptops', 'Gaming', 'Audio', 'Wearables', 'Creator Gear'].map(
                (label) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateSection(
                          label === 'Gaming'
                            ? 'gaming'
                            : label === 'Audio'
                            ? 'audio'
                            : 'categories'
                        )
                      }
                      className="hover:text-[#00F0FF] transition-colors cursor-pointer text-left"
                    >
                      {label}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Popular Brands */}
          <div className="lg:col-span-2">
            <h3 className="text-[12.5px] font-bold uppercase tracking-[0.07em] text-white mb-4">
              Flagship Brands
            </h3>
            <ul className="space-y-2.5 text-[13px]">
              {[
                'Apple iPhone & Mac',
                'Samsung Galaxy',
                'Google Pixel',
                'Xiaomi Ultra',
                'Sony PlayStation',
                'Nintendo Switch',
                'ASUS ROG',
              ].map((brand) => (
                <li key={brand}>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('categories')}
                    className="hover:text-[#FF8DC2] transition-colors cursor-pointer text-left"
                  >
                    {brand}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care */}
          <div className="lg:col-span-2">
            <h3 className="text-[12.5px] font-bold uppercase tracking-[0.07em] text-white mb-4">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-[13px]">
              <li>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="hover:text-[#00F0FF] transition-colors cursor-pointer text-left"
                >
                  My Account &amp; Orders
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenBag}
                  className="hover:text-[#00F0FF] transition-colors cursor-pointer text-left"
                >
                  Shopping Bag
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('compare')}
                  className="hover:text-[#00F0FF] transition-colors cursor-pointer text-left"
                >
                  Compare Specifications
                </button>
              </li>
              <li>
                <span className="text-[#8E9BBA]">Same-Day Kano Delivery</span>
              </li>
              <li>
                <span className="text-[#8E9BBA]">Nationwide Air Courier</span>
              </li>
              <li>
                <span className="text-[#8E9BBA]">Official Brand Warranty</span>
              </li>
            </ul>
          </div>

          {/* Guarantees & Legal */}
          <div className="lg:col-span-2">
            <h3 className="text-[12.5px] font-bold uppercase tracking-[0.07em] text-white mb-4">
              Store Standards
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#98A6C7]">
              <li className="flex items-start gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00F0FF] mt-0.5 shrink-0" aria-hidden="true" />
                <span>Factory-sealed authentic serials</span>
              </li>
              <li className="flex items-start gap-2">
                <Truck className="w-3.5 h-3.5 text-[#8B5CF6] mt-0.5 shrink-0" aria-hidden="true" />
                <span>Insured 48-hour nationwide shipping</span>
              </li>
              <li className="flex items-start gap-2">
                <CreditCard className="w-3.5 h-3.5 text-[#FF2E93] mt-0.5 shrink-0" aria-hidden="true" />
                <span>Flexible card, transfer &amp; POD options</span>
              </li>
            </ul>
            <div className="mt-5 pt-4 border-t border-white/8 space-y-1.5 text-[12px] text-[#7D8AAD]">
              <p>Privacy Policy · Terms of Use</p>
              <p>14-Day Sealed Return Guarantee</p>
            </div>
          </div>
        </div>

        {/* Payment Methods & Live FX Rate Strip */}
        <div className="py-6 border-b border-white/8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-[12px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#7D8AAD] mr-1 font-medium">Accepted payments:</span>
            {['Paystack', 'Flutterwave', 'Bank Transfer', 'Pay on Delivery', 'Visa / Mastercard'].map(
              (method) => (
                <span
                  key={method}
                  className="px-2.5 py-1 rounded-lg bg-[#0C0F1D] border border-white/10 text-[#D8E2F8] font-medium"
                >
                  {method}
                </span>
              )
            )}
          </div>

          <div className="text-[#98A6C7] font-mono tabular-nums">
            Live FX:{' '}
            <span className="text-[#00F0FF] font-semibold">
              $1 = ₦{ngnRate.toLocaleString('en-NG', { maximumFractionDigits: 2 })}
            </span>{' '}
            <span className="text-[#6D7A9C]">
              ({status === 'live' ? `updated ${lastUpdated}` : 'reference rate'})
            </span>
          </div>
        </div>

        {/* Bottom Legal Bar & Back to Top */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#7D8AAD]">
          <p>© {new Date().getFullYear()} AscendX+ Tech Home. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <span>Kano · Lagos · Abuja · Port Harcourt</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/12 bg-[#0C0F1D] text-[#E9EFFD] hover:border-[#00F0FF] hover:text-[#00F0FF] transition-colors cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              Back to top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
