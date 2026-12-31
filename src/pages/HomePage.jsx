import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  Smartphone,
  Laptop,
  Headphones,
  Tablet,
  Footprints,
  Shirt,
  Watch,
  LayoutGrid,
  Sparkles,
  Store,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../lib/format.js';

const HERO_SLIDES = [
  {
    id: 'shoes',
    brandTag: 'Nike · Puma · Adidas',
    topWord: 'DESIGN',
    bottomWord: 'HIGH QUALITY',
    productLabel: 'Solar Pulse & Dunk Retro Collection',
    ctaLabel: 'View Products',
    ctaTo: '/shop?category=shoes',
    bgClass: 'bg-[#154237]',
    chipColor: '#F7B917',
    featuredImage: '/images/shoe-mint.jpg',
    featuredFit: 'contain',
    sliceImages: [
      '/images/shoe-high-maroon.jpg',
      '/images/shoe-black-orange.jpg',
      '/images/hero-sneaker-yellow.jpg',
    ],
  },
  {
    id: 'mobiles',
    brandTag: 'Apple · OnePlus · Samsung',
    topWord: 'POWER',
    bottomWord: 'PRECISION',
    productLabel: 'AuraPhone 16 Pro Max · Deep Maroon Titanium',
    ctaLabel: 'Shop Mobiles',
    ctaTo: '/shop?category=mobiles',
    bgClass: 'bg-[#7A1E34]',
    chipColor: '#F7B917',
    featuredImage: '/images/phone-maroon.jpg',
    featuredFit: 'contain',
    sliceImages: [
      '/images/phone-green.jpg',
      '/images/watch-ultra.jpg',
      '/images/earbuds-white.jpg',
    ],
  },
  {
    id: 'laptops',
    brandTag: 'Apple · Lenovo Creators',
    topWord: 'CREATE',
    bottomWord: 'NO LIMITS',
    productLabel: 'ZenithBook Air 14" & StudioPro RTX 16"',
    ctaLabel: 'Explore Laptops',
    ctaTo: '/shop?category=laptops',
    bgClass: 'bg-[#113930]',
    chipColor: '#F7B917',
    featuredImage: '/images/laptop-silver.jpg',
    featuredFit: 'cover',
    sliceImages: [
      '/images/laptop-dark.jpg',
      '/images/tablet-slate.jpg',
      '/images/phone-green.jpg',
    ],
  },
  {
    id: 'earphones',
    brandTag: 'Sony · boAt · Spatial Audio',
    topWord: 'PURE',
    bottomWord: 'SOUND DROP',
    productLabel: 'AcousticOne Studio ANC · Velvet Maroon',
    ctaLabel: 'Shop Audio',
    ctaTo: '/shop?category=earphones',
    bgClass: 'bg-[#6A1B2F]',
    chipColor: '#F7B917',
    featuredImage: '/images/headphones-maroon.jpg',
    featuredFit: 'contain',
    sliceImages: [
      '/images/earbuds-white.jpg',
      '/images/phone-maroon.jpg',
      '/images/laptop-dark.jpg',
    ],
  },
  {
    id: 'clothing',
    brandTag: "Levi's · Roadster · Streetwear",
    topWord: 'REFINE',
    bottomWord: 'YOUR STYLE',
    productLabel: 'Maroon Heritage Hoodie & Forest Varsity',
    ctaLabel: 'Shop Clothing',
    ctaTo: '/shop?category=clothing',
    bgClass: 'bg-[#154237]',
    chipColor: '#F7B917',
    featuredImage: '/images/hoodie-maroon.jpg',
    featuredFit: 'cover',
    sliceImages: [
      '/images/jacket-forest.jpg',
      '/images/shirt-white.jpg',
      '/images/shoe-high-maroon.jpg',
    ],
  },
];

const QUICK_CATEGORIES = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'shoes', label: 'Shoes', icon: Footprints },
  { id: 'footwear', label: 'Footwear', icon: Footprints },
  { id: 'mobiles', label: 'Mobiles', icon: Smartphone },
  { id: 'laptops', label: 'Laptops', icon: Laptop },
  { id: 'earphones', label: 'Earphones', icon: Headphones },
  { id: 'tablets', label: 'Tablets', icon: Tablet },
  { id: 'clothing', label: 'Clothing', icon: Shirt },
  { id: 'accessories', label: 'Accessories', icon: Watch },
];

const BRANDS = ['Nike', 'Apple', 'Sony', 'Puma', 'Adidas', 'OnePlus', 'Samsung', 'Lenovo', "Levi's", 'Roadster', 'boAt'];

