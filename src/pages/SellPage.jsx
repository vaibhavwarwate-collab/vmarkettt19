import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Store, Plus, Trash2, Upload, Eye, CheckCircle2, EyeOff } from 'lucide-react';
import { api } from '../lib/api.js';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../lib/format.js';

const PRESET_IMAGES = [
  { label: 'Sneaker Mint', src: '/images/shoe-mint.jpg' },
  { label: 'Sneaker Maroon', src: '/images/shoe-high-maroon.jpg' },
  { label: 'Runner Black', src: '/images/shoe-black-orange.jpg' },
  { label: 'Phone Maroon', src: '/images/phone-maroon.jpg' },
  { label: 'Phone Green', src: '/images/phone-green.jpg' },
  { label: 'Laptop Silver', src: '/images/laptop-silver.jpg' },
  { label: 'Headphones', src: '/images/headphones-maroon.jpg' },
  { label: 'Hoodie Maroon', src: '/images/hoodie-maroon.jpg' },
];

export default function SellPage() {
  const { user, openAuthModal, refreshProducts, toast } = useStore();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    title: '',
    brand: '',
    category: 'shoes',
    price: '',
    mrp: '',
    stock: '15',
    sizes: 'UK 7, UK 8, UK 9, UK 10',
    colorName: 'Forest Green',
    colorHex: '#154237',
    description: '',
    image: '/images/shoe-mint.jpg',
  });
  const [publishing, setPublishing] = useState(false);

  const loadListings = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.myProducts();
      setListings(res.products || []);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, [user]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Please upload a PNG, JPG, or WebP image.', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast('Image must be smaller than 4 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, image: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const publishListing = async (e) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setPublishing(true);
    try {
      const payload = {
        title: form.title.trim(),
        brand: form.brand.trim(),
        category: form.category,
        price: Number(form.price),
        mrp: Number(form.mrp || form.price),
        stock: Number(form.stock || 10),
        description: form.description.trim(),
        colors: [{ name: form.colorName.trim() || 'Default', hex: form.colorHex }],
        sizes: form.sizes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        images: [form.image],
      };
      const res = await api.createProduct(payload);
      setListings((prev) => [res.product, ...prev]);
      refreshProducts();
      setForm({
        title: '',
        brand: '',
        category: 'shoes',
        price: '',
        mrp: '',
        stock: '15',
        sizes: 'UK 7, UK 8, UK 9, UK 10',
        colorName: 'Forest Green',
        colorHex: '#154237',
        description: '',
        image: '/images/shoe-mint.jpg',
      });
      toast(`"${res.product.title}" is now live on VMarkettt!`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setPublishing(false);
    }
  };

  const toggleActive = async (item) => {
    try {
      const res = await api.updateProduct(item.id, { active: !item.active });
      setListings((prev) => prev.map((x) => (x.id === item.id ? res.product : x)));
      refreshProducts();
      toast(res.product.active ? 'Listing published' : 'Listing paused', 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const deleteListing = async (item) => {
    try {
      await api.deleteProduct(item.id);
      setListings((prev) => prev.filter((x) => x.id !== item.id));
      refreshProducts();
      toast('Listing deleted', 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      {/* Hero Banner */}
      <div className="rounded-[32px] hero-grid-bg bg-gradient-to-r from-[#7A1E34] to-[#154237] p-7 sm:p-10 text-white mb-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
          <Store className="h-3.5 w-3.5 text-[#F7B917]" /> VMarkettt Seller Hub
        </span>
        <h1 className="mt-3 text-3xl sm:text-5xl font-extrabold tracking-tight">
          Sell your products online in minutes.
        </h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-base text-white/80">
          List smartphones, laptops, earphones, shoes, clothing, and accessories directly into the live VMarkettt marketplace — stored in Supabase Postgres &amp; Storage and instantly shoppable by every buyer.
        </p>
        {!user && (
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="mt-5 rounded-full bg-[#F7B917] px-6 py-3 text-sm font-extrabold text-[#141716]"
          >
            Login with Email OTP to Start Selling
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Publish New Listing Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={publishListing}
            className="rounded-[28px] border border-[#e7e8e6] bg-[#fafafa] p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--brand)] text-white">
                <Plus className="h-5 w-5" />
              </span>
              <h2 className="text-xl font-extrabold text-[#141716]">List a New Product</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                  Product Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Urban Knit Runner Pro"
                  className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                  Brand *
                </label>
                <input
                  required
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="e.g. Nike / Apple / Sony"
                  className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                  Category *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                >
                  <option value="shoes">Shoes</option>
                  <option value="footwear">Footwear</option>
                  <option value="mobiles">Mobiles</option>
                  <option value="laptops">Laptops</option>
                  <option value="earphones">Earphones</option>
                  <option value="tablets">Tablets</option>
                  <option value="clothing">Clothing</option>
                  <option value="accessories">Accessories</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                  Stock Quantity *
                </label>
                <input
                  required
                  type="number"
                  min={1}
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                  Selling Price (₹) *
                </label>
                <input
                  required
                  type="number"
                  min={1}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="4999"
                  className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                  MRP (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                  placeholder="6999"
                  className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                  Primary Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.colorHex}
                    onChange={(e) => setForm({ ...form, colorHex: e.target.value })}
                    className="h-11 w-12 cursor-pointer rounded-xl border border-[#dddedc] bg-white p-1"
                  />
                  <input
                    value={form.colorName}
                    onChange={(e) => setForm({ ...form, colorName: e.target.value })}
                    className="flex-1 rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                  Sizes / Storage (comma separated)
                </label>
                <input
                  value={form.sizes}
                  onChange={(e) => setForm({ ...form, sizes: e.target.value })}
                  placeholder="S, M, L, XL or 128GB, 256GB"
                  className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                  Product Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Highlight materials, features, warranty, and why buyers will love it..."
                  className="w-full rounded-2xl border border-[#dddedc] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--brand)] resize-none"
                />
              </div>
            </div>

            {/* Image Picker / Upload */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                Product Image (Upload or Choose Preset)
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <img
                  src={form.image}
                  alt="Preview"
                  className="h-24 w-24 rounded-2xl border border-[#e3e4e2] bg-white object-contain p-2"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d6d7d5] bg-white px-5 py-2.5 text-xs font-bold text-[#141716] hover:border-[var(--brand)]">
                  <Upload className="h-4 w-4 text-[var(--brand)]" />
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {PRESET_IMAGES.map((p) => (
                  <button
                    key={p.src}
                    type="button"
                    onClick={() => setForm({ ...form, image: p.src })}
                    className={`shrink-0 rounded-xl border-2 bg-white p-1.5 transition ${
                      form.image === p.src ? 'border-[var(--brand)]' : 'border-transparent'
                    }`}
                    title={p.label}
                  >
                    <img src={p.src} alt={p.label} className="h-12 w-12 object-contain" />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={publishing}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand)] py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-[var(--brand-deep)] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4.5 w-4.5" />
              {user
                ? publishing
                  ? 'Publishing Listing...'
                  : 'Publish Product Live'
                : 'Sign In to Publish'}
            </button>
          </form>
        </div>

        {/* My Active Listings */}
        <div className="lg:col-span-5">
          <div className="rounded-[28px] border border-[#e7e8e6] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-extrabold text-[#141716] mb-4">
              My Listings ({listings.length})
            </h2>

            {!user ? (
              <p className="py-10 text-center text-sm text-[#646b68]">
                Sign in with your Email OTP to view and manage products you&apos;ve listed.
              </p>
            ) : loading ? (
              <div className="h-32 animate-pulse rounded-2xl bg-[#f2f3f2]" />
            ) : listings.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#646b68]">
                No custom listings yet. Publish your first product on the left!
              </p>
            ) : (
              <div className="space-y-3">
                {listings.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#ecece9] bg-[#fafafa] p-3"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-16 w-16 rounded-xl bg-white object-contain p-1 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#141716]">{item.title}</p>
                      <p className="text-xs text-[#646b68] capitalize">
                        {item.brand} · {formatINR(item.price)} · Stock {item.stock}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.active
                            ? 'bg-[#e8f5ee] text-[#154237]'
                            : 'bg-[#f8ecef] text-[#7A1E34]'
                        }`}
                      >
                        {item.active ? 'Live' : 'Paused'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Link
                        to={`/product/${item.slug}`}
                        className="rounded-full p-2 text-[#555] hover:bg-white"
                        title="View listing"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleActive(item)}
                        className="rounded-full p-2 text-[#555] hover:bg-white"
                        title={item.active ? 'Pause listing' : 'Activate listing'}
                      >
                        <EyeOff className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteListing(item)}
                        className="rounded-full p-2 text-[#7A1E34] hover:bg-[#f8ecef]"
                        title="Delete listing"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
