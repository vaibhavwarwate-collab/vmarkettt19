import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ShieldCheck,
  Truck,
  Smartphone,
  CreditCard,
  Banknote,
  Building2,
  ArrowRight,
  Package,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import { formatINR } from '../lib/format.js';
import { OtpAuthPanel } from '../components/AuthModal.jsx';

const INDIAN_STATES = [
  'Maharashtra', 'Karnataka', 'Delhi', 'Gujarat', 'Tamil Nadu',
  'Telangana', 'Uttar Pradesh', 'Rajasthan', 'West Bengal', 'Kerala',
  'Madhya Pradesh', 'Punjab', 'Haryana', 'Bihar', 'Odisha',
];

const PAYMENT_OPTIONS = [
  { id: 'UPI', label: 'UPI (GPay / PhonePe / Paytm)', icon: Smartphone },
  { id: 'Card', label: 'Credit / Debit Card', icon: CreditCard },
  { id: 'NetBanking', label: 'Net Banking', icon: Building2 },
  { id: 'COD', label: 'Cash on Delivery', icon: Banknote },
];

export default function CheckoutPage() {
  const {
    user,
    cart,
    cartSubtotal,
    appliedCoupon,
    clearCartLocal,
    refreshProducts,
    toast,
  } = useStore();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    fullName: user?.address?.fullName || user?.name || '',
    phone: user?.address?.phone || user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || 'Maharashtra',
    pincode: user?.address?.pincode || '',
  });
  const [deliveryMethod, setDeliveryMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('vaibhav@upi');
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    if (user) {
      setAddress((prev) => ({
        fullName: prev.fullName || user.address?.fullName || user.name || '',
        phone: prev.phone || user.address?.phone || user.phone || '',
        street: prev.street || user.address?.street || '',
        city: prev.city || user.address?.city || '',
        state: prev.state || user.address?.state || 'Maharashtra',
        pincode: prev.pincode || user.address?.pincode || '',
      }));
    }
  }, [user]);

  const couponDiscount = appliedCoupon ? Math.min(appliedCoupon.discount, cartSubtotal) : 0;
  const shipping = deliveryMethod === 'express' ? 149 : cartSubtotal >= 999 ? 0 : 79;
  const total = Math.max(0, cartSubtotal - couponDiscount + shipping);

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:py-20">
        <div className="rounded-[32px] border border-[#e7e8e6] bg-white p-7 sm:p-10 text-center shadow-lg shadow-black/5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e8f5ee] text-[#154237]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#7A1E34]">
            Order Confirmed
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
            Thank you for shopping!
          </h1>
          <p className="mt-2 text-sm text-[#646b68]">
            Order <strong className="text-[#141716]">{confirmedOrder.orderNumber}</strong> has been placed and saved to your account.
          </p>

          <div className="mt-6 rounded-2xl border border-[#ecece9] bg-[#fafafa] p-5 text-left space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#646b68]">Status</span>
              <span className="rounded-full bg-[var(--brand-soft)] px-3 py-0.5 text-xs font-bold text-[var(--brand)]">
                {confirmedOrder.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#646b68]">Payment</span>
              <span className="font-bold text-[#141716]">
                {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#646b68]">Delivery To</span>
              <span className="font-semibold text-[#141716] text-right max-w-[60%]">
                {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state} — {confirmedOrder.shippingAddress.pincode}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#e7e8e6] pt-3 text-base font-extrabold">
              <span>Total Paid</span>
              <span className="text-[var(--brand)]">{formatINR(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/orders"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-6 py-3 text-sm font-bold text-white"
            >
              <Package className="h-4 w-4" /> View My Orders
            </Link>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full border border-[#d6d7d5] px-6 py-3 text-sm font-bold text-[#141716]"
            >
              Continue Shopping <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-[#141716]">Nothing to checkout yet</h1>
        <p className="mt-2 text-sm text-[#646b68]">Add products to your cart before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 rounded-full bg-[var(--brand)] px-7 py-3 text-sm font-bold text-white"
        >
          Go to Shop
        </button>
      </div>
    );
  }

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!user) {
      toast('Please sign in first using Gmail OTP or Password.', 'info');
      return;
    }
    setPlacing(true);
    try {
      const res = await api.createOrder({
        items: cart.map((i) => ({
          productId: i.productId,
          color: i.color,
          size: i.size,
          quantity: i.quantity,
        })),
        shippingAddress: address,
        paymentMethod,
        deliveryMethod,
        couponCode: appliedCoupon?.code || '',
      });
      setConfirmedOrder(res.order);
      clearCartLocal();
      refreshProducts();
      toast(`Order ${res.order.orderNumber} placed!`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
          Order Processing
        </p>
        <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
          Checkout
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Inline Email OTP Sign-in if guest */}
          {!user && (
            <div className="rounded-[28px] border-2 border-[var(--brand)]/25 bg-[var(--brand-soft)]/35 p-6 sm:p-7">
              <div className="mb-4 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--brand)] text-xs font-extrabold text-white">
                  1
                </span>
                <h2 className="text-lg font-extrabold text-[#141716]">
                  Sign in with Gmail OTP or Password
                </h2>
              </div>
              <div className="rounded-2xl bg-white p-5 border border-[#e7e8e6]">
                <OtpAuthPanel initialMode="login" compact />
              </div>
            </div>
          )}

          {/* Step 2: Delivery Address & Payment */}
          <form onSubmit={placeOrder} className="space-y-6">
            <div className="rounded-[28px] border border-[#e7e8e6] bg-[#fafafa] p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-[#141716]">Delivery Address</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                    Full Name *
                  </label>
                  <input
                    required
                    value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                    placeholder="Vaibhav Patil"
                    className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                    Street Address / Landmark *
                  </label>
                  <input
                    required
                    value={address.street}
                    onChange={(e) => setAddress({ ...address, street: e.target.value })}
                    placeholder="Flat / House No., Building, Road, Area"
                    className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                    City *
                  </label>
                  <input
                    required
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    placeholder="Pune"
                    className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                      State *
                    </label>
                    <select
                      value={address.state}
                      onChange={(e) => setAddress({ ...address, state: e.target.value })}
                      className="w-full rounded-2xl border border-[#dddedc] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--brand)]"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                      Pincode *
                    </label>
                    <input
                      required
                      maxLength={6}
                      value={address.pincode}
                      onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                      placeholder="411001"
                      className="w-full rounded-2xl border border-[#dddedc] bg-white px-3.5 py-3 text-sm outline-none focus:border-[var(--brand)]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Delivery Speed */}
            <div className="rounded-[28px] border border-[#e7e8e6] bg-[#fafafa] p-6 space-y-3">
              <h2 className="text-lg font-extrabold text-[#141716] flex items-center gap-2">
                <Truck className="h-5 w-5 text-[var(--brand)]" /> Delivery Option
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  {
                    id: 'standard',
                    title: 'Standard Delivery',
                    sub: '3–5 business days',
                    price: cartSubtotal >= 999 ? 'FREE' : formatINR(79),
                  },
                  {
                    id: 'express',
                    title: 'Express Priority',
                    sub: '1–2 business days',
                    price: formatINR(149),
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeliveryMethod(opt.id)}
                    className={`flex items-center justify-between rounded-2xl border-2 p-4 text-left transition ${
                      deliveryMethod === opt.id
                        ? 'border-[var(--brand)] bg-white shadow-sm'
                        : 'border-[#e4e5e3] bg-white/60'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-[#141716]">{opt.title}</p>
                      <p className="text-xs text-[#646b68]">{opt.sub}</p>
                    </div>
                    <span className="text-sm font-extrabold text-[var(--brand)]">{opt.price}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-[28px] border border-[#e7e8e6] bg-[#fafafa] p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-[#141716]">Payment Method</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {PAYMENT_OPTIONS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={`flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition ${
                      paymentMethod === id
                        ? 'border-[var(--brand)] bg-white shadow-sm'
                        : 'border-[#e4e5e3] bg-white/60'
                    }`}
                  >
                    <Icon className="h-5 w-5 text-[var(--brand)] shrink-0" />
                    <span className="text-xs sm:text-sm font-bold text-[#141716]">{label}</span>
                  </button>
                ))}
              </div>

              {paymentMethod === 'UPI' && (
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                    UPI ID (Simulated Demo Checkout)
                  </label>
                  <input
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="name@upi"
                    className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--brand)]"
                  />
                </div>
              )}
              <p className="text-[11px] text-[#727975]">
                Demo payment simulation — no real money is charged. Orders and delivery details persist directly in Supabase Postgres.
              </p>
            </div>

            <button
              type="submit"
              disabled={!user || placing}
              className="w-full rounded-full bg-[#7A1E34] py-4 text-sm sm:text-base font-extrabold text-white shadow-lg transition hover:bg-[#5e1527] disabled:opacity-45"
            >
              {placing
                ? 'Placing Order...'
                : !user
                ? 'Sign In Above to Place Order'
                : `Place Order · ${formatINR(total)}`}
            </button>
          </form>
        </div>

        {/* Summary Column */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-[28px] border border-[#e7e8e6] bg-white p-6 shadow-sm space-y-5">
            <h2 className="text-xl font-extrabold text-[#141716]">Order Summary</h2>
            <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-16 w-16 rounded-xl bg-[#f7f7f6] object-contain p-1 border border-[#ecece9]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#141716]">{item.title}</p>
                    <p className="text-xs text-[#646b68]">
                      Qty {item.quantity} {item.size ? `· ${item.size}` : ''}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-[#141716]">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-y border-[#ecece9] py-4 text-sm">
              <div className="flex justify-between text-[#5b625e]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#141716]">{formatINR(cartSubtotal)}</span>
              </div>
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
              <span className="text-base font-extrabold">Grand Total</span>
              <span className="text-2xl font-extrabold text-[var(--brand)]">{formatINR(total)}</span>
            </div>

            <p className="flex items-center gap-2 rounded-2xl bg-[var(--brand-soft)] px-4 py-3 text-xs font-semibold text-[var(--brand)]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Protected by VMarkettt 7-Day Easy Replacement & Return Promise
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
