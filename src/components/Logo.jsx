import React from 'react';
import { Link } from 'react-router-dom';

export default function Logo({ className = '' }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2.5 rounded-full bg-white px-2.5 py-1.5 pr-4 shadow-sm border border-[#ecece9] transition hover:shadow-md ${className}`}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F7B917] text-[#141716]">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5.5 6.5L12 18l6.5-11.5" />
        </svg>
      </span>
      <span className="text-[16px] font-extrabold tracking-tight text-[#141716]">
        VMarkettt
      </span>
    </Link>
  );
}
