import React from 'react';
import { Box, Plus, Scale, X } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { GADGETS, GadgetProduct } from '../data/mockups';
import { SafeImage } from './SafeImage';

interface CompareSectionProps {
  compareIds: string[];
  onSetCompareSlot: (slotIndex: number, productId: string) => void;
  onRemoveCompare: (productId: string) => void;
  onQuickView: (product: GadgetProduct) => void;
  onAddToBag: (product: GadgetProduct) => void;
}

const COMPARE_ROWS: { label: string; keys: string[] }[] = [
  { label: 'Display', keys: ['Display', 'Screen'] },
  { label: 'Chipset', keys: ['Chipset', 'Processor', 'Chip', 'CPU'] },
  { label: 'Memory & Storage', keys: ['Storage', 'Memory', 'RAM'] },
  { label: 'Rear Cameras', keys: ['Rear Cameras', 'Camera', 'Optics', 'Sensor'] },
  { label: 'Battery & Charge', keys: ['Battery', 'Power', 'Playback', 'Charging'] },
  { label: 'Dimensions & Weight', keys: ['Weight', 'Dimensions', 'Build', 'Material'] },
];

const GADGET_MAP = new Map<string, GadgetProduct>(GADGETS.map((g) => [g.id, g]));
const COMPARE_OPTIONS = GADGETS.map((g) => (
  <option key={g.id} value={g.id}>
    {g.brand} · {g.name}
  </option>
));

function getSpecValue(product: GadgetProduct, keys: string[]): string {
  for (const k of keys) {
    const row = product.detailedSpecs.find((s) =>
      s.label.toLowerCase().includes(k.toLowerCase())
    );
    if (row) return row.value;
  }
  return '—';
}

export const CompareSection: React.FC<CompareSectionProps> = React.memo(({
  compareIds,
  onSetCompareSlot,
  onRemoveCompare,
  onQuickView,
  onAddToBag,
}) => {
  const { formatNaira } = useCurrency();
  const slots = [0, 1, 2].map((idx) =>
    GADGET_MAP.get(compareIds[idx]) ?? GADGETS[idx]
  );

  return (
    <section
      id="compare"
      className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-16 pb-16 border-b border-white/8 scroll-mt-20"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.08em] text-[#00F0FF] mb-1.5 flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            Side-by-Side Comparison
          </p>
          <h2 className="text-[clamp(1.65rem,2.8vw,2.25rem)] font-bold text-white tracking-tight">
            Compare official specs live in Naira
          </h2>
          <p className="mt-1.5 text-[14px] text-[#A6B2CF]">
            Swap any column below or click the compare icon on any product card to stack up to 3
            devices side by side.
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-[#00F0FF]/20 bg-[#0C0F1D] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/10 bg-[#090C19]">
                <th className="w-[180px] p-5 align-bottom text-[12px] font-semibold uppercase tracking-[0.06em] text-[#8895B6]">
                  Device
                </th>
                {slots.map((product, idx) => (
                  <th key={`${idx}-${product.id}`} className="p-5 align-top border-l border-white/8 w-[28%]">
                    <div className="flex items-center gap-2 mb-3">
                      <label className="flex-1 min-w-0">
                        <span className="sr-only">Choose device for column {idx + 1}</span>
                        <select
                          value={product.id}
                          onChange={(e) => onSetCompareSlot(idx, e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#10152B] border border-white/12 text-[12.5px] font-semibold text-white cursor-pointer"
                        >
                          {COMPARE_OPTIONS}
                        </select>
                      </label>
                      {compareIds.length > 2 && compareIds.includes(product.id) && (
                        <button
                          type="button"
                          onClick={() => onRemoveCompare(product.id)}
                          aria-label={`Remove ${product.name} from comparison`}
                          className="p-2 rounded-lg border border-white/10 text-[#98A6C7] hover:text-white hover:border-[#FF2E93] cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickView(product)}
                      className="group relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-white/8 mb-3 block cursor-pointer"
                    >
                      <SafeImage
                        src={product.image}
                        alt={product.imageAlt}
                        wrapperClassName="w-full h-full"
                        className="transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    </button>

                    <p className="text-[11.5px] font-semibold text-[#00F0FF]">{product.brand}</p>
                    <p className="text-[16px] font-bold text-white truncate">{product.name}</p>
                    <p className="text-[15px] font-mono tabular-nums font-semibold text-[#FF8DC2] mt-1">
                      {formatNaira(product.price)}
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onQuickView(product)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#00F0FF]/40 text-[12px] font-semibold text-[#00F0FF] hover:bg-[#00F0FF]/12 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Box className="w-3.5 h-3.5" aria-hidden="true" />
                        3D View
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToBag(product)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00F0FF] text-[12px] font-bold text-[#05070D] hover:bg-[#52F5FF] transition-colors cursor-pointer whitespace-nowrap neon-glow-btn"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Bag
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-[13px]">
              <tr className="bg-[#0B0F20]/70">
                <td className="px-5 py-3.5 font-semibold text-[#98A6C7]">Rating</td>
                {slots.map((p, idx) => (
                  <td
                    key={`rating-${idx}-${p.id}`}
                    className="px-5 py-3.5 border-l border-white/8 text-white font-mono tabular-nums"
                  >
                    {p.rating} / 5 ({p.reviewCount} reviews)
                  </td>
                ))}
              </tr>
              {COMPARE_ROWS.map((row) => (
                <tr key={row.label} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3.5 font-semibold text-[#98A6C7] align-top">
                    {row.label}
                  </td>
                  {slots.map((p, idx) => (
                    <td
                      key={`${row.label}-${idx}-${p.id}`}
                      className="px-5 py-3.5 border-l border-white/8 text-[#E9EFFD] leading-snug align-top tabular-nums"
                    >
                      {getSpecValue(p, row.keys)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
});
CompareSection.displayName = 'CompareSection';