export default function HomePage() {
  const { products, productsLoading, openAuthModal } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];
  const prevSlide = () => setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const nextSlide = () => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);

  const popularProducts = useMemo(
    () => products.filter((p) => p.isPopular).slice(0, 6),
    [products]
  );

  const filteredArrivals = useMemo(() => {
    const pool =
      selectedCategory === 'all'
        ? products
        : products.filter((p) => p.category === selectedCategory);
    return pool.slice(0, 9);
  }, [products, selectedCategory]);

  const promoProduct = products.find((p) => p.slug === 'auraphone-16-pro-max') || products[0];

  return (
    <div className="bg-white">
      {/* HERO SECTION — White padded outer frame + rounded Forest Green / Maroon hero panel */}
      <section className="mx-auto max-w-[1440px] px-2.5 pt-2.5 sm:px-5 sm:pt-4 lg:px-7 lg:pt-5">
        <div
          className={`relative overflow-hidden rounded-[26px] sm:rounded-[34px] hero-grid-bg ${currentSlide.bgClass} text-white transition-colors duration-700 shadow-lg shadow-black/5`}
        >
          {/* Floating White Pill Navbar Inside Hero */}
          <Navbar variant="hero" />

          {/* Hero Content Canvas */}
          <div className="relative mx-auto max-w-[1280px] px-5 pb-7 pt-8 sm:px-10 sm:pb-10 sm:pt-10 lg:px-14 lg:pt-12 lg:pb-12">
            {/* Diagonal Editorial Cut-out Collage Behind Display Headline */}
            <div className="relative flex min-h-[340px] sm:min-h-[410px] lg:min-h-[440px] flex-col justify-center">
              {/* Background Diagonal Image Ribbons */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-90">
                <div className="flex items-center gap-3 sm:gap-5 -translate-x-2 sm:-translate-x-6">
                  {currentSlide.sliceImages.map((src, i) => (
                    <div
                      key={`${currentSlide.id}-${i}`}
                      className={`diag-slice overflow-hidden rounded-xl bg-white/95 shadow-2xl border border-white/25 transition-all duration-700 ${
                        i === 1
                          ? 'h-44 w-24 sm:h-72 sm:w-36 lg:h-80 lg:w-44 -translate-y-3'
                          : i === 0
                          ? 'h-40 w-20 sm:h-60 sm:w-32 lg:h-68 lg:w-36 translate-y-4 hidden sm:block'
                          : 'h-40 w-20 sm:h-64 sm:w-32 lg:h-72 lg:w-36 translate-y-1'
                      }`}
                    >
                      <img
                        src={src}
                        alt=""
                        aria-hidden="true"
                        className="diag-unskew h-full w-[155%] max-w-none -ml-[27.5%] object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Bold Editorial Typography Overlay */}
              <div className="relative z-10 flex flex-col gap-1 sm:gap-2">
                <span className="mb-1 inline-flex w-fit items-center rounded-full bg-white/15 backdrop-blur-xs px-3 py-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-white/90">
                  {currentSlide.brandTag}
                </span>
                <div className="flex items-center gap-4">
                  <h1 className="text-[clamp(2.8rem,8.5vw,6.8rem)] font-extrabold leading-[0.92] tracking-[-0.035em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.42)]">
                    {currentSlide.topWord}
                  </h1>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-baseline gap-3 sm:gap-5 sm:pl-[16%] lg:pl-[20%]">
                    <span className="text-[clamp(1.8rem,4.5vw,3.8rem)] font-bold text-[#F7B917] drop-shadow-[0_4px_16px_rgba(0,0,0,0.38)]">
                      &amp;
                    </span>
                    <span className="text-[clamp(2.2rem,7.8vw,6.4rem)] font-extrabold leading-[0.92] tracking-[-0.035em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.42)]">
                      {currentSlide.bottomWord}
                    </span>
                  </div>
                </div>
              </div>

              {/* Floating Featured Product Card on Right */}
              <Link
                to={currentSlide.ctaTo}
                className={`group relative z-20 mt-6 self-end sm:mt-0 sm:absolute sm:right-0 sm:top-6 lg:top-8 flex h-28 w-28 sm:h-40 sm:w-40 lg:h-48 lg:w-48 items-center justify-center rounded-[26px] bg-white shadow-2xl shadow-black/25 ring-4 ring-white/20 transition-transform duration-500 hover:-translate-y-1.5 hover:rotate-1 ${
                  currentSlide.featuredFit === 'cover' ? 'overflow-hidden p-0' : 'p-2.5 sm:p-3.5'
                }`}
              >
                <img
                  src={currentSlide.featuredImage}
                  alt={currentSlide.productLabel}
                  className={`h-full w-full transition-transform duration-500 group-hover:scale-105 ${
                    currentSlide.featuredFit === 'cover'
                      ? 'object-cover object-top'
                      : 'rounded-2xl object-contain mix-blend-multiply'
                  }`}
                />
                <span className="absolute bottom-2 left-2 sm:-bottom-2.5 sm:-left-2.5 rounded-full bg-[#F7B917] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#141716] shadow-md">
                  Featured
                </span>
              </Link>

              {/* Slide Counter */}
              <div className="relative z-10 mt-6 sm:mt-10 text-sm sm:text-base font-bold tracking-wider text-white/90">
                <span className="text-lg sm:text-xl">{slideIdx + 1}</span>
                <span className="mx-1.5 text-white/45">/</span>
                <span className="text-white/60">{HERO_SLIDES.length}</span>
              </div>
            </div>

            {/* Bottom Controls Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4 sm:pt-5">
              {/* Prev / Next + Dots */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous slide"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white hover:text-[#141716] transition"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next slide"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white hover:text-[#141716] transition"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>
                <div className="ml-1 flex items-center gap-1.5">
                  {HERO_SLIDES.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlideIdx(i)}
                      aria-label={`Go to slide ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        i === slideIdx ? 'w-6 bg-[#F7B917]' : 'w-1.5 bg-white/40 hover:bg-white/70'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="hidden md:block text-sm font-medium text-white/80">
                {currentSlide.productLabel}
              </p>

              <Link
                to={currentSlide.ctaTo}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#141716] shadow-md transition hover:bg-[#F7B917]"
              >
                <span>{currentSlide.ctaLabel}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY QUICK BAR */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 mt-8 sm:mt-10">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {QUICK_CATEGORIES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (id === 'all') navigate('/shop');
                else navigate(`/shop?category=${id}`);
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#e7e8e6] bg-[#f8f8f7] px-4 py-2.5 text-[13px] font-bold text-[#1b201e] transition hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-white"
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* OUR POPULAR PRODUCTS */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 mt-14 sm:mt-18">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)] mb-1">
              Customer Favorites
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
              Our Popular Products
            </h2>
          </div>
          <Link
            to="/shop?sort=rating"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#d7d8d6] bg-white px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-[#141716] transition hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-white"
          >
            <span>Explore More</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {productsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-[360px] animate-pulse rounded-[26px] bg-[#f2f3f2]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {popularProducts.slice(0, 6).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* BEST COLLECTIONS — Asymmetric Bento Collage (inspired by uploaded reference 3) */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 mt-18 sm:mt-24">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand)] mb-1">
              Curated Edits
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
              Best Shoes &amp; Tech Collection
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#d7d8d6] bg-white px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-[#141716] transition hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-white"
          >
            <span>Explore More</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Tall Left Tile: Sneakers */}
          <Link
            to="/shop?category=shoes"
            className="group relative flex min-h-[340px] md:min-h-[460px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#f3f3f1] p-6 border border-[#ebebea]"
          >
            <div className="relative z-10">
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--brand)] shadow-xs">
                Footwear Drop
              </span>
              <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[#141716]">
                Sneakers &amp; Runners
              </h3>
              <p className="mt-1 text-sm text-[#646b68]">Starting from ₹2,499</p>
            </div>
            <img
              src="/images/shoe-high-maroon.jpg"
              alt="Sneakers collection"
              className="mx-auto mt-4 h-56 sm:h-64 w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
            />
          </Link>

          {/* Center Stacked Tiles: Promo + Audio/Mobiles */}
          <div className="grid grid-rows-2 gap-4 sm:gap-5">
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="group relative flex flex-col items-center justify-center overflow-hidden rounded-[28px] hero-grid-bg bg-[#7A1E34] p-7 text-center text-white shadow-md transition hover:bg-[#621629]"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5 text-[#F7B917]" />
                Members Only
              </span>
              <h3 className="mt-3 text-2xl sm:text-3xl font-extrabold leading-tight">
                SIGN UP &amp; GET
                <span className="block text-[#F7B917]">25% OFF</span>
              </h3>
              <p className="mt-2 text-xs text-white/80 font-medium">
                Use code WELCOME25 after Email OTP login
              </p>
            </button>

            <Link
              to="/shop?category=earphones"
              className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-[28px] bg-[#f4f5f4] p-6 border border-[#ebebea]"
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A1E34]">
                  Audio &amp; Pods
                </span>
                <h3 className="mt-1 text-xl font-extrabold text-[#141716]">
                  Studio ANC Sound
                </h3>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[var(--brand)]">
                  Shop Now <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
              <img
                src="/images/headphones-maroon.jpg"
                alt="Audio collection"
                className="h-32 w-32 sm:h-36 sm:w-36 object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
              />
            </Link>
          </div>

          {/* Tall Right Tile: Clothing & Apparel */}
          <Link
            to="/shop?category=clothing"
            className="group relative flex min-h-[340px] md:min-h-[460px] flex-col justify-between overflow-hidden rounded-[28px] hero-grid-bg bg-[#154237] p-6 text-white"
          >
            <div className="relative z-10">
              <span className="rounded-full bg-[#F7B917] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#141716]">
                Clothing Brands
              </span>
              <h3 className="mt-3 text-2xl font-extrabold tracking-tight">
                Hoodies, Jackets &amp; Tailored Fits
              </h3>
              <p className="mt-1 text-sm text-white/75">Levi&apos;s, Roadster &amp; more</p>
            </div>
            <div className="mt-4 h-60 sm:h-68 w-full overflow-hidden rounded-2xl shadow-lg ring-2 ring-white/15">
              <img
                src="/images/hoodie-maroon.jpg"
                alt="Clothing collection"
                className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          </Link>
        </div>
      </section>

      {/* REFINE YOUR STYLE — NEW ARRIVALS (with interactive category tabs) */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 mt-18 sm:mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)] mb-1">
              Fresh Drops
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
              Refine Your Style — New Arrivals!
            </h2>
          </div>
          <Link
            to={`/shop${selectedCategory !== 'all' ? `?category=${selectedCategory}` : ''}`}
            className="inline-flex self-start md:self-auto shrink-0 items-center gap-2 rounded-full border border-[#d7d8d6] bg-white px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-[#141716] transition hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-white"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div className="mb-7 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {QUICK_CATEGORIES.map(({ id, label }) => {
            const active = selectedCategory === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedCategory(id)}
                className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${
                  active
                    ? 'bg-[var(--brand)] text-white shadow-sm'
                    : 'border border-[#e4e5e3] bg-white text-[#333936] hover:border-[var(--brand)] hover:text-[var(--brand)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredArrivals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* WIDE PROMO BANNER (Elegance Craft style from uploaded reference 3) */}
      {promoProduct && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 mt-18 sm:mt-24">
          <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-r from-[#154237] via-[#133b31] to-[#7A1E34] hero-grid-bg p-7 sm:p-10 lg:p-12 text-white shadow-xl shadow-black/8">
            <div className="grid items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-5 flex justify-center">
                <div className="relative">
                  <div className="h-56 w-56 sm:h-68 sm:w-68 overflow-hidden rounded-[28px] bg-white p-4 shadow-2xl">
                    <img
                      src={promoProduct.image}
                      alt={promoProduct.title}
                      className="h-full w-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <span className="absolute -right-4 top-6 rotate-6 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#141716] shadow-lg">
                    {formatINR(promoProduct.price)}
                  </span>
                </div>
              </div>

              <div className="md:col-span-7 text-center md:text-left">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                  Flagship Spotlight
                </span>
                <h2 className="mt-4 text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
                  Crafted Elegance
                  <span className="block text-[#F7B917]">{promoProduct.title}</span>
                </h2>
                <p className="mt-3 max-w-xl text-sm sm:text-base text-white/80 leading-relaxed mx-auto md:mx-0">
                  {promoProduct.description}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center md:justify-start gap-3">
                  <Link
                    to={`/product/${promoProduct.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-[#F7B917] px-6 py-3 text-sm font-extrabold text-[#141716] transition hover:bg-[#ffcb42]"
                  >
                    <span>Start Shopping</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/sell"
                    className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white hover:text-[#141716]"
                  >
                    <Store className="h-4 w-4" />
                    <span>Sell Your Products</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SHOP BY BRAND STRIP */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 mt-16 sm:mt-20">
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-[#727975] mb-5">
          Featured Brands on VMarkettt
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {BRANDS.map((brand) => (
            <Link
              key={brand}
              to={`/shop?brand=${encodeURIComponent(brand)}`}
              className="rounded-full border border-[#e7e8e6] bg-[#fafafa] px-5 py-2.5 text-sm font-extrabold tracking-tight text-[#252a28] transition hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-white"
            >
              {brand}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
