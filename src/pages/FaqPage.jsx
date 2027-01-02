import React, { useState } from 'react';
import { ChevronDown, Send, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useStore } from '../context/StoreContext.jsx';

const FAQS = [
  {
    q: 'How does Gmail OTP login work on VMarkettt?',
    a: 'Enter your Gmail / email address on the Login page to receive a verification OTP or sign-in link from Supabase Auth. You can also switch to Password login for instant access on both mobile and desktop.',
  },
  {
    q: 'How can I sell my own products on VMarkettt?',
    a: 'Sign in and open the Sell page from the top menu. Fill in the product title, brand, category, selling price, stock, sizes, description, and upload a photo (stored in Supabase Storage) or choose a preset. Your product is immediately saved to Supabase Postgres and goes live in the Shop catalog.',
  },
  {
    q: 'Which coupon codes are active during checkout?',
    a: 'Try WELCOME25 (25% off up to ₹2,500 on orders ₹999+), FIRST500 (₹500 flat off on orders ₹1,999+), MAROON15 (15% off festive drop), or SAVE10 (10% off orders ₹499+). All discounts are validated inside Postgres.',
  },
  {
    q: 'Does my cart and wishlist persist after refresh?',
    a: 'Yes! Guests get instant localStorage persistence. As soon as you sign in, your guest cart and wishlist automatically sync into Supabase Postgres tied to your user account.',
  },
  {
    q: 'Can I cancel an order after placing it?',
    a: 'Yes — open My Orders from your account menu and click Cancel Order on any active order. Cancellation updates the order record in Supabase Postgres and automatically restores stock quantities atomically.',
  },
  {
    q: 'Can I switch between Forest Green and Maroon themes?',
    a: 'Yes! Click the circular color swatch button inside the top navigation pill (or inside the Account / Mobile menu) to toggle effortlessly between Forest Green + White and Royal Maroon + White.',
  },
];

export default function FaqPage() {
  const { user, toast } = useStore();
  const [openIdx, setOpenIdx] = useState(0);
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    subject: '',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submitInquiry = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.submitContactInquiry(form);
      setSent(true);
      setForm({ name: user?.name || '', email: user?.email || '', subject: '', message: '' });
      toast(res.message);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-10 py-10 sm:py-16">
      <div className="text-center mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
          Help Center
        </p>
        <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-[#141716]">
          Frequently Asked Questions
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#646b68]">
          Everything you need to know about shopping, Supabase Auth, selling, and orders.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="overflow-hidden rounded-[24px] border border-[#e7e8e6] bg-white transition hover:border-[#cfd2d0]"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
              >
                <span className="text-[15px] sm:text-base font-extrabold text-[#141716]">
                  {item.q}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[var(--brand)] transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-[#f0f0ee] px-6 py-4 text-sm leading-relaxed text-[#555c58]">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Contact / Support Inquiry Form (saves directly to public.contact_inquiries in Supabase) */}
      <section className="mt-14 rounded-[30px] border border-[#e7e8e6] bg-[#fafafa] p-6 sm:p-9">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--brand)]">
            Contact Us
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#141716]">
            Still have a question? Send a message.
          </h2>
          <p className="mt-1 text-sm text-[#646b68]">
            Your inquiry is stored directly in our Supabase database, or email us directly at{' '}
            <a
              href="mailto:vaibhavwarwate@gmail.com?subject=VMarkettt%20Support"
              className="font-bold text-[var(--brand)] hover:underline"
            >
              vaibhavwarwate@gmail.com
            </a>
            .
          </p>
        </div>

        {sent ? (
          <div className="flex flex-col items-center justify-center rounded-2xl bg-[#e8f5ee] p-8 text-center">
            <CheckCircle2 className="h-10 w-10 text-[#154237]" />
            <p className="mt-3 text-lg font-extrabold text-[#154237]">Message received!</p>
            <p className="mt-1 text-sm text-[#2d584b]">
              We saved your inquiry in Supabase and will reply shortly.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-4 rounded-full bg-[#154237] px-5 py-2 text-xs font-bold text-white"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={submitInquiry} className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                Your Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Vaibhav Patil"
                className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                Email Address *
              </label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                Subject
              </label>
              <input
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Order help, seller inquiry, product question..."
                className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                Message *
              </label>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us how we can help..."
                className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)] resize-none"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-7 py-3.5 text-sm font-extrabold text-white shadow-sm hover:bg-[var(--brand-deep)] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </div>
          </form>
        )}
      </section>

      <div className="mt-12 rounded-[28px] hero-grid-bg bg-[var(--brand)] p-8 text-center text-white">
        <h2 className="text-2xl font-extrabold">Ready to start exploring?</h2>
        <p className="mt-1.5 text-sm text-white/80">
          Browse trending tech, footwear, and fashion drops across VMarkettt.
        </p>
        <Link
          to="/shop"
          className="mt-5 inline-block rounded-full bg-[#F7B917] px-7 py-3 text-sm font-extrabold text-[#141716]"
        >
          Go to Shop
        </Link>
      </div>
    </div>
  );
}
