import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, ShieldCheck, Truck, RotateCcw, Headphones } from 'lucide-react';
import Logo from './Logo.jsx';
import { api } from '../lib/api.js';
import { useStore } from '../context/StoreContext.jsx';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useStore();

  const subscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.subscribeNewsletter(email.trim());
      toast(res.message || 'Subscribed!');
      setEmail('');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="mt-16 sm:mt-24 bg-[#fafaf9] border-t border-[#ecece9]">
      {/* Trust Promises Strip */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-10 pb-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { icon: Truck, title: 'Free Delivery', desc: 'On all orders above ₹999' },
            { icon: RotateCcw, title: '7-Day Easy Returns', desc: 'Hassle-free doorstep pickup' },
            { icon: ShieldCheck, title: 'Secure OTP Login', desc: 'Passwordless email protection' },
            { icon: Headphones, title: '24/7 Support', desc: 'Real help whenever you need' },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="flex items-center gap-3 rounded-2xl border border-[#e9eae8] bg-white p-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#141716] truncate">{title}</p>
                <p className="text-xs text-[#646b68] truncate">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Footer Card */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pb-10">
        <div className="rounded-[28px] hero-grid-bg bg-[var(--brand)] p-7 sm:p-10 lg:p-12 text-white">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-4">
              <Logo />
              <p className="max-w-sm text-sm leading-relaxed text-white/80">
                Your modern multi-category marketplace for mobiles, laptops, earphones, tablets, shoes, footwear, and clothing brands — built for buying and selling effortlessly across every device.
              </p>
              <form onSubmit={subscribe} className="pt-2">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-white/75">
                  Sign up & get 25% off coupon
                </label>
                <div className="flex items-center rounded-full bg-white p-1.5 shadow-md max-w-sm">
                  <Mail className="ml-3 h-4 w-4 text-[#646b68] shrink-0" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="flex-1 min-w-0 bg-transparent px-2.5 text-sm text-[#141716] placeholder:text-[#8d938f] outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1 rounded-full bg-[#7A1E34] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#5e1527] shrink-0"
                  >
                    <span>{submitting ? '...' : 'Join'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 lg:col-span-8 lg:pl-12">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white/60 mb-3.5">
                  Shop Categories
                </h4>
                <ul className="space-y-2.5 text-sm text-white/85">
                  <li><Link to="/shop?category=shoes" className="hover:text-[#F7B917] transition">Shoes & Sneakers</Link></li>
                  <li><Link to="/shop?category=footwear" className="hover:text-[#F7B917] transition">Footwear Collection</Link></li>
                  <li><Link to="/shop?category=mobiles" className="hover:text-[#F7B917] transition">Mobile Phones</Link></li>
                  <li><Link to="/shop?category=laptops" className="hover:text-[#F7B917] transition">Laptops & Ultrabooks</Link></li>
                  <li><Link to="/shop?category=earphones" className="hover:text-[#F7B917] transition">Earphones & Audio</Link></li>
                  <li><Link to="/shop?category=tablets" className="hover:text-[#F7B917] transition">Tablets & Pads</Link></li>
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white/60 mb-3.5">
                  Account & Sell
                </h4>
                <ul className="space-y-2.5 text-sm text-white/85">
                  <li><Link to="/login" className="hover:text-[#F7B917] transition">Login with Email OTP</Link></li>
                  <li><Link to="/sell" className="hover:text-[#F7B917] transition">Sell on VMarkettt</Link></li>
                  <li><Link to="/orders" className="hover:text-[#F7B917] transition">Track My Orders</Link></li>
                  <li><Link to="/wishlist" className="hover:text-[#F7B917] transition">Wishlist / Likes</Link></li>
                  <li><Link to="/cart" className="hover:text-[#F7B917] transition">Shopping Cart</Link></li>
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white/60 mb-3.5">
                  Company &amp; Support
                </h4>
                <ul className="space-y-2.5 text-sm text-white/85">
                  <li><Link to="/about" className="hover:text-[#F7B917] transition">About Us</Link></li>
                  <li><Link to="/faq" className="hover:text-[#F7B917] transition">FAQ &amp; Help</Link></li>
                  <li><Link to="/shop?category=clothing" className="hover:text-[#F7B917] transition">Clothing Brands</Link></li>
                  <li><Link to="/shop?category=accessories" className="hover:text-[#F7B917] transition">Watches &amp; Bags</Link></li>
                  <li>
                    <a
                      href="mailto:vaibhavwarwate@gmail.com?subject=VMarkettt%20Support"
                      className="inline-flex items-center gap-1.5 text-[#F7B917] hover:underline break-all"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      vaibhavwarwate@gmail.com
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/70">
            <p className="text-center sm:text-left">
              © {new Date().getFullYear()} VMarkettt · Developed by{' '}
              <strong className="text-white">Mr. Vaibhav Warwate</strong> (DYP Talsande, Kolhapur, Maharashtra)
            </p>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1 font-semibold">
                Coupons: WELCOME25 · FIRST500 · MAROON15
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
