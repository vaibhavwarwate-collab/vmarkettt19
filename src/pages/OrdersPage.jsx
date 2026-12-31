import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, CheckCircle2, Truck, Box, MapPin, XCircle } from 'lucide-react';
import { api } from '../lib/api.js';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR, formatDate } from '../lib/format.js';

const STEPS = ['Order Placed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'];

export default function OrdersPage() {
  const { user, openAuthModal, toast, refreshProducts } = useStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const res = await api.orders();
      setOrders(res.orders || []);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadOrders();
    else setLoading(false);
  }, [user]);

  const cancelOrder = async (orderId) => {
    try {
      const res = await api.cancelOrder(orderId);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      refreshProducts();
      toast('Order cancelled and stock restored.', 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
          <Package className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-3xl font-extrabold text-[#141716]">Sign in to view your orders</h1>
        <p className="mt-2 text-sm text-[#646b68]">
          Track live shipments, review receipts, and manage cancellations.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="mt-6 rounded-full bg-[var(--brand)] px-7 py-3.5 text-sm font-bold text-white"
        >
          Login with Email OTP
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
            Order History
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141716]">
            My Orders ({orders.length})
          </h1>
        </div>
        <Link to="/shop" className="rounded-full border border-[#d7d8d6] px-5 py-2 text-sm font-bold text-[#141716]">
          Shop More
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-[28px] bg-[#f2f3f2]" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-[#d6d8d6] bg-[#fafafa] py-16 text-center px-4">
          <p className="text-lg font-extrabold text-[#141716]">No orders yet</p>
          <p className="mt-1 text-sm text-[#646b68]">
            Once you place an order, it will appear right here with live status tracking.
          </p>
          <Link
            to="/shop"
            className="mt-5 inline-block rounded-full bg-[var(--brand)] px-6 py-3 text-sm font-bold text-white"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const cancelled = order.status === 'Cancelled';
            const stepIndex = Math.max(0, STEPS.indexOf(order.status));

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-[28px] border border-[#e7e8e6] bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ecece9] bg-[#fafafa] px-5 sm:px-6 py-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#727975]">
                        Order ID
                      </span>
                      <span className="font-extrabold text-[#141716]">{order.orderNumber}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#727975]">
                        Placed On
                      </span>
                      <span className="font-semibold text-[#141716]">{formatDate(order.createdAt)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#727975]">
                        Total
                      </span>
                      <span className="font-extrabold text-[var(--brand)]">{formatINR(order.total)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#727975]">
                        Payment
                      </span>
                      <span className="font-semibold text-[#141716]">
                        {order.paymentMethod} · {order.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3.5 py-1 text-xs font-extrabold ${
                      cancelled
                        ? 'bg-[#f8ecef] text-[#7A1E34]'
                        : 'bg-[var(--brand-soft)] text-[var(--brand)]'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                {/* Progress Stepper */}
                {!cancelled && (
                  <div className="border-b border-[#f0f0ee] px-5 sm:px-6 py-4 overflow-x-auto no-scrollbar">
                    <div className="flex items-center justify-between min-w-[460px]">
                      {STEPS.map((step, i) => {
                        const done = i <= stepIndex;
                        const Icon = i === 0 ? CheckCircle2 : i === 1 ? Box : i === 2 ? Truck : MapPin;
                        return (
                          <div key={step} className="flex flex-1 items-center last:flex-none">
                            <div className="flex flex-col items-center gap-1.5">
                              <span
                                className={`flex h-8 w-8 items-center justify-center rounded-full ${
                                  done
                                    ? 'bg-[var(--brand)] text-white'
                                    : 'bg-[#f0f1ef] text-[#8d938f]'
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </span>
                              <span
                                className={`text-[11px] font-bold whitespace-nowrap ${
                                  done ? 'text-[var(--brand)]' : 'text-[#8a908d]'
                                }`}
                              >
                                {step}
                              </span>
                            </div>
                            {i < STEPS.length - 1 && (
                              <div
                                className={`mx-2 h-0.5 flex-1 ${
                                  i < stepIndex ? 'bg-[var(--brand)]' : 'bg-[#e6e7e5]'
                                }`}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Items */}
                <div className="p-5 sm:p-6 space-y-3">
                  {order.items.map((it) => (
                    <div key={it.id} className="flex items-center gap-4">
                      <img
                        src={it.image}
                        alt={it.title}
                        className="h-16 w-16 rounded-xl border border-[#ecece9] bg-[#f7f7f6] object-contain p-1"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#141716]">{it.title}</p>
                        <p className="text-xs text-[#646b68]">
                          {it.brand} · Qty {it.quantity}{' '}
                          {it.color ? `· ${it.color}` : ''} {it.size ? `· ${it.size}` : ''}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-[#141716]">
                        {formatINR(it.unitPrice * it.quantity)}
                      </span>
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f0ee] pt-4 text-xs text-[#646b68]">
                    <span>
                      Deliver to: <strong className="text-[#141716]">{order.shippingAddress.fullName}</strong>,{' '}
                      {order.shippingAddress.street}, {order.shippingAddress.city} — {order.shippingAddress.pincode}
                    </span>
                    {!cancelled && order.status !== 'Delivered' && (
                      <button
                        type="button"
                        onClick={() => cancelOrder(order.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#7A1E34]/30 px-3.5 py-1.5 font-bold text-[#7A1E34] hover:bg-[#f8ecef]"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
