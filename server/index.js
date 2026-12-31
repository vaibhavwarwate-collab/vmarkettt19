import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  db,
  UPLOAD_ROOT,
  formatProduct,
  formatUser,
  formatOrder,
} from './db.js';
import {
  attachUser,
  requireAuth,
  hashSecret,
  generateOtp,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  extractToken,
  pickAvatarColor,
  OTP_TTL_MS,
  MAX_OTP_ATTEMPTS,
} from './auth.js';
import { sendOtpEmail, isLiveMailConfigured } from './mailer.js';
import { seedDatabase } from './seed.js';
import { CATEGORIES, COUPONS } from './seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

// Auto-seed SQLite database on first startup
seedDatabase({ force: false });

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8mb' }));
app.use(attachUser);

// Static serving for seller-uploaded product images
app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '7d' }));

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function saveDataUrlImage(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 5 * 1024 * 1024) {
    throw new Error('Image size must be under 5 MB.');
  }
  const filename = `prod-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_ROOT, filename), buffer);
  return `/uploads/${filename}`;
}

function computeCouponDiscount(code, subtotal) {
  if (!code) return { coupon: null, discount: 0, error: null };
  const normalized = String(code).trim().toUpperCase();
  const coupon = COUPONS[normalized];
  if (!coupon) return { coupon: null, discount: 0, error: 'Invalid coupon code.' };
  if (subtotal < coupon.minOrder) {
    return {
      coupon: null,
      discount: 0,
      error: `Minimum order ₹${coupon.minOrder.toLocaleString('en-IN')} required for ${coupon.code}.`,
    };
  }
  let discount =
    coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(discount, subtotal);
  return { coupon, discount, error: null };
}

function loadUserCart(userId) {
  const rows = db
    .prepare(
      `SELECT c.id, c.product_id, c.color, c.size, c.quantity, c.unit_price,
              p.slug, p.title, p.brand, p.category, p.price as current_price, p.mrp, p.stock, p.images_json, p.active
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC`
    )
    .all(userId);

  return rows.map((r) => {
    let images = [];
    try {
      images = JSON.parse(r.images_json || '[]');
    } catch {
      images = [];
    }
    return {
      id: r.id,
      productId: r.product_id,
      slug: r.slug,
      title: r.title,
      brand: r.brand,
      category: r.category,
      image: images[0] || '/images/shoe-mint.jpg',
      color: r.color,
      size: r.size,
      quantity: r.quantity,
      unitPrice: r.current_price,
      mrp: r.mrp,
      stock: r.stock,
      active: Boolean(r.active),
    };
  });
}

// ---------------------------------------------------------------------------
// Health & Meta
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  const productCount = db.prepare('SELECT COUNT(*) as c FROM products WHERE active = 1').get().c;
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const orderCount = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
  res.json({
    ok: true,
    mailMode: isLiveMailConfigured() ? 'email' : 'demo',
    counts: { products: productCount, users: userCount, orders: orderCount },
  });
});

app.get('/api/categories', (_req, res) => {
  const rows = db
    .prepare('SELECT category, COUNT(*) as count FROM products WHERE active = 1 GROUP BY category')
    .all();
  const countMap = new Map(rows.map((r) => [r.category, r.count]));
  const total = rows.reduce((acc, r) => acc + r.count, 0);
  res.json(
    CATEGORIES.map((c) => ({
      ...c,
      count: c.id === 'all' ? total : countMap.get(c.id) || 0,
    }))
  );
});

app.get('/api/brands', (_req, res) => {
  const rows = db
    .prepare(
      'SELECT brand, COUNT(*) as count FROM products WHERE active = 1 GROUP BY brand ORDER BY count DESC, brand ASC'
    )
    .all();
  res.json(rows);
});

// ---------------------------------------------------------------------------
// Auth (Email + 6-digit OTP)
// ---------------------------------------------------------------------------
app.post('/api/auth/send-otp', async (req, res) => {
  try {
    const rawEmail = String(req.body?.email || '').trim().toLowerCase();
    const purpose = req.body?.purpose === 'register' ? 'register' : 'login';
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const phone = String(req.body?.phone || '').trim().slice(0, 20);

    if (!isValidEmail(rawEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(rawEmail);
    if (purpose === 'register' && name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name to register.' });
    }
    if (purpose === 'login' && !existingUser) {
      // Friendly automatic switch guidance while keeping registration super easy
      return res.status(404).json({
        error: 'No account found with this email yet. Switch to Register to create one in seconds.',
        code: 'USER_NOT_FOUND',
      });
    }
    if (purpose === 'register' && existingUser) {
      return res.status(409).json({
        error: 'This email is already registered. Please sign in with OTP instead.',
        code: 'USER_EXISTS',
      });
    }

    // Basic cooldown: prevent spamming multiple OTPs within 10 seconds
    const recent = db
      .prepare('SELECT created_at, expires_at FROM otp_codes WHERE email = ? ORDER BY id DESC LIMIT 1')
      .get(rawEmail);
    if (recent && recent.expires_at - OTP_TTL_MS > Date.now() - 8000) {
      return res.status(429).json({ error: 'Please wait a few seconds before requesting another OTP.' });
    }

    // Invalidate earlier unconsumed OTPs for this email
    db.prepare('UPDATE otp_codes SET consumed_at = ? WHERE email = ? AND consumed_at IS NULL').run(
      Date.now(),
      rawEmail
    );

    const otp = generateOtp();
    const codeHash = hashSecret(`${rawEmail}:${otp}`);
    const expiresAt = Date.now() + OTP_TTL_MS;

    db.prepare(
      `INSERT INTO otp_codes (email, code_hash, purpose, pending_name, pending_phone, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(rawEmail, codeHash, purpose, name, phone, expiresAt);

    const delivery = await sendOtpEmail({ email: rawEmail, otp, purpose });
    const payload = {
      ok: true,
      email: rawEmail,
      purpose,
      expiresAt,
      mode: delivery.mode,
      message:
        delivery.mode === 'email'
          ? `A 6-digit OTP has been sent to ${rawEmail}.`
          : `Demo OTP mode active — code generated for ${rawEmail}.`,
    };
    if (delivery.mode === 'demo') {
      payload.demoOtp = otp;
    }
    res.json(payload);
  } catch (err) {
    console.error('[send-otp]', err);
    res.status(500).json({ error: 'Unable to send OTP right now. Please try again.' });
  }
});

