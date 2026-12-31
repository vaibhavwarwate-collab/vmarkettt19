import { db } from './db.js';
import { SEED_PRODUCTS, SEED_REVIEWS } from './seedData.js';

export function seedDatabase({ force = false } = {}) {
  const countRow = db.prepare('SELECT COUNT(*) as count FROM products').get();
  if (countRow.count > 0 && !force) {
    return { seeded: false, count: countRow.count };
  }

  const upsertProduct = db.prepare(`
    INSERT INTO products (
      slug, title, brand, category, sub_label, price, mrp, stock,
      rating, review_count, description, images_json, colors_json,
      sizes_json, specs_json, is_popular, is_new, seller_name, active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT(slug) DO UPDATE SET
      title = excluded.title,
      brand = excluded.brand,
      category = excluded.category,
      sub_label = excluded.sub_label,
      price = excluded.price,
      mrp = excluded.mrp,
      description = excluded.description,
      images_json = excluded.images_json,
      colors_json = excluded.colors_json,
      sizes_json = excluded.sizes_json,
      specs_json = excluded.specs_json,
      is_popular = excluded.is_popular,
      is_new = excluded.is_new,
      seller_name = excluded.seller_name
  `);

  for (const p of SEED_PRODUCTS) {
    upsertProduct.run(
      p.slug,
      p.title,
      p.brand,
      p.category,
      p.subLabel,
      p.price,
      p.mrp,
      p.stock,
      p.rating,
      p.reviewCount,
      p.description,
      JSON.stringify(p.images),
      JSON.stringify(p.colors),
      JSON.stringify(p.sizes),
      JSON.stringify(p.specs),
      p.isPopular ? 1 : 0,
      p.isNew ? 1 : 0,
      p.sellerName || 'VMarkettt Official'
    );
  }

  const existingReviews = db.prepare('SELECT COUNT(*) as count FROM reviews').get();
  if (existingReviews.count === 0) {
    const insertReview = db.prepare(`
      INSERT INTO reviews (product_id, user_name, rating, title, comment, verified)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    const findProduct = db.prepare('SELECT id FROM products WHERE slug = ?');
    for (const r of SEED_REVIEWS) {
      const row = findProduct.get(r.slug);
      if (row) {
        insertReview.run(row.id, r.userName, r.rating, r.title, r.comment);
      }
    }
  }

  const finalCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  return { seeded: true, count: finalCount };
}

// Allow direct execution: npm run seed
if (process.argv[1]?.endsWith('seed.js')) {
  const result = seedDatabase({ force: true });
  console.log(`[VMarkettt Seed] Seeded ${result.count} products into SQLite.`);
}
