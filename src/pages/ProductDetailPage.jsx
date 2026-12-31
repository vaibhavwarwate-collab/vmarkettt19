import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  Star,
  ShoppingBag,
  Zap,
  ShieldCheck,
  Truck,
  RotateCcw,
  ChevronRight,
  Minus,
  Plus,
  Store,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR, formatDate } from '../lib/format.js';
import ProductCard from '../components/ProductCard.jsx';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, addToCart, wishlistIds, toggleWishlist, openAuthModal, toast } = useStore();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);

  const [pincode, setPincode] = useState('');
  const [pinStatus, setPinStatus] = useState(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError('');
        const data = await api.product(slug);
        if (!active) return;
        setProduct(data.product);
        setReviews(data.reviews || []);
        setRelated(data.related || []);
        setActiveImage(0);
        setSelectedColor(data.product.colors?.[0]?.name || '');
        setSelectedSize(data.product.sizes?.[0] || '');
        setQty(1);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Product not found.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="aspect-square animate-pulse rounded-[30px] bg-[#f2f3f2]" />
          <div className="space-y-4">
            <div className="h-8 w-1/3 animate-pulse rounded-xl bg-[#f2f3f2]" />
            <div className="h-12 w-3/4 animate-pulse rounded-xl bg-[#f2f3f2]" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-[#f2f3f2]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-[#141716]">Product not found</h1>
        <p className="mt-2 text-sm text-[#646b68]">{error}</p>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-full bg-[var(--brand)] px-6 py-3 text-sm font-bold text-white"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const liked = wishlistIds.includes(product.id);
  const images = product.images?.length ? product.images : [product.image];

  const handleBuyNow = async () => {
    const ok = await addToCart(product, {
      color: selectedColor,
      size: selectedSize,
      quantity: qty,
      openDrawer: false,
    });
    if (ok) navigate('/checkout');
  };

  const checkPincode = (e) => {
    e.preventDefault();
    const cleaned = pincode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setPinStatus({ ok: false, text: 'Enter a valid 6-digit Indian pincode.' });
      return;
    }
    setPinStatus({
      ok: true,
      text: `Free standard delivery to ${cleaned} within 2–4 business days. Cash on Delivery available.`,
    });
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setReviewBusy(true);
    try {
      const res = await api.addReview(product.id, {
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      setReviews(res.reviews || []);
      setProduct((p) => ({ ...p, rating: res.rating, reviewCount: res.reviewCount }));
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      toast('Thanks for sharing your review!');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#646b68]">
        <Link to="/" className="hover:text-[var(--brand)]">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/shop" className="hover:text-[var(--brand)]">Shop</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          to={`/shop?category=${product.category}`}
          className="capitalize hover:text-[var(--brand)]"
        >
          {product.category}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#141716] truncate max-w-[200px]">{product.title}</span>
      </nav>

      {/* Main Split Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[32px] border border-[#e9eae8] bg-[#f7f7f6] p-6 sm:p-10">
            <img
              src={images[activeImage]}
              alt={product.title}
              className="h-full w-full object-contain transition-transform duration-500 hover:scale-105"
            />
            {product.discountPercent > 0 && (
              <span className="absolute left-5 top-5 rounded-full bg-[#7A1E34] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm">
                {product.discountPercent}% OFF
              </span>
            )}
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label="Toggle wishlist"
              className={`absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border shadow-sm transition ${
                liked
                  ? 'border-[#7A1E34]/20 bg-[#7A1E34] text-white'
                  : 'border-[#e4e5e3] bg-white text-[#141716] hover:text-[#7A1E34]'
              }`}
            >
              <Heart className={`h-5 w-5 ${liked ? 'fill-current' : ''}`} />
            </button>
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {images.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-2xl border-2 bg-[#f7f7f6] p-2 transition ${
                    i === activeImage
                      ? 'border-[var(--brand)] shadow-sm'
                      : 'border-transparent hover:border-[#d5d7d5]'
                  }`}
                >
                  <img src={src} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info & Actions */}
        <div className="lg:col-span-6 flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[var(--brand)]">
              {product.brand}
            </span>
            <span className="rounded-full bg-[#f3f3f1] px-3 py-1 text-xs font-bold capitalize text-[#555c58]">
              {product.category}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                product.stock > 5
                  ? 'bg-[#e8f5ee] text-[#154237]'
                  : product.stock > 0
                  ? 'bg-[#fff6dc] text-[#8a6200]'
                  : 'bg-[#f8ecef] text-[#7A1E34]'
              }`}
            >
              {product.stock > 5
                ? `In Stock (${product.stock})`
                : product.stock > 0
                ? `Only ${product.stock} left!`
                : 'Out of Stock'}
            </span>
          </div>

          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
            {product.title}
          </h1>

          <div className="mt-2.5 flex items-center gap-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fff8e1] px-2.5 py-1 text-xs font-extrabold text-[#141716]">
              <Star className="h-3.5 w-3.5 fill-[#F7B917] text-[#F7B917]" />
              {product.rating}
            </span>
            <a href="#reviews" className="text-sm font-semibold text-[#646b68] hover:text-[var(--brand)]">
              {product.reviewCount} verified reviews
            </a>
          </div>

          {/* Pricing */}
          <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-[#ecece9] py-4">
            <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
              {formatINR(product.price)}
            </span>
            {product.mrp > product.price && (
              <>
                <span className="text-lg font-medium text-[#8a908d] line-through">
                  {formatINR(product.mrp)}
                </span>
                <span className="rounded-full bg-[#f8ecef] px-3 py-1 text-xs font-extrabold text-[#7A1E34]">
                  Save {formatINR(product.mrp - product.price)}
                </span>
              </>
            )}
            <p className="w-full text-xs text-[#646b68]">Inclusive of all taxes · Free delivery above ₹999</p>
          </div>

          <p className="mt-5 text-[15px] leading-relaxed text-[#434a46]">{product.description}</p>

          {/* Color Selector */}
          {product.colors?.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#555c58]">
                <span>Color</span>
                <span className="text-[#141716] normal-case">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`inline-flex items-center gap-2 rounded-full border-2 px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                          : 'border-[#e5e6e4] bg-white text-[#2f3532] hover:border-[#b5bab7]'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/15"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size / Storage Selector */}
          {product.sizes?.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#555c58]">
                Select Variant / Size
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const active = selectedSize === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSize(s)}
                      className={`min-w-[64px] rounded-2xl border-2 px-4 py-2.5 text-sm font-bold transition ${
                        active
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-sm'
                          : 'border-[#e5e6e4] bg-white text-[#141716] hover:border-[var(--brand)]'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + CTA Buttons */}
          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <div className="inline-flex h-13 items-center justify-between rounded-full border border-[#d6d7d5] bg-[#f8f8f7] px-2 sm:w-36 shrink-0">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#141716] shadow-xs hover:bg-[#ecece9]"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-extrabold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stock || 1, 20, q + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#141716] shadow-xs hover:bg-[#ecece9]"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock === 0}
              onClick={() =>
                addToCart(product, { color: selectedColor, size: selectedSize, quantity: qty })
              }
              className="flex h-13 flex-1 items-center justify-center gap-2 rounded-full border-2 border-[var(--brand)] bg-white px-6 text-sm font-extrabold text-[var(--brand)] transition hover:bg-[var(--brand-soft)] disabled:opacity-45"
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              Add to Cart
            </button>

            <button
              type="button"
              disabled={product.stock === 0}
              onClick={handleBuyNow}
              className="flex h-13 flex-1 items-center justify-center gap-2 rounded-full bg-[#7A1E34] px-6 text-sm font-extrabold text-white shadow-md transition hover:bg-[#5e1527] disabled:opacity-45"
            >
              <Zap className="h-4.5 w-4.5" />
              Buy Now
            </button>
          </div>

          {/* Delivery Pincode Check */}
          <div className="mt-6 rounded-2xl border border-[#e7e8e6] bg-[#fafafa] p-4">
            <form onSubmit={checkPincode} className="flex flex-wrap items-center gap-2">
              <MapPin className="h-4 w-4 text-[var(--brand)] shrink-0" />
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit pincode to check delivery"
                className="flex-1 min-w-[160px] bg-transparent text-sm font-medium text-[#141716] outline-none placeholder:text-[#888e8b]"
              />
              <button
                type="submit"
                className="rounded-full bg-[#141716] px-4 py-1.5 text-xs font-bold text-white"
              >
                Check
              </button>
            </form>
            {pinStatus && (
              <p
                className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${
                  pinStatus.ok ? 'text-[#154237]' : 'text-[#7A1E34]'
                }`}
              >
                {pinStatus.ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                {pinStatus.text}
              </p>
            )}
          </div>

          {/* Guarantees + Seller Card */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
            {[
              { icon: Truck, label: 'Fast Delivery' },
              { icon: RotateCcw, label: '7-Day Return' },
              { icon: ShieldCheck, label: '100% Genuine' },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#ecece9] bg-white p-3"
              >
                <Icon className="h-4.5 w-4.5 text-[var(--brand)]" />
                <span className="text-[11px] font-bold text-[#333936]">{label}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#ecece9] bg-[#f8f8f7] px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-[#555c58]">
              <Store className="h-4 w-4 text-[var(--brand)]" />
              Sold by <strong className="text-[#141716]">{product.sellerName}</strong>
            </span>
            <Link to="/sell" className="font-bold text-[var(--accent)] hover:underline">
              Become a Seller
            </Link>
          </div>
        </div>
      </div>

      {/* Specifications & Reviews */}
      <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8" id="reviews">
        {/* Specs Table */}
        <div className="lg:col-span-5">
          <div className="rounded-[28px] border border-[#e8e9e7] bg-[#fafafa] p-6">
            <h2 className="text-xl font-extrabold text-[#141716] mb-4">Product Specifications</h2>
            {product.specs?.length > 0 ? (
              <dl className="divide-y divide-[#e8e9e7]">
                {product.specs.map(([key, val], idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-3 py-3 text-sm">
                    <dt className="font-semibold text-[#646b68]">{key}</dt>
                    <dd className="font-bold text-[#141716] text-right">{val}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-[#646b68]">
                Authentic {product.brand} listing backed by VMarkettt buyer protection.
              </p>
            )}
          </div>
        </div>

        {/* Reviews */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-[28px] border border-[#e8e9e7] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-xl font-extrabold text-[#141716]">Customer Reviews</h2>
                <p className="text-sm text-[#646b68]">
                  Rated <strong>{product.rating}</strong> out of 5 ({product.reviewCount} ratings)
                </p>
              </div>
            </div>

            {/* Write a Review Form */}
            <form
              onSubmit={submitReview}
              className="mb-6 rounded-2xl border border-[#ecece9] bg-[#f8f8f7] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#141716]">Write a Review</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setReviewRating(n)}
                      aria-label={`Rate ${n} stars`}
                      className="p-0.5"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          n <= reviewRating ? 'fill-[#F7B917] text-[#F7B917]' : 'text-[#c9ccca]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline (optional)"
                className="w-full rounded-xl border border-[#dddedc] bg-white px-3.5 py-2 text-sm outline-none focus:border-[var(--brand)]"
              />
              <textarea
                rows={2}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={
                  user
                    ? 'Share your experience with quality, fit, or performance...'
                    : 'Sign in with Email OTP to post a verified review.'
                }
                className="w-full rounded-xl border border-[#dddedc] bg-white px-3.5 py-2 text-sm outline-none focus:border-[var(--brand)] resize-none"
              />
              <button
                type="submit"
                disabled={reviewBusy}
                className="rounded-full bg-[var(--brand)] px-5 py-2 text-xs font-bold text-white hover:bg-[var(--brand-deep)] disabled:opacity-60"
              >
                {user ? (reviewBusy ? 'Submitting...' : 'Submit Review') : 'Login to Review'}
              </button>
            </form>

            {/* Review Cards */}
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#646b68]">
                  No written reviews yet. Be the first to review this product!
                </p>
              ) : (
                reviews.map((r) => (
                  <article
                    key={r.id}
                    className="rounded-2xl border border-[#ecece9] bg-[#fafafa] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brand)] text-xs font-bold text-white">
                          {r.userName?.[0]?.toUpperCase()}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[#141716]">{r.userName}</p>
                          <p className="text-[11px] text-[#727975]">
                            {formatDate(r.createdAt)} · Verified Buyer
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold border border-[#ecece9]">
                        <Star className="h-3.5 w-3.5 fill-[#F7B917] text-[#F7B917]" />
                        {r.rating}.0
                      </span>
                    </div>
                    {r.title && (
                      <h4 className="mt-2.5 text-sm font-bold text-[#141716]">{r.title}</h4>
                    )}
                    <p className="mt-1 text-sm text-[#4c534f] leading-relaxed">{r.comment}</p>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 sm:mt-20">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141716] mb-6">
            You Might Also Like
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