app.post('/api/auth/verify-otp', (req, res) => {
  try {
    const rawEmail = String(req.body?.email || '').trim().toLowerCase();
    const otp = String(req.body?.otp || '').replace(/\D/g, '').trim();

    if (!isValidEmail(rawEmail) || otp.length !== 6) {
      return res.status(400).json({ error: 'Enter a valid email and 6-digit OTP code.' });
    }

    const record = db
      .prepare(
        `SELECT * FROM otp_codes
         WHERE email = ? AND consumed_at IS NULL
         ORDER BY id DESC LIMIT 1`
      )
      .get(rawEmail);

    if (!record) {
      return res.status(400).json({ error: 'No active OTP found. Please request a new code.' });
    }
    if (record.expires_at < Date.now()) {
      return res.status(400).json({ error: 'This OTP has expired. Please request a fresh code.' });
    }
    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
    }

    const expectedHash = hashSecret(`${rawEmail}:${otp}`);
    const matches = crypto.timingSafeEqual(
      Buffer.from(record.code_hash, 'hex'),
      Buffer.from(expectedHash, 'hex')
    );

    if (!matches) {
      db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(record.id);
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - (record.attempts + 1));
      return res.status(400).json({
        error: `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      });
    }

    db.prepare('UPDATE otp_codes SET consumed_at = ? WHERE id = ?').run(Date.now(), record.id);

    let userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(rawEmail);
    let isNewUser = false;

    if (!userRow) {
      const displayName = record.pending_name || rawEmail.split('@')[0];
      const info = db
        .prepare(
          `INSERT INTO users (name, email, phone, avatar_color)
           VALUES (?, ?, ?, ?)`
        )
        .run(displayName, rawEmail, record.pending_phone || '', pickAvatarColor(rawEmail));
      userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
      isNewUser = true;
    }

    const { rawToken, expiresAt } = createSession(userRow.id);
    setSessionCookie(res, rawToken, expiresAt);

    res.json({
      ok: true,
      isNewUser,
      token: rawToken,
      user: formatUser(userRow),
    });
  } catch (err) {
    console.error('[verify-otp]', err);
    res.status(500).json({ error: 'OTP verification failed. Please try again.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractToken(req);
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSecret(token));
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.user) return res.json({ user: null });
  res.json({ user: req.user });
});

app.put('/api/auth/profile', requireAuth, (req, res) => {
  const name = String(req.body?.name ?? req.user.name).trim().slice(0, 80);
  const phone = String(req.body?.phone ?? req.user.phone).trim().slice(0, 20);
  const address = req.body?.address && typeof req.body.address === 'object' ? req.body.address : req.user.address;

  if (name.length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters.' });
  }

  db.prepare('UPDATE users SET name = ?, phone = ?, address_json = ? WHERE id = ?').run(
    name,
    phone,
    JSON.stringify(address),
    req.user.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ ok: true, user: formatUser(updated) });
});

// ---------------------------------------------------------------------------
// Products & Reviews & Seller Listings
// ---------------------------------------------------------------------------
app.get('/api/products', (req, res) => {
  const {
    q = '',
    category = 'all',
    brand = '',
    minPrice,
    maxPrice,
    minRating,
    inStock,
    popular,
    isNew,
    sellerOnly,
    sort = 'featured',
    limit = '60',
  } = req.query;

  const where = ['active = 1'];
  const params = [];

  if (sellerOnly === 'true' && req.user) {
    where.push('seller_id = ?');
    params.push(req.user.id);
  }
  if (category && category !== 'all') {
    where.push('LOWER(category) = LOWER(?)');
    params.push(String(category));
  }
  if (brand) {
    const brands = String(brand)
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);
    if (brands.length > 0) {
      where.push(`LOWER(brand) IN (${brands.map(() => 'LOWER(?)').join(',')})`);
      params.push(...brands);
    }
  }
  if (q && String(q).trim()) {
    const pattern = `%${String(q).trim()}%`;
    where.push('(title LIKE ? OR brand LIKE ? OR category LIKE ? OR description LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }
  if (minPrice !== undefined && minPrice !== '') {
    where.push('price >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    where.push('price <= ?');
    params.push(Number(maxPrice));
  }
  if (minRating !== undefined && minRating !== '') {
    where.push('rating >= ?');
    params.push(Number(minRating));
  }
  if (inStock === 'true') {
    where.push('stock > 0');
  }
  if (popular === 'true') {
    where.push('is_popular = 1');
  }
  if (isNew === 'true') {
    where.push('is_new = 1');
  }

  let orderBy = 'is_popular DESC, is_new DESC, id ASC';
  switch (sort) {
    case 'price_asc':
      orderBy = 'price ASC';
      break;
    case 'price_desc':
      orderBy = 'price DESC';
      break;
    case 'rating':
      orderBy = 'rating DESC, review_count DESC';
      break;
    case 'newest':
      orderBy = 'id DESC';
      break;
    case 'discount':
      orderBy = '((mrp - price) * 1.0 / CASE WHEN mrp > 0 THEN mrp ELSE 1 END) DESC';
      break;
    default:
      break;
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 60, 1), 100);
  const sql = `SELECT * FROM products WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT ?`;
  const rows = db.prepare(sql).all(...params, safeLimit);

  res.json({
    products: rows.map(formatProduct),
    total: rows.length,
  });
});

app.get('/api/products/mine', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM products WHERE seller_id = ? ORDER BY id DESC')
    .all(req.user.id);
  res.json({ products: rows.map(formatProduct) });
});

app.get('/api/products/:idOrSlug', (req, res) => {
  const key = req.params.idOrSlug;
  const isNumeric = /^\d+$/.test(key);
  const row = isNumeric
    ? db.prepare('SELECT * FROM products WHERE id = ?').get(Number(key))
    : db.prepare('SELECT * FROM products WHERE slug = ?').get(key);

  if (!row) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const product = formatProduct(row);
  const reviews = db
    .prepare(
      'SELECT id, product_id, user_name, rating, title, comment, verified, created_at FROM reviews WHERE product_id = ? ORDER BY id DESC'
    )
    .all(row.id)
    .map((r) => ({
      id: r.id,
      userName: r.user_name,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      verified: Boolean(r.verified),
      createdAt: r.created_at,
    }));

  const related = db
    .prepare(
      'SELECT * FROM products WHERE category = ? AND id != ? AND active = 1 ORDER BY is_popular DESC, rating DESC LIMIT 4'
    )
    .all(row.category, row.id)
    .map(formatProduct);

  res.json({ product, reviews, related });
});

app.post('/api/products', requireAuth, (req, res) => {
  try {
    const title = String(req.body?.title || '').trim().slice(0, 120);
    const brand = String(req.body?.brand || '').trim().slice(0, 60);
    const category = String(req.body?.category || 'accessories').trim().toLowerCase();
    const price = Math.round(Number(req.body?.price));
    const mrp = Math.round(Number(req.body?.mrp || price));
    const stock = Math.max(0, Math.round(Number(req.body?.stock ?? 10)));
    const description = String(req.body?.description || '').trim().slice(0, 2000);
    const colors = Array.isArray(req.body?.colors) && req.body.colors.length
      ? req.body.colors
      : [{ name: 'Default', hex: '#154237' }];
    const sizes = Array.isArray(req.body?.sizes) && req.body.sizes.length
      ? req.body.sizes
      : ['Standard'];
    const specs = Array.isArray(req.body?.specs) ? req.body.specs : [];

    if (title.length < 3 || brand.length < 2) {
      return res.status(400).json({ error: 'Product title and brand are required.' });
    }
    if (!Number.isFinite(price) || price < 1) {
      return res.status(400).json({ error: 'Please provide a valid selling price.' });
    }
    if (description.length < 10) {
      return res.status(400).json({ error: 'Please add a short product description (10+ characters).' });
    }

    const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
    const savedImages = [];
    for (const img of rawImages.slice(0, 5)) {
      if (typeof img === 'string' && img.startsWith('data:image/')) {
        savedImages.push(saveDataUrlImage(img));
      } else if (typeof img === 'string' && (img.startsWith('/images/') || img.startsWith('/uploads/'))) {
        savedImages.push(img);
      }
    }
    if (savedImages.length === 0) {
      savedImages.push('/images/shoe-mint.jpg');
    }

    const baseSlug = slugify(title) || `product-${Date.now()}`;
    const slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
    const subLabel = `${colors.length} COLOR${colors.length === 1 ? '' : 'S'}`;

    const result = db
      .prepare(
        `INSERT INTO products (
          slug, title, brand, category, sub_label, price, mrp, stock,
          rating, review_count, description, images_json, colors_json,
          sizes_json, specs_json, is_popular, is_new, seller_id, seller_name, active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 4.8, 0, ?, ?, ?, ?, ?, 0, 1, ?, ?, 1)`
      )
      .run(
        slug,
        title,
        brand,
        category,
        subLabel,
        price,
        Math.max(mrp, price),
        stock,
        description,
        JSON.stringify(savedImages),
        JSON.stringify(colors),
        JSON.stringify(sizes),
        JSON.stringify(specs),
        req.user.id,
        req.user.name
      );

    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ ok: true, product: formatProduct(created) });
  } catch (err) {
    console.error('[create-product]', err);
    res.status(400).json({ error: err.message || 'Could not publish product listing.' });
  }
});

app.put('/api/products/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Listing not found.' });
  if (row.seller_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only edit products you listed.' });
  }

  const title = req.body?.title !== undefined ? String(req.body.title).trim().slice(0, 120) : row.title;
  const price = req.body?.price !== undefined ? Math.max(1, Math.round(Number(req.body.price))) : row.price;
  const mrp = req.body?.mrp !== undefined ? Math.max(price, Math.round(Number(req.body.mrp))) : row.mrp;
  const stock = req.body?.stock !== undefined ? Math.max(0, Math.round(Number(req.body.stock))) : row.stock;
  const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : row.active;

  db.prepare(
    'UPDATE products SET title = ?, price = ?, mrp = ?, stock = ?, active = ? WHERE id = ?'
  ).run(title, price, mrp, stock, active, id);

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json({ ok: true, product: formatProduct(updated) });
});

app.delete('/api/products/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Listing not found.' });
  if (row.seller_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete products you listed.' });
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/products/:id/reviews', requireAuth, (req, res) => {
  const productId = Number(req.params.id);
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5)));
  const title = String(req.body?.title || '').trim().slice(0, 100);
  const comment = String(req.body?.comment || '').trim().slice(0, 1000);
  if (comment.length < 5) {
    return res.status(400).json({ error: 'Please write at least a short review.' });
  }

  db.prepare(
    `INSERT INTO reviews (product_id, user_id, user_name, rating, title, comment, verified)
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  ).run(productId, req.user.id, req.user.name, rating, title, comment);

  const stats = db
    .prepare('SELECT COUNT(*) as cnt, AVG(rating) as avg_rating FROM reviews WHERE product_id = ?')
    .get(productId);
  db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(
    Number((stats.avg_rating || rating).toFixed(1)),
    stats.cnt,
    productId
  );

  const reviews = db
    .prepare(
      'SELECT id, user_name, rating, title, comment, verified, created_at FROM reviews WHERE product_id = ? ORDER BY id DESC'
    )
    .all(productId)
    .map((r) => ({
      id: r.id,
      userName: r.user_name,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      verified: Boolean(r.verified),
      createdAt: r.created_at,
    }));

  res.status(201).json({
    ok: true,
    reviews,
    rating: Number((stats.avg_rating || rating).toFixed(1)),
    reviewCount: stats.cnt,
  });
});

// ---------------------------------------------------------------------------
// Wishlist
// ---------------------------------------------------------------------------
app.get('/api/wishlist', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT p.* FROM wishlist w
       JOIN products p ON p.id = w.product_id
       WHERE w.user_id = ? AND p.active = 1
       ORDER BY w.created_at DESC`
    )
    .all(req.user.id);
  res.json({
    ids: rows.map((r) => r.id),
    products: rows.map(formatProduct),
  });
});

app.post('/api/wishlist/toggle', requireAuth, (req, res) => {
  const productId = Number(req.body?.productId);
  const exists = db
    .prepare('SELECT 1 FROM wishlist WHERE user_id = ? AND product_id = ?')
    .get(req.user.id, productId);
  if (exists) {
    db.prepare('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?').run(
      req.user.id,
      productId
    );
  } else {
    const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    db.prepare('INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)').run(
      req.user.id,
      productId
    );
  }
  const rows = db.prepare('SELECT product_id FROM wishlist WHERE user_id = ?').all(req.user.id);
  res.json({ ok: true, wishlisted: !exists, ids: rows.map((r) => r.product_id) });
});

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------
app.get('/api/cart', requireAuth, (req, res) => {
  res.json({ items: loadUserCart(req.user.id) });
});

app.post('/api/cart', requireAuth, (req, res) => {
  const productId = Number(req.body?.productId);
  const color = String(req.body?.color || '').trim();
  const size = String(req.body?.size || '').trim();
  const qty = Math.max(1, Math.min(20, Math.round(Number(req.body?.quantity) || 1)));

  const product = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  if (product.stock < 1) return res.status(400).json({ error: 'This product is out of stock.' });

  const existing = db
    .prepare(
      'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ? AND color = ? AND size = ?'
    )
    .get(req.user.id, productId, color, size);

  if (existing) {
    const newQty = Math.min(product.stock, Math.min(20, existing.quantity + qty));
    db.prepare('UPDATE cart_items SET quantity = ?, unit_price = ? WHERE id = ?').run(
      newQty,
      product.price,
      existing.id
    );
  } else {
    db.prepare(
      `INSERT INTO cart_items (user_id, product_id, color, size, quantity, unit_price)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(req.user.id, productId, color, size, Math.min(qty, product.stock), product.price);
  }

  res.json({ ok: true, items: loadUserCart(req.user.id) });
});

