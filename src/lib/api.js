import { supabase } from './supabase.js';

function makeError(message, code, status = 400) {
  const err = new Error(message || 'Request failed');
  err.code = code;
  err.status = status;
  return err;
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function normalizeIndianPhone(raw) {
  const trimmed = String(raw || '').trim().replace(/[\s\-()]/g, '');
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) {
    return /^\+[1-9]\d{7,14}$/.test(trimmed) ? trimmed : '';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return '';
}

function getAuthRedirectUrl() {
  return `${window.location.origin}/account`;
}

function formatProduct(row) {
  if (!row) return null;
  const images = Array.isArray(row.images) ? row.images : [];
  const colors = Array.isArray(row.colors) ? row.colors : [];
  const sizes = Array.isArray(row.sizes) ? row.sizes : [];
  const specs = Array.isArray(row.specs) ? row.specs : [];
  const price = Number(row.price) || 0;
  const mrp = Number(row.mrp) || price;
  const discountPercent = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  return {
    id: Number(row.id),
    slug: row.slug,
    title: row.title,
    brand: row.brand,
    category: row.category,
    subLabel: row.sub_label || `${colors.length || 1} COLOR${colors.length === 1 ? '' : 'S'}`,
    price,
    mrp,
    discountPercent,
    stock: Number(row.stock) || 0,
    rating: Number(Number(row.rating ?? 4.5).toFixed(1)),
    reviewCount: Number(row.review_count) || 0,
    description: row.description,
    images,
    image: images[0] || '/images/shoe-mint.jpg',
    colors,
    sizes,
    specs,
    isPopular: Boolean(row.is_popular),
    isNew: Boolean(row.is_new),
    sellerId: row.seller_id,
    sellerName: row.seller_name || 'VMarkettt Official',
    active: Boolean(row.active),
    createdAt: row.created_at,
  };
}

function formatProfile(profile, authUser) {
  if (!profile && !authUser) return null;
  const email = profile?.email || authUser?.email || '';
  const phone = profile?.phone || authUser?.phone || authUser?.user_metadata?.phone || '';
  return {
    id: profile?.id || authUser?.id,
    name:
      profile?.name ||
      authUser?.user_metadata?.name ||
      (email ? email.split('@')[0] : phone || 'VMarkettt Member'),
    email,
    phone,
    role: profile?.role || 'customer',
    address: profile?.address && typeof profile.address === 'object' ? profile.address : {},
    avatarColor: profile?.avatar_color || '#154237',
    createdAt: profile?.created_at || authUser?.created_at,
  };
}

function formatOrder(row) {
  if (!row) return null;
  const rawItems = Array.isArray(row.order_items) ? row.order_items : Array.isArray(row.items) ? row.items : [];
  return {
    id: Number(row.id),
    orderNumber: row.order_number,
    userId: row.user_id,
    status: row.status,
    subtotal: Number(row.subtotal) || 0,
    discount: Number(row.discount) || 0,
    shipping: Number(row.shipping) || 0,
    tax: Number(row.tax) || 0,
    total: Number(row.total) || 0,
    couponCode: row.coupon_code || '',
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    deliveryMethod: row.delivery_method,
    shippingAddress: row.shipping_address || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: rawItems.map((it) => ({
      id: Number(it.id),
      productId: it.product_id ? Number(it.product_id) : null,
      title: it.title,
      image: it.image,
      brand: it.brand,
      color: it.color || '',
      size: it.size || '',
      unitPrice: Number(it.unit_price ?? it.unitPrice) || 0,
      quantity: Number(it.quantity) || 1,
    })),
  };
}

async function getAuthenticatedUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
}

async function fetchOrCreateProfile(authUser) {
  if (!authUser) return null;
  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (existing) return formatProfile(existing, authUser);

  // Safety fallback if trigger hadn't finished yet (supports both Email and Phone-only users)
  const fallbackName =
    authUser.user_metadata?.name?.trim() ||
    (authUser.email ? authUser.email.split('@')[0] : '') ||
    authUser.phone ||
    'VMarkettt Member';
  const { data: created } = await supabase
    .from('profiles')
    .upsert(
      {
        id: authUser.id,
        name: fallbackName,
        email: authUser.email ? authUser.email.toLowerCase() : null,
        phone: authUser.phone || authUser.user_metadata?.phone || '',
      },
      { onConflict: 'id' }
    )
    .select()
    .maybeSingle();

  return formatProfile(created, authUser);
}

