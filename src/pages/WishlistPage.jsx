import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function WishlistPage() {
  const { products, wishlistIds } = useStore();
  const likedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7A1E34]">
            Saved Items
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
            Your Wishlist ({likedProducts.length})
          </h1>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 rounded-full border border-[#d7d8d6] px-5 py-2.5 text-sm font-bold text-[#141716] hover:border-[var(--brand)] hover:text-[var(--brand)]"
        >
          Explore More <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {likedProducts.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-[#d6d8d6] bg-[#fafafa] py-20 px-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#f8ecef] text-[#7A1E34]">
            <Heart className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-[#141716]">No liked products yet</h2>
          <p className="mt-1 text-sm text-[#646b68]">
            Tap the heart icon on any product to save your favorites here.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-7 py-3 text-sm font-bold text-white"
          >
            Start Exploring
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {likedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