app.put('/api/cart/:itemId', requireAuth, (req, res) => {
  const itemId = Number(req.params.itemId);
  const qty = Math.round(Number(req.body?.quantity));
  const row = db
    .prepare('SELECT * FROM cart_items WHERE id = ? AND user_id = ?')
    .get(itemId, req.user.id);
  if (!row) return res.status(404).json({ error: 'Cart item not found.' });

  if (!Number.isFinite(qty) || qty < 1) {
    db.prepare('DELETE FROM cart_items WHERE id = ?').run(itemId);
  } else {
    const prod = db.prepare('SELECT stock FROM products WHERE id = ?').get(row.product_id);
    const capped = Math.min(qty, prod ? Math.max(1, prod.stock) : 20, 20);
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(capped, itemId);
  }
  res.json({ ok: true, items: loadUserCart(req.user.id) });
});

app.delete('/api/cart/:itemId', requireAuth, (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(
    Number(req.params.itemId),
    req.user.id
  );
  res.json({ ok: true, items: loadUserCart(req.user.id) });
});

app.post('/api/cart/sync', requireAuth, (req, res) => {
  const guestItems = Array.isArray(req.body?.items) ? req.body.items : [];
  for (const item of guestItems) {
    const product = db
      .prepare('SELECT * FROM products WHERE id = ? AND active = 1')
      .get(Number(item.productId));
    if (!product || product.stock < 1) continue;
    const color = String(item.color || '');
    const size = String(item.size || '');
    const qty = Math.max(1, Math.min(product.stock, Number(item.quantity) || 1));

    const existing = db
      .prepare(
        'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ? AND color = ? AND size = ?'
      )
      .get(req.user.id, product.id, color, size);
    if (existing) {
      db.prepare('UPDATE cart_items SET quantity = ?, unit_price = ? WHERE id = ?').run(
        Math.min(product.stock, Math.max(existing.quantity, qty)),
        product.price,
        existing.id
      );
    } else {
      db.prepare(
        `INSERT INTO cart_items (user_id, product_id, color, size, quantity, unit_price)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(req.user.id, product.id, color, size, qty, product.price);
    }
  }
  res.json({ ok: true, items: loadUserCart(req.user.id) });
});

app.post('/api/cart/coupon', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const subtotal = Math.max(0, Number(req.body?.subtotal) || 0);
  const { coupon, discount, error } = computeCouponDiscount(code, subtotal);
  if (error) return res.status(400).json({ error });
  res.json({ ok: true, code: coupon.code, label: coupon.label, discount });
});

// ---------------------------------------------------------------------------
// Orders & Checkout
// ---------------------------------------------------------------------------
app.get('/api/orders', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id);
  const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json({
    orders: rows.map((row) => formatOrder(row, itemStmt.all(row.id))),
  });
});

app.get('/api/orders/:id', requireAuth, (req, res) => {
  const key = req.params.id;
  const row = /^\d+$/.test(key)
    ? db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(Number(key), req.user.id)
    : db
        .prepare('SELECT * FROM orders WHERE order_number = ? AND user_id = ?')
        .get(key, req.user.id);
  if (!row) return res.status(404).json({ error: 'Order not found.' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(row.id);
  res.json({ order: formatOrder(row, items) });
});

app.post('/api/orders', requireAuth, (req, res) => {
  try {
    const requestedItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const shippingAddress = req.body?.shippingAddress || {};
    const paymentMethod = String(req.body?.paymentMethod || 'UPI').trim();
    const deliveryMethod = req.body?.deliveryMethod === 'express' ? 'express' : 'standard';
    const couponCode = String(req.body?.couponCode || '').trim().toUpperCase();

    if (
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.pincode
    ) {
      return res.status(400).json({ error: 'Please complete all required delivery address fields.' });
    }

    // Use server cart if items not passed explicitly
    const sourceItems = requestedItems.length > 0 ? requestedItems : loadUserCart(req.user.id);
    if (sourceItems.length === 0) {
      return res.status(400).json({ error: 'Your shopping cart is empty.' });
    }

    // Verify products, stock, and compute authentic server-side prices
    const verifiedItems = [];
    let subtotal = 0;

    for (const item of sourceItems) {
      const prod = db
        .prepare('SELECT * FROM products WHERE id = ? AND active = 1')
        .get(Number(item.productId));
      if (!prod) {
        return res.status(400).json({ error: `A product in your cart is no longer available.` });
      }
      const qty = Math.max(1, Math.min(20, Math.round(Number(item.quantity) || 1)));
      if (prod.stock < qty) {
        return res
          .status(400)
          .json({ error: `Only ${prod.stock} left in stock for "${prod.title}".` });
      }
      let imgs = [];
      try {
        imgs = JSON.parse(prod.images_json || '[]');
      } catch {
        imgs = [];
      }
      verifiedItems.push({
        productId: prod.id,
        title: prod.title,
        brand: prod.brand,
        image: imgs[0] || '/images/shoe-mint.jpg',
        color: String(item.color || ''),
        size: String(item.size || ''),
        unitPrice: prod.price,
        quantity: qty,
      });
      subtotal += prod.price * qty;
    }

    const { coupon, discount } = computeCouponDiscount(couponCode, subtotal);
    const shipping = deliveryMethod === 'express' ? 149 : subtotal >= 999 ? 0 : 79;
    const tax = Math.round((subtotal - discount) * 0.05); // 5% mock GST display
    const total = Math.max(0, subtotal - discount + shipping);
    const orderNumber = `VMT-${Math.floor(100000 + crypto.randomInt(900000))}`;
    const paymentStatus = paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid';

    db.exec('BEGIN');
    try {
      const insertOrder = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, status, subtotal, discount, shipping, tax, total,
            coupon_code, payment_method, payment_status, delivery_method, shipping_address_json
          ) VALUES (?, ?, 'Order Placed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          orderNumber,
          req.user.id,
          subtotal,
          discount,
          shipping,
          tax,
          total,
          coupon ? coupon.code : '',
          paymentMethod,
          paymentStatus,
          deliveryMethod,
          JSON.stringify(shippingAddress)
        );

      const orderId = insertOrder.lastInsertRowid;
      const insertItem = db.prepare(
        `INSERT INTO order_items (order_id, product_id, title, image, brand, color, size, unit_price, quantity)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const decrementStock = db.prepare(
        'UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?'
      );

      for (const it of verifiedItems) {
        insertItem.run(
          orderId,
          it.productId,
          it.title,
          it.image,
          it.brand,
          it.color,
          it.size,
          it.unitPrice,
          it.quantity
        );
        decrementStock.run(it.quantity, it.productId);
      }

      // Persist address for future checkouts & clear cart
      db.prepare('UPDATE users SET address_json = ?, phone = ? WHERE id = ?').run(
        JSON.stringify(shippingAddress),
        shippingAddress.phone || req.user.phone || '',
        req.user.id
      );
      db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
      db.exec('COMMIT');

      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const itemRows = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
      res.status(201).json({ ok: true, order: formatOrder(orderRow, itemRows) });
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }
  } catch (err) {
    console.error('[create-order]', err);
    res.status(500).json({ error: 'Order placement failed. Please try again.' });
  }
});

app.patch('/api/orders/:id/cancel', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(id, req.user.id);
  if (!row) return res.status(404).json({ error: 'Order not found.' });
  if (row.status === 'Cancelled' || row.status === 'Delivered') {
    return res.status(400).json({ error: `Cannot cancel an order marked "${row.status}".` });
  }

  db.exec('BEGIN');
  try {
    db.prepare("UPDATE orders SET status = 'Cancelled', updated_at = datetime('now') WHERE id = ?").run(id);
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
    const restore = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    for (const it of items) {
      if (it.product_id) restore.run(it.quantity, it.product_id);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
  res.json({ ok: true, order: formatOrder(updated, items) });
});

// ---------------------------------------------------------------------------
// Newsletter
// ---------------------------------------------------------------------------
app.post('/api/newsletter', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(email);
  res.json({ ok: true, message: 'You are subscribed! Use WELCOME25 for 25% off.' });
});

// ---------------------------------------------------------------------------
// Production static frontend serving (SPA fallback)
// ---------------------------------------------------------------------------
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`[VMarkettt Server] Listening on http://localhost:${PORT}`);
});
