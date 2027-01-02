import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Sparkles,
  Truck,
  Store,
  ArrowRight,
  GraduationCap,
  MapPin,
  Mail,
  Code2,
} from 'lucide-react';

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
          Developed by <strong className="text-white">Mr. Vaibhav Warwate</strong>, a student from DYP Talsande, Kolhapur, Maharashtra, with a great vision of empowering e-commerce. VMarkettt brings together smartphones, laptops, earphones, tablets, shoes, footwear, clothing brands, and peer-to-peer selling inside a clean, responsive Forest Green, Royal Maroon, and crisp white design system.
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

      {/* Developer Spotlight Card */}
      <section className="rounded-[30px] border border-[#e7e8e6] bg-gradient-to-br from-[#fafafa] via-white to-[#f8ecef]/60 p-7 sm:p-10 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 sm:gap-5">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand)] text-2xl font-extrabold text-white shadow-md ring-4 ring-[#F7B917]/50">
              VW
            </span>
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                <Code2 className="h-3.5 w-3.5" /> Developed By
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141716]">
                Mr. Vaibhav Warwate
              </h2>
              <p className="max-w-2xl text-sm sm:text-base text-[#4f5652] leading-relaxed">
                A student from <strong>DYP Talsande, Kolhapur, Maharashtra</strong>, with a great vision of empowering e-commerce — building accessible, fast, and modern online buying &amp; selling experiences for everyday users and local sellers.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold text-[#555c58]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e5e3] bg-white px-3.5 py-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-[var(--brand)]" />
                  DYP Talsande
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e5e3] bg-white px-3.5 py-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Kolhapur, Maharashtra
                </span>
                <a
                  href="mailto:vaibhavwarwate@gmail.com"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e5e3] bg-white px-3.5 py-1.5 text-[var(--brand)] hover:border-[var(--brand)] transition"
                >
                  <Mail className="h-3.5 w-3.5" />
                  vaibhavwarwate@gmail.com
                </a>
              </div>
            </div>
          </div>

          <a
            href="mailto:vaibhavwarwate@gmail.com?subject=VMarkettt%20Support"
            className="inline-flex shrink-0 self-start md:self-center items-center gap-2 rounded-full bg-[var(--brand)] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-deep)] transition"
          >
            <Mail className="h-4 w-4" />
            Contact Support
          </a>
        </div>
      </section>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { icon: ShieldCheck, title: 'Supabase Auth Security', desc: 'Gmail OTP / Magic Link and Password authentication backed by Row Level Security.' },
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