async function loadUserCart(userId) {
  const { data, error } = await supabase
    .from('cart_items')
    .select(
      `id, product_id, color, size, quantity, unit_price, created_at,
       products (id, slug, title, brand, category, price, mrp, stock, images, active)`
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw makeError(error.message, error.code);

  return (data || [])
    .filter((r) => r.products)
    .map((r) => {
      const p = r.products;
      const imgs = Array.isArray(p.images) ? p.images : [];
      return {
        id: Number(r.id),
        productId: Number(r.product_id),
        slug: p.slug,
        title: p.title,
        brand: p.brand,
        category: p.category,
        image: imgs[0] || '/images/shoe-mint.jpg',
        color: r.color || '',
        size: r.size || '',
        quantity: Number(r.quantity) || 1,
        unitPrice: Number(p.price) || Number(r.unit_price) || 0,
        mrp: Number(p.mrp) || Number(p.price) || 0,
        stock: Number(p.stock) || 0,
        active: Boolean(p.active),
      };
    });
}

async function uploadDataUrlToStorage(dataUrl, userId) {
  const match = dataUrl.match(/^data:(image\/(?:png|jpe?g|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mime = match[1];
  const ext = mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1];

  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: mime });
  if (blob.size > 5 * 1024 * 1024) {
    throw makeError('Image size must be under 5 MB.');
  }

  const rand = Math.random().toString(36).slice(2, 10);
  const filePath = `${userId}/${Date.now()}-${rand}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from('product-images')
    .upload(filePath, blob, { contentType: mime, upsert: false });

  if (uploadError) throw makeError(`Image upload failed: ${uploadError.message}`);

  const { data } = supabase.storage.from('product-images').getPublicUrl(filePath);
  return data.publicUrl;
}

export const api = {
  // -------------------------------------------------------------------------
  // Health & Catalog Meta
  // -------------------------------------------------------------------------
  async health() {
    const { count, error } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('active', true);
    return {
      ok: !error,
      backend: 'supabase',
      counts: { products: count || 0 },
    };
  },

  async categories() {
    const [{ data: cats, error }, { data: prodRows }] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase.from('products').select('category').eq('active', true),
    ]);
    if (error) throw makeError(error.message, error.code);
    const counts = new Map();
    for (const r of prodRows || []) {
      counts.set(r.category, (counts.get(r.category) || 0) + 1);
    }
    const total = (prodRows || []).length;
    return [
      { id: 'all', name: 'All Products', description: 'Explore every category across VMarkettt', count: total },
      ...(cats || []).map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        count: counts.get(c.id) || 0,
      })),
    ];
  },

  async brands() {
    const { data, error } = await supabase.from('products').select('brand').eq('active', true);
    if (error) throw makeError(error.message, error.code);
    const counts = new Map();
    for (const r of data || []) counts.set(r.brand, (counts.get(r.brand) || 0) + 1);
    return Array.from(counts.entries())
      .map(([brand, count]) => ({ brand, count }))
      .sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand));
  },

  // -------------------------------------------------------------------------
  // Auth (Supabase Auth: Phone SMS OTP, Gmail/Email OTP, and Password)
  // -------------------------------------------------------------------------
  async me() {
    const authUser = await getAuthenticatedUser();
    if (!authUser) return { user: null };
    const profile = await fetchOrCreateProfile(authUser);
    return { user: profile };
  },

  async sendPhoneOtp({ phone, purpose = 'login', name = '' }) {
    const e164 = normalizeIndianPhone(phone);
    if (!e164) {
      throw makeError('Enter a valid 10-digit mobile number (e.g. 9876543210 or +919876543210).');
    }
    if (purpose === 'register' && name.trim().length < 2) {
      throw makeError('Please enter your full name to register.');
    }

    const { error } = await supabase.auth.signInWithOtp({
      phone: e164,
      options: {
        shouldCreateUser: purpose === 'register',
        data: purpose === 'register' ? { name: name.trim(), phone: e164 } : undefined,
      },
    });

    if (error) {
      const msg = error.message || '';
      if (/signups not allowed|user not found/i.test(msg)) {
        throw makeError(
          'No account found with this phone number yet. Switch to Create Account.',
          'USER_NOT_FOUND',
          404
        );
      }
      if (/unsupported phone provider|phone.*disabled|sms/i.test(msg)) {
        throw makeError(
          'SMS OTP provider is not enabled yet in Supabase. Enable Phone Auth (Twilio/MessageBird/Vonage) in Supabase Dashboard → Authentication → Providers → Phone, or use Password / Gmail login right now.',
          'SMS_NOT_CONFIGURED',
          400
        );
      }
      throw makeError(msg, error.code);
    }

    return {
      ok: true,
      phone: e164,
      purpose,
      mode: 'sms',
      message: `A 6-digit SMS OTP has been sent directly to ${e164}. No link needed!`,
    };
  },

  async verifyPhoneOtp({ phone, otp }) {
    const e164 = normalizeIndianPhone(phone);
    const token = String(otp || '').replace(/\D/g, '').trim();
    if (!e164 || token.length !== 6) {
      throw makeError('Enter your valid mobile number and the 6-digit SMS OTP.');
    }

    const { data, error } = await supabase.auth.verifyOtp({
      phone: e164,
      token,
      type: 'sms',
    });

    if (error || !data?.user) {
      throw makeError(error?.message || 'Invalid or expired SMS OTP. Please request a new code.');
    }

    const profile = await fetchOrCreateProfile(data.user);
    return {
      ok: true,
      isNewUser: false,
      user: profile,
      session: data.session,
    };
  },

  async sendOtp({ email, purpose = 'login', name = '', phone = '' }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      throw makeError('Please enter a valid Gmail or email address.');
    }
    if (purpose === 'register' && name.trim().length < 2) {
      throw makeError('Please enter your full name to register.');
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: purpose === 'register',
        emailRedirectTo: getAuthRedirectUrl(),
        data: purpose === 'register' ? { name: name.trim(), phone: phone.trim() } : undefined,
      },
    });

    if (error) {
      const msg = error.message || '';
      if (/signups not allowed|user not found/i.test(msg)) {
        throw makeError(
          'No account found with this email yet. Switch to Create Account to sign up.',
          'USER_NOT_FOUND',
          404
        );
      }
      throw makeError(msg, error.code);
    }

    return {
      ok: true,
      email: cleanEmail,
      purpose,
      mode: 'email',
      isLocalhost: ['localhost', '127.0.0.1'].includes(window.location.hostname),
      message: `Verification email sent to ${cleanEmail}. Check your inbox (and spam folder) for the 6-digit code or sign-in link.`,
    };
  },

  async verifyOtp({ email, otp }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const token = String(otp || '').replace(/\D/g, '').trim();
    if (!isValidEmail(cleanEmail) || token.length < 6) {
      throw makeError('Enter a valid email and verification code.');
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token,
      type: 'email',
    });

    if (error || !data?.user) {
      throw makeError(error?.message || 'Invalid or expired code. Please request a new one.');
    }

    const profile = await fetchOrCreateProfile(data.user);
    return {
      ok: true,
      isNewUser: false,
      user: profile,
      session: data.session,
    };
  },

  async signInWithPassword({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!isValidEmail(cleanEmail) || !password) {
      throw makeError('Enter your email and password.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error || !data?.user) {
      throw makeError(error?.message || 'Invalid email or password.');
    }
    const profile = await fetchOrCreateProfile(data.user);
    return { ok: true, isNewUser: false, user: profile, session: data.session };
  },

  async signUpWithPassword({ name, email, phone = '', password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (name.trim().length < 2) throw makeError('Please enter your full name.');
    if (!isValidEmail(cleanEmail)) throw makeError('Please enter a valid email address.');
    if (!password || password.length < 6) throw makeError('Password must be at least 6 characters.');

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/account`,
        data: { name: name.trim(), phone: phone.trim() },
      },
    });
    if (error) throw makeError(error.message, error.code);

    if (!data.session) {
      return {
        ok: true,
        needsConfirmation: true,
        message: `Account created! Please check ${cleanEmail} to confirm your email before signing in.`,
      };
    }

    const profile = await fetchOrCreateProfile(data.user);
    return { ok: true, isNewUser: true, user: profile, session: data.session };
  },

  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw makeError(error.message, error.code);
    return { ok: true };
  },

  async updateProfile({ name, phone, address }) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);

    const patch = {};
    if (name !== undefined) {
      if (String(name).trim().length < 2) throw makeError('Name must be at least 2 characters.');
      patch.name = String(name).trim().slice(0, 80);
    }
    if (phone !== undefined) patch.phone = String(phone).trim().slice(0, 20);
    if (address !== undefined && typeof address === 'object') patch.address = address;

    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', authUser.id)
      .select()
      .single();

    if (error) throw makeError(error.message, error.code);
    return { ok: true, user: formatProfile(data, authUser) };
  },

  // -------------------------------------------------------------------------
  // Products & Reviews & Seller Listings
  // -------------------------------------------------------------------------
  async products(params = {}) {
    let query = supabase.from('products').select('*').eq('active', true);

    if (params.category && params.category !== 'all') {
      query = query.eq('category', params.category);
    }
    if (params.brand) {
      const brands = String(params.brand)
        .split(',')
        .map((b) => b.trim())
        .filter(Boolean);
      if (brands.length > 0) query = query.in('brand', brands);
    }
    if (params.q && String(params.q).trim()) {
      const safe = String(params.q).trim().replace(/[,%()]/g, ' ');
      query = query.or(
        `title.ilike.%${safe}%,brand.ilike.%${safe}%,category.ilike.%${safe}%,description.ilike.%${safe}%`
      );
    }
    if (params.minPrice !== undefined && params.minPrice !== '') {
      query = query.gte('price', Number(params.minPrice));
    }
    if (params.maxPrice !== undefined && params.maxPrice !== '') {
      query = query.lte('price', Number(params.maxPrice));
    }
    if (params.minRating !== undefined && params.minRating !== '') {
      query = query.gte('rating', Number(params.minRating));
    }
    if (params.inStock === 'true' || params.inStock === true) {
      query = query.gt('stock', 0);
    }
    if (params.popular === 'true' || params.popular === true) {
      query = query.eq('is_popular', true);
    }
    if (params.isNew === 'true' || params.isNew === true) {
      query = query.eq('is_new', true);
    }

    switch (params.sort) {
      case 'price_asc':
        query = query.order('price', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false });
        break;
      case 'rating':
        query = query
          .order('rating', { ascending: false })
          .order('review_count', { ascending: false });
        break;
      case 'newest':
        query = query.order('id', { ascending: false });
        break;
      default:
        query = query
          .order('is_popular', { ascending: false })
          .order('is_new', { ascending: false })
          .order('id', { ascending: true });
    }

    const safeLimit = Math.min(Math.max(Number(params.limit) || 60, 1), 100);
    query = query.limit(safeLimit);

    const { data, error } = await query;
    if (error) throw makeError(error.message, error.code);
    const formatted = (data || []).map(formatProduct);
    return { products: formatted, total: formatted.length };
  },

  async myProducts() {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('seller_id', authUser.id)
      .order('id', { ascending: false });

    if (error) throw makeError(error.message, error.code);
    return { products: (data || []).map(formatProduct) };
  },

  async product(idOrSlug) {
    const key = String(idOrSlug);
    const isNumeric = /^\d+$/.test(key);
    const { data: row, error } = await supabase
      .from('products')
      .select('*')
      .eq(isNumeric ? 'id' : 'slug', isNumeric ? Number(key) : key)
      .maybeSingle();

    if (error) throw makeError(error.message, error.code);
    if (!row) throw makeError('Product not found.', 'NOT_FOUND', 404);

    const [{ data: reviewRows }, { data: relatedRows }] = await Promise.all([
      supabase
        .from('reviews')
        .select('id, user_name, rating, title, comment, verified, created_at')
        .eq('product_id', row.id)
        .order('id', { ascending: false }),
      supabase
        .from('products')
        .select('*')
        .eq('category', row.category)
        .neq('id', row.id)
        .eq('active', true)
        .order('is_popular', { ascending: false })
        .order('rating', { ascending: false })
        .limit(4),
    ]);

    return {
      product: formatProduct(row),
      reviews: (reviewRows || []).map((r) => ({
        id: Number(r.id),
        userName: r.user_name,
        rating: Number(r.rating),
        title: r.title || '',
        comment: r.comment,
        verified: Boolean(r.verified),
        createdAt: r.created_at,
      })),
      related: (relatedRows || []).map(formatProduct),
    };
  },

  async createProduct(payload) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);
    const profile = await fetchOrCreateProfile(authUser);

    const title = String(payload?.title || '').trim().slice(0, 120);
    const brand = String(payload?.brand || '').trim().slice(0, 60);
    const category = String(payload?.category || 'accessories').trim().toLowerCase();
    const price = Math.round(Number(payload?.price));
    const mrp = Math.max(price, Math.round(Number(payload?.mrp || price)));
    const stock = Math.max(0, Math.round(Number(payload?.stock ?? 10)));
    const description = String(payload?.description || '').trim().slice(0, 2000);
    const colors =
      Array.isArray(payload?.colors) && payload.colors.length
        ? payload.colors
        : [{ name: 'Default', hex: '#154237' }];
    const sizes =
      Array.isArray(payload?.sizes) && payload.sizes.length ? payload.sizes : ['Standard'];
    const specs = Array.isArray(payload?.specs) ? payload.specs : [];

    if (title.length < 3 || brand.length < 2) {
      throw makeError('Product title and brand are required.');
    }
    if (!Number.isFinite(price) || price < 1) {
      throw makeError('Please provide a valid selling price.');
    }
    if (description.length < 10) {
      throw makeError('Please add a short product description (10+ characters).');
    }

    const rawImages = Array.isArray(payload?.images) ? payload.images : [];
    const savedImages = [];
    for (const img of rawImages.slice(0, 5)) {
      if (typeof img === 'string' && img.startsWith('data:image/')) {
        const publicUrl = await uploadDataUrlToStorage(img, authUser.id);
        if (publicUrl) savedImages.push(publicUrl);
      } else if (
        typeof img === 'string' &&
        (img.startsWith('/images/') || img.startsWith('https://'))
      ) {
        savedImages.push(img);
      }
    }
    if (savedImages.length === 0) savedImages.push('/images/shoe-mint.jpg');

    const slug = `${slugify(title) || 'product'}-${Math.random().toString(36).slice(2, 6)}`;
    const subLabel = `${colors.length} COLOR${colors.length === 1 ? '' : 'S'}`;

    const { data, error } = await supabase
      .from('products')
      .insert({
        slug,
        title,
        brand,
        category,
        sub_label: subLabel,
        price,
        mrp,
        stock,
        rating: 4.8,
        review_count: 0,
        description,
        images: savedImages,
        colors,
        sizes,
        specs,
        is_popular: false,
        is_new: true,
        seller_id: authUser.id,
        seller_name: profile?.name || (authUser.email ? authUser.email.split('@')[0] : authUser.phone) || 'VMarkettt Seller',
        active: true,
      })
      .select()
      .single();

    if (error) throw makeError(error.message, error.code);
    return { ok: true, product: formatProduct(data) };
  },

  async updateProduct(id, payload) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);

    const patch = {};
    if (payload.title !== undefined) patch.title = String(payload.title).trim().slice(0, 120);
    if (payload.price !== undefined) patch.price = Math.max(1, Math.round(Number(payload.price)));
    if (payload.mrp !== undefined) patch.mrp = Math.max(1, Math.round(Number(payload.mrp)));
    if (payload.stock !== undefined) patch.stock = Math.max(0, Math.round(Number(payload.stock)));
    if (payload.active !== undefined) patch.active = Boolean(payload.active);

    const { data, error } = await supabase
      .from('products')
      .update(patch)
      .eq('id', Number(id))
      .eq('seller_id', authUser.id)
      .select()
      .single();

    if (error) throw makeError(error.message, error.code);
    return { ok: true, product: formatProduct(data) };
  },

  async deleteProduct(id) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', Number(id))
      .eq('seller_id', authUser.id);

    if (error) throw makeError(error.message, error.code);
    return { ok: true };
  },

  async addReview(productId, { rating, title = '', comment = '' }) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in to post a review.', 'UNAUTHENTICATED', 401);
    const profile = await fetchOrCreateProfile(authUser);

    const cleanComment = String(comment || '').trim().slice(0, 1000);
    if (cleanComment.length < 5) {
      throw makeError('Please write at least a short review (5+ characters).');
    }

    const { error } = await supabase.from('reviews').insert({
      product_id: Number(productId),
      user_id: authUser.id,
      user_name: profile?.name || (authUser.email ? authUser.email.split('@')[0] : authUser.phone) || 'VMarkettt Customer',
      rating: Math.min(5, Math.max(1, Math.round(Number(rating) || 5))),
      title: String(title || '').trim().slice(0, 100),
      comment: cleanComment,
      verified: true,
    });

    if (error) throw makeError(error.message, error.code);

    const [{ data: reviewRows }, { data: prodRow }] = await Promise.all([
      supabase
        .from('reviews')
        .select('id, user_name, rating, title, comment, verified, created_at')
        .eq('product_id', Number(productId))
        .order('id', { ascending: false }),
      supabase.from('products').select('rating, review_count').eq('id', Number(productId)).single(),
    ]);

    return {
      ok: true,
      reviews: (reviewRows || []).map((r) => ({
        id: Number(r.id),
        userName: r.user_name,
        rating: Number(r.rating),
        title: r.title || '',
        comment: r.comment,
        verified: Boolean(r.verified),
        createdAt: r.created_at,
      })),
      rating: Number(Number(prodRow?.rating ?? 5).toFixed(1)),
      reviewCount: Number(prodRow?.review_count ?? (reviewRows?.length || 1)),
    };
  },

  // -------------------------------------------------------------------------
  // Wishlist
  // -------------------------------------------------------------------------
  async wishlist() {
    const authUser = await getAuthenticatedUser();
    if (!authUser) return { ids: [], products: [] };

    const { data, error } = await supabase
      .from('wishlist')
      .select('product_id, products (*)')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false });

    if (error) throw makeError(error.message, error.code);
    const activeRows = (data || []).filter((r) => r.products && r.products.active);
    return {
      ids: activeRows.map((r) => Number(r.product_id)),
      products: activeRows.map((r) => formatProduct(r.products)),
    };
  },

  async toggleWishlist(productId) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);
    const pid = Number(productId);

    const { data: existing } = await supabase
      .from('wishlist')
      .select('product_id')
      .eq('user_id', authUser.id)
      .eq('product_id', pid)
      .maybeSingle();

    let wishlisted;
    if (existing) {
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', authUser.id)
        .eq('product_id', pid);
      if (error) throw makeError(error.message, error.code);
      wishlisted = false;
    } else {
      const { error } = await supabase
        .from('wishlist')
        .insert({ user_id: authUser.id, product_id: pid });
      if (error) throw makeError(error.message, error.code);
      wishlisted = true;
    }

    const { data: allRows } = await supabase
      .from('wishlist')
      .select('product_id')
      .eq('user_id', authUser.id);

    return { ok: true, wishlisted, ids: (allRows || []).map((r) => Number(r.product_id)) };
  },

  // -------------------------------------------------------------------------
  // Cart
  // -------------------------------------------------------------------------
  async cart() {
    const authUser = await getAuthenticatedUser();
    if (!authUser) return { items: [] };
    return { items: await loadUserCart(authUser.id) };
  },

  async addCartItem({ productId, color = '', size = '', quantity = 1 }) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);

    const pid = Number(productId);
    const cleanColor = String(color || '').trim();
    const cleanSize = String(size || '').trim();
    const qty = Math.max(1, Math.min(20, Math.round(Number(quantity) || 1)));

    const { data: prod, error: prodErr } = await supabase
      .from('products')
      .select('id, price, stock, active')
      .eq('id', pid)
      .eq('active', true)
      .maybeSingle();

    if (prodErr || !prod) throw makeError('Product not found.');
    if (prod.stock < 1) throw makeError('This product is out of stock.');

    const { data: existing } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', authUser.id)
      .eq('product_id', pid)
      .eq('color', cleanColor)
      .eq('size', cleanSize)
      .maybeSingle();

    if (existing) {
      const nextQty = Math.min(prod.stock, Math.min(20, Number(existing.quantity) + qty));
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: nextQty, unit_price: prod.price })
        .eq('id', existing.id);
      if (error) throw makeError(error.message, error.code);
    } else {
      const { error } = await supabase.from('cart_items').insert({
        user_id: authUser.id,
        product_id: pid,
        color: cleanColor,
        size: cleanSize,
        quantity: Math.min(qty, prod.stock),
        unit_price: prod.price,
      });
      if (error) throw makeError(error.message, error.code);
    }

    return { ok: true, items: await loadUserCart(authUser.id) };
  },

  async updateCartItem(itemId, quantity) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);
    const qty = Math.round(Number(quantity));

    if (!Number.isFinite(qty) || qty < 1) {
      await supabase.from('cart_items').delete().eq('id', Number(itemId)).eq('user_id', authUser.id);
    } else {
      const { data: item } = await supabase
        .from('cart_items')
        .select('id, product_id, products (stock)')
        .eq('id', Number(itemId))
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (!item) throw makeError('Cart item not found.');
      const capped = Math.min(qty, item.products ? Math.max(1, item.products.stock) : 20, 20);
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: capped })
        .eq('id', item.id);
      if (error) throw makeError(error.message, error.code);
    }

    return { ok: true, items: await loadUserCart(authUser.id) };
  },

  async removeCartItem(itemId) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', Number(itemId))
      .eq('user_id', authUser.id);
    if (error) throw makeError(error.message, error.code);
    return { ok: true, items: await loadUserCart(authUser.id) };
  },

  async syncCart(guestItems = []) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) return { items: [] };

    for (const item of guestItems) {
      try {
        await api.addCartItem({
          productId: item.productId,
          color: item.color,
          size: item.size,
          quantity: item.quantity,
        });
      } catch {
        // skip unavailable items cleanly during guest merge
      }
    }
    return { ok: true, items: await loadUserCart(authUser.id) };
  },

  async applyCoupon(code, subtotal) {
    const { data, error } = await supabase.rpc('validate_coupon', {
      p_code: String(code || '').trim().toUpperCase(),
      p_subtotal: Math.max(0, Math.round(Number(subtotal) || 0)),
    });
    if (error) throw makeError(error.message, error.code);
    return data;
  },

  // -------------------------------------------------------------------------
  // Orders (Atomic Postgres RPCs)
  // -------------------------------------------------------------------------
  async orders() {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);

    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items (*)')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false });

    if (error) throw makeError(error.message, error.code);
    return { orders: (data || []).map(formatOrder) };
  },

  async order(idOrNumber) {
    const authUser = await getAuthenticatedUser();
    if (!authUser) throw makeError('Please sign in first.', 'UNAUTHENTICATED', 401);
    const key = String(idOrNumber);
    const isNumeric = /^\d+$/.test(key);
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items (*)')
      .eq('user_id', authUser.id)
      .eq(isNumeric ? 'id' : 'order_number', isNumeric ? Number(key) : key)
      .maybeSingle();

    if (error) throw makeError(error.message, error.code);
    if (!data) throw makeError('Order not found.', 'NOT_FOUND', 404);
    return { order: formatOrder(data) };
  },

  async createOrder({ items = [], shippingAddress, paymentMethod = 'UPI', deliveryMethod = 'standard', couponCode = '' }) {
    const formattedItems = (items || []).map((i) => ({
      product_id: Number(i.productId),
      color: String(i.color || ''),
      size: String(i.size || ''),
      quantity: Math.max(1, Math.min(20, Math.round(Number(i.quantity) || 1))),
    }));

    const { data, error } = await supabase.rpc('place_order', {
      p_shipping_address: shippingAddress,
      p_payment_method: paymentMethod,
      p_delivery_method: deliveryMethod,
      p_coupon_code: couponCode || '',
      p_items: formattedItems,
    });
    if (error) throw makeError(error.message, error.code);
    return { ok: true, order: data };
  },

  async cancelOrder(orderId) {
    const { data, error } = await supabase.rpc('cancel_order', {
      p_order_id: Number(orderId),
    });
    if (error) throw makeError(error.message, error.code);
    return { ok: true, order: data };
  },

  // -------------------------------------------------------------------------
  // Newsletter & Contact Form Submissions
  // -------------------------------------------------------------------------
  async subscribeNewsletter(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      throw makeError('Please enter a valid email address.');
    }
    const { error } = await supabase.from('newsletter_subscribers').insert({ email: cleanEmail });
    if (error) {
      if (error.code === '23505') {
        return { ok: true, message: 'You are already subscribed! Use WELCOME25 for 25% off.' };
      }
      throw makeError(error.message, error.code);
    }
    return { ok: true, message: 'You are subscribed! Use WELCOME25 for 25% off.' };
  },

  async submitContactInquiry({ name, email, subject = '', message }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanMsg = String(message || '').trim();
    if (cleanName.length < 2) throw makeError('Please enter your name.');
    if (!isValidEmail(cleanEmail)) throw makeError('Please enter a valid email address.');
    if (cleanMsg.length < 5) throw makeError('Please write a short message.');

    const authUser = await getAuthenticatedUser();
    const { error } = await supabase.from('contact_inquiries').insert({
      user_id: authUser?.id || null,
      name: cleanName,
      email: cleanEmail,
      subject: String(subject || '').trim().slice(0, 120),
      message: cleanMsg.slice(0, 2000),
    });

    if (error) throw makeError(error.message, error.code);
    return { ok: true, message: 'Thanks! Your message has been saved and our team will reply soon.' };
  },
};
