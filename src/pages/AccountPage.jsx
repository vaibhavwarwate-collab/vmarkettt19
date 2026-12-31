import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, Heart, Store, LogOut, Save, Mail, Phone, User } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';

export default function AccountPage() {
  const { user, setUser, logout, wishlistIds, openAuthModal, toast } = useStore();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [orderCount, setOrderCount] = useState(0);
  const [listingCount, setListingCount] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      Promise.all([api.orders(), api.myProducts()])
        .then(([ord, prods]) => {
          setOrderCount(ord.orders?.length || 0);
          setListingCount(prods.products?.length || 0);
        })
        .catch(() => {});
    }
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-3xl font-extrabold text-[#141716]">Your VMarkettt Account</h1>
        <p className="mt-2 text-sm text-[#646b68]">
          Sign in with your phone number OTP, Gmail OTP, or password to manage orders, profile, wishlist, and seller listings.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="mt-6 rounded-full bg-[var(--brand)] px-7 py-3.5 text-sm font-bold text-white"
        >
          Login / Register
        </button>
      </div>
    );
  }

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile({ name: name.trim(), phone: phone.trim() });
      setUser(res.user);
      toast('Profile updated successfully!');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      {/* Header Card */}
      <div className="rounded-[30px] hero-grid-bg bg-[var(--brand)] p-7 sm:p-9 text-white flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-full text-2xl font-extrabold text-white ring-4 ring-[#F7B917]"
            style={{ backgroundColor: user.avatarColor || '#7A1E34' }}
          >
            {user.name?.[0]?.toUpperCase()}
          </span>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{user.name}</h1>
            <p className="text-sm text-white/80">{user.email || user.phone}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
          className="inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-2.5 text-sm font-bold text-white hover:bg-[#7A1E34] transition"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>

      {/* Stats Grid */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/orders"
          className="flex items-center gap-4 rounded-[24px] border border-[#e7e8e6] bg-[#fafafa] p-5 hover:border-[var(--brand)] transition"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)]">
            <Package className="h-6 w-6" />
          </span>
          <div>
            <p className="text-2xl font-extrabold text-[#141716]">{orderCount}</p>
            <p className="text-xs font-bold uppercase tracking-wider text-[#646b68]">Orders Placed</p>
          </div>
        </Link>

        <Link
          to="/wishlist"
          className="flex items-center gap-4 rounded-[24px] border border-[#e7e8e6] bg-[#fafafa] p-5 hover:border-[#7A1E34] transition"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f8ecef] text-[#7A1E34]">
            <Heart className="h-6 w-6" />
          </span>
          <div>
            <p className="text-2xl font-extrabold text-[#141716]">{wishlistIds.length}</p>
            <p className="text-xs font-bold uppercase tracking-wider text-[#646b68]">Liked Items</p>
          </div>
        </Link>

        <Link
          to="/sell"
          className="flex items-center gap-4 rounded-[24px] border border-[#e7e8e6] bg-[#fafafa] p-5 hover:border-[var(--brand)] transition"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff8e1] text-[#8a6200]">
            <Store className="h-6 w-6" />
          </span>
          <div>
            <p className="text-2xl font-extrabold text-[#141716]">{listingCount}</p>
            <p className="text-xs font-bold uppercase tracking-wider text-[#646b68]">My Listings</p>
          </div>
        </Link>
      </div>

      {/* Edit Profile Form */}
      <form
        onSubmit={saveProfile}
        className="mt-8 rounded-[28px] border border-[#e7e8e6] bg-white p-6 sm:p-8 shadow-sm space-y-5"
      >
        <h2 className="text-xl font-extrabold text-[#141716]">Profile Settings</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#555c58]">
              <User className="h-3.5 w-3.5" /> Full Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl border border-[#dddedc] bg-[#fafafa] px-4 py-3 text-sm font-medium outline-none focus:border-[var(--brand)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#555c58]">
              <Phone className="h-3.5 w-3.5" /> Phone
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-2xl border border-[#dddedc] bg-[#fafafa] px-4 py-3 text-sm font-medium outline-none focus:border-[var(--brand)] focus:bg-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#555c58]">
              <Mail className="h-3.5 w-3.5" /> Verified Email
            </label>
            <input
              disabled
              value={user.email || 'Signed in via Phone OTP'}
              className="w-full rounded-2xl border border-[#ecece9] bg-[#f2f3f2] px-4 py-3 text-sm font-medium text-[#646b68]"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-6 py-3 text-sm font-bold text-white hover:bg-[var(--brand-deep)] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
