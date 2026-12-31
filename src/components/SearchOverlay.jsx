import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../lib/format.js';

const TRENDING = ['Sneakers', 'Phone', 'Laptop', 'Headphones', 'Hoodie', 'Watch', 'Tablet'];

export default function SearchOverlay() {
  const { searchOpen, setSearchOpen, products } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    if (searchOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  if (!searchOpen) return null;

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? products
        .filter(
          (p) =>
            p.title.toLowerCase().includes(trimmed) ||
            p.brand.toLowerCase().includes(trimmed) ||
            p.category.toLowerCase().includes(trimmed)
        )
        .slice(0, 6)
    : products.filter((p) => p.isPopular).slice(0, 4);

  const submitSearch = (e) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/shop${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center pt-16 sm:pt-24 px-4">
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-xs"
        onClick={() => setSearchOpen(false)}
      />
      <div className="relative w-full max-w-2xl animate-fade-up rounded-[28px] bg-white p-5 sm:p-6 shadow-2xl border border-[#e6e7e5]">
        <form onSubmit={submitSearch} className="flex items-center gap-3">
          <Search className="h-5 w-5 text-[#646b68] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mobiles, laptops, shoes, clothing, brands..."
            className="flex-1 bg-transparent text-[15px] sm:text-base font-medium text-[#141716] placeholder:text-[#8b918d] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-full p-1 text-[#646b68] hover:bg-[#f2f2f0]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="rounded-full bg-[#f3f3f1] px-3 py-1.5 text-xs font-bold text-[#141716] hover:bg-[#e7e8e6]"
          >
            Esc
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#eeeeec] pt-4">
          {TRENDING.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQuery(term)}
              className="rounded-full border border-[#e6e7e5] bg-[#f8f8f7] px-3 py-1 text-xs font-semibold text-[#333836] hover:border-[var(--brand)] hover:text-[var(--brand)] transition"
            >
              {term}
            </button>
          ))}
        </div>

        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#727975]">
              {trimmed ? `Results for "${query}"` : 'Popular right now'}
            </span>
            <button
              type="button"
              onClick={submitSearch}
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand)] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {matches.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#646b68]">
              No matching products found. Try searching for shoes, mobile, laptop, or hoodie.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[50vh] overflow-y-auto pr-1">
              {matches.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.slug}`}
                  onClick={() => setSearchOpen(false)}
                  className="flex items-center gap-3 rounded-2xl border border-[#eeeeec] bg-[#f9f9f8] p-2.5 transition hover:border-[var(--brand)]/40 hover:bg-white"
                >
                  <img
                    src={p.image}
                    alt={p.title}
                    className="h-14 w-14 rounded-xl bg-white object-contain p-1 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#141716]">{p.title}</p>
                    <p className="text-xs text-[#646b68] capitalize">{p.brand} · {p.category}</p>
                    <p className="mt-0.5 text-sm font-extrabold text-[var(--brand)]">
                      {formatINR(p.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
