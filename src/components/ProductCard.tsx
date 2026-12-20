import React from 'react';
import { Box, Heart, Plus, Scale } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { GadgetProduct } from '../data/mockups';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: GadgetProduct;
  accentHex?: string;
  onQuickView: (product: GadgetProduct) => void;
  onAddToBag: (product: GadgetProduct) => void;
  surfaceHex?: string;
  isWishlisted?: boolean;
  onToggleWishlist?: (id: string) => void;
  isComparing?: boolean;
  onToggleCompare?: (id: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  accentHex = '#00F0FF',
  onQuickView,
  onAddToBag,
  surfaceHex = '#0E1224',
  isWishlisted = false,
  onToggleWishlist,
  isComparing = false,
  onToggleCompare,
}) => {
  const { formatNaira } = useCurrency();

  return (
    <article
      className="group flex flex-col rounded-2xl border border-white/8 overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-[#00F0FF]/55 neon-card-hover focus-within:border-[#00F0FF]/55"
      style={{ backgroundColor: surfaceHex }}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="relative w-full h-full overflow-hidden text-left cursor-pointer focus-visible:outline-offset-[-2px] block"
          aria-label={`Inspect ${product.brand} ${product.name} in 3D and view official specs`}
        >
          <SafeImage
            src={product.image}
            alt={product.imageAlt}
            fallbackLabel={product.name}
            wrapperClassName="w-full h-full"
            className="transition-transform duration-500 group-hover:scale-[1.05]"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#05060D]/82 via-[#05060D]/12 to-transparent pointer-events-none transition-opacity duration-200 group-hover:from-[#05060D]/96 group-hover:via-[#05060D]/68"
            aria-hidden="true"
          />

          {/* Hover / Focus Official Spec Highlight Overlay */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 p-4 opacity-0 translate-y-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0"
          >
            <p className="text-[11px] font-semibold tracking-wide text-[#00F0FF] mb-2 flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5" aria-hidden="true" />
              Official specs · Click for 3D model
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {product.specs.map((spec) => (
                <span
                  key={spec}
                  className="text-[11.5px] font-mono tabular-nums font-medium text-[#F5F8FF] bg-[#0B0F21]/92 border border-[#00F0FF]/40 rounded-lg px-2 py-1 truncate shadow-[0_0_12px_-4px_rgba(0,240,255,0.45)]"
                >
                  {spec}
                </span>
              ))}
            </div>
          </div>
        </button>

        {/* Compact Top-Right Actions (Wishlist & Compare) */}
        {(onToggleWishlist || onToggleCompare) && (
          <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
            {onToggleCompare && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCompare(product.id);
                }}
                aria-label={isComparing ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
                aria-pressed={isComparing}
                title={isComparing ? 'In comparison' : 'Compare specs'}
                className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                  isComparing
                    ? 'bg-[#00F0FF] border-[#00F0FF] text-[#05070D]'
                    : 'bg-[#05060D]/80 border-white/15 text-[#D8E2F8] hover:border-[#00F0FF] hover:text-[#00F0FF]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            {onToggleWishlist && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleWishlist(product.id);
                }}
                aria-label={isWishlisted ? `Remove ${product.name} from saved items` : `Save ${product.name}`}
                aria-pressed={isWishlisted}
                title={isWishlisted ? 'Saved' : 'Save to wishlist'}
                className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'bg-[#FF2E93] border-[#FF2E93] text-white'
                    : 'bg-[#05060D]/80 border-white/15 text-[#D8E2F8] hover:border-[#FF2E93] hover:text-[#FF8DC2]'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-white' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-2 text-[12px] text-[#98A6C7] mb-1.5">
          <span className="font-semibold text-[#C8D4F0]">{product.brand}</span>
          <span aria-hidden="true">·</span>
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>{product.availability}</span>
        </div>

        <button
          type="button"
          onClick={() => onQuickView(product)}
          className="text-left cursor-pointer"
        >
          <h3 className="text-[17px] font-semibold tracking-tight text-white group-hover:text-[#00F0FF] transition-colors">
            {product.name}
          </h3>
        </button>

        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#A6B2CF] line-clamp-2 flex-1">
          {product.summary}
        </p>

        {/* Key spec line that illuminates cyan on hover */}
        <p className="mt-3 text-[11.5px] font-mono tabular-nums text-[#8895B6] group-hover:text-[#00F0FF] transition-colors truncate">
          {product.specs.slice(0, 3).join(' · ')}
        </p>

        <div className="mt-3.5 pt-4 border-t border-white/8 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span
              className="text-[15.5px] font-semibold text-white tabular-nums font-mono block truncate"
              title={`Approx. $${product.price.toLocaleString()} USD`}
            >
              {formatNaira(product.price)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onAddToBag(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-bold text-[#05070D] transition-transform active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] neon-glow-btn"
            style={{ backgroundColor: accentHex }}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add to Bag
          </button>
        </div>
      </div>
    </article>
  );
};
