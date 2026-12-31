import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, Tag, ArrowRight, Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import { formatINR } from '../lib/format.js';

export default function CartPage() {
  const {
    cart,
    cartSubtotal,
    cartMrpTotal,
    updateCartQuantity,
    removeFromCart,
    toggleWishlist,
    appliedCoupon,
    setAppliedCoupon,
    toast,
  } = useStore();
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [busyCoupon, setBusyCoupon] = useState(false);
  const navigate = useNavigate();

  const savings = Math.max(0, cartMrpTotal - cartSubtotal);
  const couponDiscount = appliedCoupon ? Math.min(appliedCoupon.discount, cartSubtotal) : 0;
  const shipping = cartSubtotal >= 999 || cartSubtotal === 0 ? 0 : 79;
  const total = Math.max(0, cartSubtotal - couponDiscount + shipping);

  const applyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setBusyCoupon(true);
    try {
      const res = await api.applyCoupon(couponInput.trim(), cartSubtotal);
      setAppliedCoupon(res);
      toast(`Coupon ${res.code} applied! Saved ${formatINR(res.discount)}.`);
    } catch (err) {
      setAppliedCoupon(null);
      toast(err.message, 'error');
    } finally {
      setBusyCoupon(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f3f4f2] text-[#7a817d]">
          <ShoppingBag className="h-9 w-9" />
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#141716]">
          Your shopping cart is empty
        </h1>
        <p className="mt-2 text-sm text-[#646b68]">
          Discover sneakers, smartphones, laptops, earphones, and clothing brands ready to ship.
        </p>
        <Link
          to="/shop"
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-7 py-3.5 text-sm font-bold text-white"
        >
          Browse Catalog <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
            Shopping Bag
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
            Your Cart ({cart.reduce((s, i) => s + i.quantity, 0)} items)
          </h1>
        </div>
        <Link to="/shop" className="text-sm font-bold text-[var(--brand)] hover:underline">
          ← Continue Shopping
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Items List */}
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row gap-4 rounded-[26px] border border-[#e9eae8] bg-[#fafafa] p-4 sm:p-5"
            >
              <Link
                to={`/product/${item.slug}`}
                className="flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl bg-white p-2 border border-[#ecece9]"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-contain"
                />
              </Link>

              <div className="flex flex-1 flex-col justify-between gap-3 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#727975]">
                      {item.brand}
                    </p>
                    <Link
                      to={`/product/${item.slug}`}
                      className="text-lg font-extrabold text-[#141716] hover:text-[var(--brand)] truncate block"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-xs font-medium text-[#646b68]">
                      {[item.color && `Color: ${item.color}`, item.size && `Variant: ${item.size}`]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-extrabold text-[#141716]">
                      {formatINR(item.unitPrice * item.quantity)}
                    </p>
                    {item.mrp > item.unitPrice && (
                      <p className="text-xs text-[#8a908d] line-through">
                        {formatINR(item.mrp * item.quantity)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="inline-flex items-center rounded-full border border-[#d6d7d5] bg-white">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                      className="flex h-9 w-9 items-center justify-center rounded-l-full hover:bg-[#f2f3f2]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[30px] text-center text-sm font-extrabold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                      className="flex h-9 w-9 items-center justify-center rounded-r-full hover:bg-[#f2f3f2]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleWishlist({ id: item.productId, title: item.title });
                        await removeFromCart(item.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e4e2] bg-white px-3.5 py-2 text-xs font-bold text-[#333] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      <Heart className="h-3.5 w-3.5" /> Save for Later
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e4e2] bg-white px-3.5 py-2 text-xs font-bold text-[#7A1E34] hover:bg-[#f8ecef]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-[28px] border border-[#e7e8e6] bg-white p-6 shadow-sm space-y-5">
            <h2 className="text-xl font-extrabold text-[#141716]">Order Summary</h2>

            {/* Coupon Box */}
            <form onSubmit={applyCoupon} className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#646b68] flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-[var(--accent)]" /> Apply Coupon
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="WELCOME25"
                  className="flex-1 rounded-full border border-[#dadbda] bg-[#fafafa] px-4 py-2.5 text-xs font-bold uppercase tracking-wider outline-none focus:border-[var(--brand)]"
                />
                <button
                  type="submit"
                  disabled={busyCoupon}
                  className="rounded-full bg-[#141716] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand)]"
                >
                  Apply
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['WELCOME25', 'FIRST500', 'MAROON15'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCouponInput(c)}
                    className="rounded-full bg-[#f3f3f1] px-2.5 py-1 text-[10px] font-bold text-[#4a514d] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </form>

            <div className="space-y-2.5 border-y border-[#ecece9] py-4 text-sm">
              <div className="flex justify-between text-[#5b625e]">
                <span>MRP Total</span>
                <span>{formatINR(cartMrpTotal)}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between font-semibold text-[#154237]">
                  <span>Product Discount</span>
                  <span>-{formatINR(savings)}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between font-semibold text-[#7A1E34]">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5b625e]">
                <span>Delivery</span>
                <span className="font-bold text-[#141716]">
                  {shipping === 0 ? 'FREE' : formatINR(shipping)}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-baseline">
              <span className="text-base font-extrabold text-[#141716]">Total Payable</span>
              <span className="text-2xl font-extrabold text-[var(--brand)]">
                {formatINR(total)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full rounded-full bg-[var(--brand)] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[var(--brand-deep)]"
            >
              Proceed to Checkout →
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
