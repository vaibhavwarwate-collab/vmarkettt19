import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const DB_PATH = path.join(DATA_DIR, 'vmarkettt.db');
export const UPLOAD_ROOT = UPLOADS_DIR;

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      address_json TEXT DEFAULT '{}',
      avatar_color TEXT DEFAULT '#154237',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      purpose TEXT NOT NULL DEFAULT 'login',
      pending_name TEXT DEFAULT '',
      pending_phone TEXT DEFAULT '',
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at INTEGER NOT NULL,
      consumed_at INTEGER DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email);

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      sub_label TEXT DEFAULT '',
      price INTEGER NOT NULL,
      mrp INTEGER NOT NULL,
      stock INTEGER NOT NULL DEFAULT 10,
      rating REAL NOT NULL DEFAULT 4.5,
      review_count INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      images_json TEXT NOT NULL,
      colors_json TEXT NOT NULL DEFAULT '[]',
      sizes_json TEXT NOT NULL DEFAULT '[]',
      specs_json TEXT NOT NULL DEFAULT '[]',
      is_popular INTEGER NOT NULL DEFAULT 0,
      is_new INTEGER NOT NULL DEFAULT 0,
      seller_id INTEGER DEFAULT NULL,
      seller_name TEXT NOT NULL DEFAULT 'VMarkettt Official',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
    CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      user_id INTEGER DEFAULT NULL,
      user_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      title TEXT DEFAULT '',
      comment TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS wishlist (
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      color TEXT NOT NULL DEFAULT '',
      size TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, product_id, color, size),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Order Placed',
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0,
      shipping INTEGER NOT NULL DEFAULT 0,
      tax INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      coupon_code TEXT DEFAULT '',
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'Paid',
      delivery_method TEXT NOT NULL DEFAULT 'standard',
      shipping_address_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER DEFAULT NULL,
      title TEXT NOT NULL,
      image TEXT NOT NULL,
      brand TEXT NOT NULL,
      color TEXT DEFAULT '',
      size TEXT DEFAULT '',
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export function safeJsonParse(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch {
    return fallback;
  }
}

export function formatProduct(row) {
  if (!row) return null;
  const images = safeJsonParse(row.images_json, []);
  const colors = safeJsonParse(row.colors_json, []);
  const sizes = safeJsonParse(row.sizes_json, []);
  const specs = safeJsonParse(row.specs_json, []);
  const discountPercent =
    row.mrp > row.price ? Math.round(((row.mrp - row.price) / row.mrp) * 100) : 0;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    brand: row.brand,
    category: row.category,
    subLabel: row.sub_label || `${colors.length || 1} COLOR${colors.length === 1 ? '' : 'S'}`,
    price: row.price,
    mrp: row.mrp,
    discountPercent,
    stock: row.stock,
    rating: Number(row.rating?.toFixed ? row.rating.toFixed(1) : row.rating),
    reviewCount: row.review_count,
    description: row.description,
    images,
    image: images[0] || '/images/shoe-mint.jpg',
    colors,
    sizes,
    specs,
    isPopular: Boolean(row.is_popular),
    isNew: Boolean(row.is_new),
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    active: Boolean(row.active),
    createdAt: row.created_at,
  };
}

export function formatUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    address: safeJsonParse(row.address_json, {}),
    avatarColor: row.avatar_color || '#154237',
    createdAt: row.created_at,
  };
}

export function formatOrder(orderRow, itemRows = []) {
  if (!orderRow) return null;
  return {
    id: orderRow.id,
    orderNumber: orderRow.order_number,
    userId: orderRow.user_id,
    status: orderRow.status,
    subtotal: orderRow.subtotal,
    discount: orderRow.discount,
    shipping: orderRow.shipping,
    tax: orderRow.tax,
    total: orderRow.total,
    couponCode: orderRow.coupon_code || '',
    paymentMethod: orderRow.payment_method,
    paymentStatus: orderRow.payment_status,
    deliveryMethod: orderRow.delivery_method,
    shippingAddress: safeJsonParse(orderRow.shipping_address_json, {}),
    createdAt: orderRow.created_at,
    updatedAt: orderRow.updated_at,
    items: itemRows.map((it) => ({
      id: it.id,
      productId: it.product_id,
      title: it.title,
      image: it.image,
      brand: it.brand,
      color: it.color,
      size: it.size,
      unitPrice: it.unit_price,
      quantity: it.quantity,
    })),
  };
}

initSchema();
