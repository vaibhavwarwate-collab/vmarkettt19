import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, Truck, Store, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10 py-8 sm:py-14 space-y-12">
      <div className="rounded-[34px] hero-grid-bg bg-[var(--brand)] p-8 sm:p-14 text-white">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5 text-[#F7B917]" /> About VMarkettt
        </span>
        <h1 className="mt-4 max-w-3xl text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
          Modern commerce designed for speed, trust &amp; everyday style.
        </h1>
        <p className="mt-4 max-w-2xl text-sm sm:text-base text-white/80 leading-relaxed">
          Built by Vaibhav as CodeAlpha Internship Task 1, VMarkettt brings together the best parts of multi-category Indian marketplaces — smartphones, laptops, earphones, tablets, shoes, footwear, clothing brands, and peer-to-peer selling — inside a clean, responsive Forest Green, Royal Maroon, and crisp white design system.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#F7B917] px-6 py-3 text-sm font-extrabold text-[#141716]"
          >
            Explore Catalog <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/sell"
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white"
          >
            Start Selling
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { icon: ShieldCheck, title: 'Email + OTP Security', desc: 'Passwordless 6-digit OTP authentication backed by hashed tokens in SQLite.' },
          { icon: Store, title: 'Buy & Sell Platform', desc: 'Shop curated collections or publish your own products directly into the catalog.' },
          { icon: Truck, title: 'Order Processing', desc: 'Real stock deduction, coupon validation, checkout flow, and status tracking.' },
          { icon: Sparkles, title: 'Fully Responsive', desc: 'Engineered cleanly for mobile phones, tablets, laptops, and wide desktop screens.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-[26px] border border-[#e7e8e6] bg-[#fafafa] p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold text-[#141716]">{title}</h2>
            <p className="mt-1.5 text-sm text-[#646b68] leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-[28px] border border-[#e7e8e6] bg-white p-7 sm:p-10">
        <h2 className="text-2xl font-extrabold text-[#141716]">Tech Stack Powering VMarkettt</h2>
        <div className="mt-5 grid sm:grid-cols-3 gap-4 text-sm">
          <div className="rounded-2xl bg-[#f7f7f6] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand)]">Frontend</p>
            <p className="mt-1 font-extrabold text-[#141716]">React 19 + Vite + Tailwind CSS v4</p>
            <p className="mt-1 text-[#646b68]">Client-side routing, context store, slide-over cart, live search, and dual Green/Maroon theme.</p>
          </div>
          <div className="rounded-2xl bg-[#f7f7f6] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7A1E34]">Backend &amp; Auth</p>
            <p className="mt-1 font-extrabold text-[#141716]">Supabase Auth + Postgres RPCs</p>
            <p className="mt-1 text-[#646b68]">Email OTP/Magic Link &amp; Password Auth, atomic order transactions, coupon checks, and Row Level Security.</p>
          </div>
          <div className="rounded-2xl bg-[#f7f7f6] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand)]">Database &amp; Storage</p>
            <p className="mt-1 font-extrabold text-[#141716]">Supabase Postgres + Storage</p>
            <p className="mt-1 text-[#646b68]">Cloud Postgres storing products, profiles, cart, wishlist, reviews, orders, inquiries, and seller-uploaded images.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
