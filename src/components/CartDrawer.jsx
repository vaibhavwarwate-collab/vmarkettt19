import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../lib/format.js';

export default function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartCount,
    cartSubtotal,
    cartMrpTotal,
    updateCartQuantity,
    removeFromCart,
  } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    if (cartOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const savings = Math.max(0, cartMrpTotal - cartSubtotal);
  const shipping = cartSubtotal >= 999 || cartSubtotal === 0 ? 0 : 79;
  const freeShipRemaining = Math.max(0, 999 - cartSubtotal);

  return (
    <div className="fixed inset-0 z-[75] flex justify-end">
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative flex h-full w-full max-w-[430px] flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ecece9] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
              <ShoppingBag className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#141716]">Your Cart</h2>
              <p className="text-xs text-[#646b68]">
                {cartCount} {cartCount === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f4f2] text-[#141716] hover:bg-[#e8e8e6]"
            aria-label="Close cart"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {cart.length > 0 && (
          <div className="border-b border-[#f0f0ee] bg-[var(--brand-soft)]/70 px-5 py-2.5">
            <p className="text-xs font-semibold text-[var(--brand)]">
              {freeShipRemaining === 0
                ? 'Free Express-Ready Delivery unlocked!'
                : `Add ${formatINR(freeShipRemaining)} more for Free Delivery`}
            </p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-[var(--brand)] transition-all duration-500"
                style={{ width: `${Math.min(100, (cartSubtotal / 999) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f5f6f5] text-[#8a908d] mb-4">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="text-base font-bold text-[#141716]">Your cart is empty</p>
              <p className="mt-1 max-w-xs text-sm text-[#646b68]">
                Explore trending shoes, smartphones, laptops, and fashion drops.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-6 py-2.5 text-sm font-bold text-white"
              >
                Start Shopping <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="flex gap-3.5 rounded-2xl border border-[#ecece9] bg-[#f9f9f8] p-3"
              >
                <Link
                  to={`/product/${item.slug}`}
                  onClick={() => setCartOpen(false)}
                  className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white p-1.5"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-contain"
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="truncate text-sm font-bold text-[#141716] hover:text-[var(--brand)]"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="rounded-full p-1 text-[#727975] hover:bg-[#f8ecef] hover:text-[#7A1E34]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] font-medium text-[#646b68]">
                    {[item.color, item.size].filter(Boolean).join(' · ') || item.brand}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <div className="inline-flex items-center rounded-full border border-[#dddedc] bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center text-[#141716] hover:bg-[#f2f2f0] rounded-l-full"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-[24px] text-center text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center text-[#141716] hover:bg-[#f2f2f0] rounded-r-full"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-[#141716]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </p>
                      {item.mrp > item.unitPrice && (
                        <p className="text-[11px] text-[#8a908d] line-through">
                          {formatINR(item.mrp * item.quantity)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="border-t border-[#ecece9] bg-white px-5 py-4 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5a615d]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#141716]">{formatINR(cartSubtotal)}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-[#154237] font-semibold">
                  <span>Instant Savings</span>
                  <span>-{formatINR(savings)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5a615d]">
                <span>Delivery</span>
                <span className="font-semibold text-[#141716]">
                  {shipping === 0 ? 'FREE' : formatINR(shipping)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#eeeeec] pt-2 text-base font-extrabold text-[#141716]">
                <span>Total</span>
                <span>{formatINR(cartSubtotal + shipping)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="rounded-full border border-[#d6d7d5] py-3 text-sm font-bold text-[#141716] hover:bg-[#f5f6f5] transition"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="rounded-full bg-[var(--brand)] py-3 text-sm font-bold text-white hover:bg-[var(--brand-deep)] transition"
              >
                Checkout →
              </button>
            </div>
            <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#727975]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand)]" />
              Secure checkout · Coupons available inside cart & checkout
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
