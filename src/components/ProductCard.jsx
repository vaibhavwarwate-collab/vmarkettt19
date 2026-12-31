import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../lib/format.js';

const STUDIO_CUTOUT_REGEX = /\/(shoe-mint|shoe-black-orange|shoe-high-maroon|shoe-white-green|phone-maroon|phone-green|phone-green-alt|headphones-maroon|earbuds-white)\./i;

export default function ProductCard({ product, compact = false }) {
  const { wishlistIds, toggleWishlist, addToCart } = useStore();
  const liked = wishlistIds.includes(product.id);
  const isStudioCutout = STUDIO_CUTOUT_REGEX.test(product.image || '');

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, { quantity: 1 });
  };

  return (
    <div className="group flex h-full flex-col rounded-[26px] border border-[#ebebea] bg-[#f7f7f6] p-4 sm:p-5 transition-all duration-300 hover:border-[#d5d8d6] hover:bg-white hover:shadow-xl hover:shadow-black/5">
      {/* Top Row: Title + Subtitle + Wishlist Heart */}
      <div className="flex items-start justify-between gap-2.5">
        <Link to={`/product/${product.slug}`} className="min-w-0 flex-1">
          <h3 className="truncate text-[16px] sm:text-[17px] font-bold tracking-tight text-[#141716] group-hover:text-[var(--brand)] transition-colors">
            {product.title}
          </h3>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#727975]">
            <span>{product.subLabel}</span>
            {product.discountPercent >= 15 && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                -{product.discountPercent}%
              </span>
            )}
          </div>
        </Link>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={liked ? `Remove ${product.title} from wishlist` : `Like ${product.title}`}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-90 ${
            liked
              ? 'border-[#7A1E34]/20 bg-[#7A1E34]/10 text-[#7A1E34]'
              : 'border-[#e4e5e3] bg-white text-[#141716] hover:border-[#7A1E34]/40 hover:text-[#7A1E34]'
          }`}
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Centered Product Visual */}
      <Link
        to={`/product/${product.slug}`}
        className={`relative my-3 sm:my-4 flex items-center justify-center overflow-hidden rounded-2xl bg-[#f7f7f6] ${
          compact ? 'aspect-[4/3]' : 'aspect-square'
        }`}
      >
        <img
          src={product.image}
          alt={product.title}
          loading="lazy"
          className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-105 ${
            isStudioCutout
              ? 'object-contain p-1 mix-blend-multiply'
              : 'object-cover object-center'
          }`}
        />
        {product.stock === 0 && (
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-black/75 py-1 text-center text-xs font-semibold text-white">
            Out of Stock
          </span>
        )}
      </Link>

      {/* Bottom Row: Price + Rating + Add to Cart Pill */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
          <span className="text-[16px] sm:text-[17px] font-extrabold tracking-tight text-[#141716]">
            {formatINR(product.price)}
          </span>
          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#646b68]">
            <Star className="h-3.5 w-3.5 fill-[#F7B917] text-[#F7B917]" />
            <span className="font-semibold text-[#141716]">{product.rating}</span>
            <span>({product.reviewCount})</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={product.stock === 0}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#dadbda] bg-white px-3.5 py-2 text-[12px] font-bold text-[#141716] transition hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-white active:scale-95 disabled:opacity-45 disabled:pointer-events-none"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>Add to Cart</span>
        </button>
      </div>
    </div>
  );
}
