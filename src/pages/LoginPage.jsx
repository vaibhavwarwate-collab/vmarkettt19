import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles, Store, PackageCheck } from 'lucide-react';
import { OtpAuthPanel } from '../components/AuthModal.jsx';
import { useStore } from '../context/StoreContext.jsx';

export default function LoginPage() {
  const { user } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate('/account', { replace: true });
  }, [user, navigate]);

  return (
    <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-10 py-10 sm:py-16">
      <div className="overflow-hidden rounded-[34px] border border-[#e7e8e6] bg-white shadow-xl shadow-black/5 grid md:grid-cols-12">
        {/* Left Editorial Brand Panel */}
        <div className="md:col-span-5 hero-grid-bg bg-[var(--brand)] p-8 sm:p-10 text-white flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck className="h-3.5 w-3.5 text-[#F7B917]" />
              Gmail OTP · Password
            </span>
            <h1 className="mt-5 text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight">
              One account to buy, like &amp; sell.
            </h1>
            <p className="mt-3 text-sm text-white/80 leading-relaxed">
              Sign in easily with a Gmail OTP or instant email &amp; password — works smoothly on mobile and desktop.
            </p>

            <ul className="mt-7 space-y-3.5 text-sm text-white/90">
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/12">
                  <Sparkles className="h-4 w-4 text-[#F7B917]" />
                </span>
                Unlock WELCOME25 for 25% off
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/12">
                  <PackageCheck className="h-4 w-4 text-[#F7B917]" />
                </span>
                Track live orders &amp; save wishlists
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/12">
                  <Store className="h-4 w-4 text-[#F7B917]" />
                </span>
                List &amp; sell your own products
              </li>
            </ul>
          </div>

          <div className="mt-8 rounded-2xl bg-[#7A1E34] p-4 shadow-lg">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              Festive Bonus
            </p>
            <p className="mt-1 text-base font-extrabold">
              Use MAROON15 or FIRST500 on checkout
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-7 sm:p-10 lg:p-12 flex items-center">
          <div className="w-full max-w-md mx-auto">
            <OtpAuthPanel initialMode="login" onSuccess={() => navigate('/account')} />
          </div>
        </div>
      </div>
    </div>
  );
}
