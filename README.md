# VMarkettt — Full-Stack E-Commerce Store (React + Vite + Supabase)

A modern, full-stack, multi-category **Buy & Sell** e-commerce store built with **React 19 + Vite + Tailwind CSS v4** and powered end-to-end by **Supabase** (Postgres, Auth, Storage, Row Level Security, and atomic RPC transactions).

---

## Connected Supabase Backend

- **Project Name**: `kartiq-ecommerce-store` (ref: `vukurbkpdmdfmppclloz`)
- **Region**: `ap-south-1` (Mumbai)
- **Env Config**: `.env` (git-ignored) holds `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`).

### Database Tables (`public` schema — all RLS enabled)
| Table | Purpose |
| --- | --- |
| `categories` | 8 store categories (Shoes, Footwear, Mobiles, Laptops, Earphones, Tablets, Clothing, Accessories) |
| `coupons` | Server-validated coupons (`WELCOME25`, `FIRST500`, `SAVE10`, `MAROON15`) |
| `profiles` | Customer/seller profiles synced 1:1 with `auth.users` via trigger (supports both Email & Phone-only signups) |
| `products` | 24 seeded products + live seller-published listings |
| `reviews` | Product reviews with automatic rating/count recalculation trigger |
| `wishlist` | Per-user liked products |
| `cart_items` | Persistent shopping cart per signed-in user |
| `orders` | Placed orders (`VMT-XXXXXX`) with customer details, shipping address, payment & status |
| `order_items` | Line items linked to each order |
| `newsletter_subscribers` | Footer newsletter email signups (insert-only for public privacy) |
| `contact_inquiries` | Support / contact form submissions from `/faq` |

### Auth Options
1. **Gmail / Email OTP (Default)**: Calls `supabase.auth.signInWithOtp({ email })` & `verifyOtp({ email, token, type: 'email' })`.
   - *On Supabase Free plan projects created on/after June 3, 2026, switching from magic link to a 6-digit `{{ .Token }}` email code requires adding a custom SMTP provider (e.g. Resend or Gmail App Password SMTP) in Dashboard → Authentication → Emails → SMTP Settings.*
2. **Email + Password**: Instant login & signup on **any phone or laptop** with zero localhost links.
3. **Phone OTP (`+91` SMS)**: Helper functions (`sendPhoneOtp` / `verifyPhoneOtp`) are ready in `src/lib/api.js` once an SMS provider (Twilio, MessageBird, Vonage, or TextLocal) is enabled in Supabase Dashboard → Authentication → Sign In / Providers → Phone.

### Opening on Your Phone Over Wi-Fi (No `localhost` Error)
Vite is configured with `host: true`, so when you run `npm run dev` or `npm run preview`, open the **Network** URL shown in your terminal (e.g. `http://<your-mac-ip>:5173`) on your phone while connected to the same Wi-Fi. For permanent public links anywhere, deploy the built app to Vercel or Netlify and update Supabase **Authentication → URL Configuration → Site URL**.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Ensure .env contains VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
cp .env.example .env

# 3. Start Vite dev server (accessible on desktop + phone Wi-Fi)
npm run dev
```

### Production Build & Preview

```bash
npm run build
npm run preview
```

---

## Developer & Support

- **Developed By:** Mr. Vaibhav Warwate — student from DYP Talsande, Kolhapur, Maharashtra, with a great vision of empowering e-commerce.
- **Official Support Email:** [vaibhavwarwate@gmail.com](mailto:vaibhavwarwate@gmail.com)
- **Live Site:** https://vmarkettt19.vercel.app/
