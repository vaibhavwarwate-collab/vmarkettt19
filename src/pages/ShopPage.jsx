import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search, Star, RotateCcw } from 'lucide-react';
import ProductCard from '../components/ProductCard.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../lib/format.js';

const CATEGORIES = [
  { id: 'all', label: 'All Products' },
  { id: 'shoes', label: 'Shoes' },
  { id: 'footwear', label: 'Footwear' },
  { id: 'mobiles', label: 'Mobiles' },
  { id: 'laptops', label: 'Laptops' },
  { id: 'earphones', label: 'Earphones' },
  { id: 'tablets', label: 'Tablets' },
  { id: 'clothing', label: 'Clothing' },
  { id: 'accessories', label: 'Accessories' },
];

export default function ShopPage() {
  const { products, productsLoading } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const category = searchParams.get('category') || 'all';
  const query = searchParams.get('q') || '';
  const selectedBrand = searchParams.get('brand') || '';
  const sort = searchParams.get('sort') || 'featured';

  const [localQuery, setLocalQuery] = useState(query);
  const [maxPrice, setMaxPrice] = useState(150000);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);

  useEffect(() => {
    setLocalQuery(query);
  }, [query]);

  const allBrands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))).sort(),
    [products]
  );

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'featured') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
    setLocalQuery('');
    setMaxPrice(150000);
    setMinRating(0);
    setInStockOnly(false);
  };

  const filtered = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (selectedBrand && p.brand.toLowerCase() !== selectedBrand.toLowerCase()) return false;
      if (p.price > maxPrice) return false;
      if (minRating > 0 && p.rating < minRating) return false;
      if (inStockOnly && p.stock < 1) return false;
      if (q) {
        const hay = `${p.title} ${p.brand} ${p.category} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (sort) {
      case 'price_asc':
        list = [...list].sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        list = [...list].sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        list = [...list].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'discount':
        list = [...list].sort((a, b) => b.discountPercent - a.discountPercent);
        break;
      case 'newest':
        list = [...list].sort((a, b) => b.id - a.id);
        break;
      default:
        list = [...list].sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
    }
    return list;
  }, [products, category, selectedBrand, maxPrice, minRating, inStockOnly, localQuery, sort]);

  const activeCategoryLabel =
    CATEGORIES.find((c) => c.id === category)?.label || 'All Products';

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#141716]">Filters</h3>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent)] hover:underline"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      {/* Category */}
      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#646b68]">
          Category
        </h4>
        <div className="flex flex-col gap-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => updateParam('category', c.id)}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${
                category === c.id
                  ? 'bg-[var(--brand)] text-white'
                  : 'text-[#2c322f] hover:bg-[#f2f3f2]'
              }`}
            >
              <span>{c.label}</span>
              <span
                className={`text-xs ${category === c.id ? 'text-white/75' : 'text-[#8a908d]'}`}
              >
                {c.id === 'all'
                  ? products.length
                  : products.filter((p) => p.category === c.id).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#646b68]">Max Price</h4>
          <span className="text-xs font-extrabold text-[var(--brand)]">
            {formatINR(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={2000}
          max={150000}
          step={1000}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[var(--brand)]"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[#7a817d]">
          <span>₹2,000</span>
          <span>₹1,50,000</span>
        </div>
      </div>

      {/* Brand */}
      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#646b68]">
          Brand
        </h4>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => updateParam('brand', '')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              !selectedBrand
                ? 'bg-[var(--brand)] text-white'
                : 'border border-[#e4e5e3] bg-white text-[#333] hover:border-[var(--brand)]'
            }`}
          >
            All
          </button>
          {allBrands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => updateParam('brand', selectedBrand === b ? '' : b)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                selectedBrand.toLowerCase() === b.toLowerCase()
                  ? 'bg-[var(--brand)] text-white'
                  : 'border border-[#e4e5e3] bg-white text-[#333] hover:border-[var(--brand)]'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* Rating */}
      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#646b68]">
          Minimum Rating
        </h4>
        <div className="flex flex-wrap gap-2">
          {[0, 4.0, 4.5, 4.8].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setMinRating(r)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                minRating === r
                  ? 'bg-[var(--accent)] text-white'
                  : 'border border-[#e4e5e3] bg-white text-[#333]'
              }`}
            >
              {r === 0 ? 'Any' : (
                <>
                  <Star className="h-3 w-3 fill-current" /> {r}+
                </>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* In Stock */}
      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#e6e7e5] bg-[#f8f8f7] p-3">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="h-4 w-4 accent-[var(--brand)]"
        />
        <span className="text-sm font-semibold text-[#141716]">In stock only</span>
      </label>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      {/* Page Banner Header */}
      <div className="rounded-[28px] hero-grid-bg bg-[var(--brand)] px-6 py-8 sm:px-10 sm:py-10 text-white mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F7B917]">
          VMarkettt Marketplace
        </p>
        <div className="mt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {activeCategoryLabel}
            </h1>
            <p className="mt-1 text-sm text-white/80">
              Showing {filtered.length} verified products ready for fast doorstep delivery.
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#646b68]" />
            <input
              type="text"
              value={localQuery}
              onChange={(e) => {
                setLocalQuery(e.target.value);
                updateParam('q', e.target.value);
              }}
              placeholder="Search inside catalog..."
              className="w-full rounded-full bg-white pl-10 pr-4 py-2.5 text-sm font-medium text-[#141716] placeholder:text-[#888e8b] outline-none shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 rounded-[26px] border border-[#e8e9e7] bg-[#fafafa] p-5">
            {FilterPanel}
          </div>
        </aside>

        {/* Product Grid Column */}
        <div className="lg:col-span-9">
          {/* Toolbar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex lg:hidden items-center gap-2 rounded-full border border-[#dadbda] bg-white px-4 py-2 text-sm font-bold text-[#141716]"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {selectedBrand && (
                <button
                  type="button"
                  onClick={() => updateParam('brand', '')}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-bold text-[var(--brand)]"
                >
                  {selectedBrand} <X className="h-3 w-3" />
                </button>
              )}
              {category !== 'all' && (
                <button
                  type="button"
                  onClick={() => updateParam('category', 'all')}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]"
                >
                  {activeCategoryLabel} <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <label htmlFor="sort-select" className="text-xs font-bold text-[#646b68] hidden sm:inline">
                Sort by:
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="rounded-full border border-[#d8dad8] bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#141716] outline-none focus:border-[var(--brand)]"
              >
                <option value="featured">Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
                <option value="discount">Biggest Discount</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>
          </div>

          {productsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-[340px] animate-pulse rounded-[26px] bg-[#f2f3f2]" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-[28px] border border-dashed border-[#d5d7d5] bg-[#fafafa] px-6 py-16 text-center">
              <p className="text-lg font-extrabold text-[#141716]">No products match those filters</p>
              <p className="mt-1 text-sm text-[#646b68]">
                Try clearing a filter or broadening your search term.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-full bg-[var(--brand)] px-6 py-2.5 text-sm font-bold text-white"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-[75] lg:hidden">
          <div
            className="absolute inset-0 bg-black/45"
            onClick={() => setMobileFilterOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-[min(330px,86vw)] overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#ecece9]">
              <h2 className="text-base font-extrabold text-[#141716]">Filter Products</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f4f2]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            {FilterPanel}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-6 w-full rounded-full bg-[var(--brand)] py-3 text-sm font-bold text-white"
            >
              Show {filtered.length} Results
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
