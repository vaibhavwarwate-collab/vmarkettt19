import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from '../lib/api.js';
import { supabase } from '../lib/supabase.js';

const StoreContext = createContext(null);

const GUEST_CART_KEY = 'vmarkettt_guest_cart_v1';
const GUEST_WISH_KEY = 'vmarkettt_guest_wishlist_v1';
const THEME_KEY = 'vmarkettt_theme_v1';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [cart, setCart] = useState(() => readJson(GUEST_CART_KEY, []));
  const [wishlistIds, setWishlistIds] = useState(() => readJson(GUEST_WISH_KEY, []));
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');
  const [theme, setTheme] = useState(() => readJson(THEME_KEY, 'green'));
  const [toasts, setToasts] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const authSyncedUserRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, JSON.stringify(theme));
    } catch {
      // ignore
    }
  }, [theme]);

  const toast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshProducts = useCallback(async () => {
    try {
      setProductsLoading(true);
      const data = await api.products({ limit: 100 });
      setProducts(data.products || []);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadAccountState = useCallback(async () => {
    try {
      const [cartRes, wishRes] = await Promise.all([api.cart(), api.wishlist()]);
      setCart(cartRes.items || []);
      setWishlistIds(wishRes.ids || []);
    } catch (err) {
      console.error('Account sync error:', err);
    }
  }, []);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  const completeAuth = useCallback(
    async ({ user: loggedInUser, isNewUser }) => {
      if (!loggedInUser) return;
      const alreadySynced = authSyncedUserRef.current === loggedInUser.id;
      authSyncedUserRef.current = loggedInUser.id;
      setUser(loggedInUser);
      setAuthModalOpen(false);

      // Sync any guest cart items into the user's persistent Supabase cart
      const guestCart = readJson(GUEST_CART_KEY, []);
      if (guestCart.length > 0) {
        try {
          const synced = await api.syncCart(
            guestCart.map((i) => ({
              productId: i.productId,
              color: i.color,
              size: i.size,
              quantity: i.quantity,
            }))
          );
          setCart(synced.items || []);
          localStorage.removeItem(GUEST_CART_KEY);
        } catch {
          await loadAccountState();
        }
      } else {
        await loadAccountState();
      }

      // Sync guest wishlist items if any
      const guestWish = readJson(GUEST_WISH_KEY, []);
      if (guestWish.length > 0) {
        try {
          const current = await api.wishlist();
          const existingSet = new Set(current.ids || []);
          for (const pid of guestWish) {
            if (!existingSet.has(pid)) {
              await api.toggleWishlist(pid);
            }
          }
          const updated = await api.wishlist();
          setWishlistIds(updated.ids || []);
          localStorage.removeItem(GUEST_WISH_KEY);
        } catch {
          // ignore
        }
      }

      if (!alreadySynced) {
        toast(
          isNewUser
            ? `Welcome to VMarkettt, ${loggedInUser.name}! Use WELCOME25 for 25% off.`
            : `Welcome back, ${loggedInUser.name}!`
        );
      }
    },
    [loadAccountState, toast]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.me();
        if (!active) return;
        if (res.user) {
          authSyncedUserRef.current = res.user.id;
          setUser(res.user);
          await loadAccountState();
        }
      } catch {
        // user remains signed out
      } finally {
        if (active) setAuthLoading(false);
      }
    })();

    // Listen for magic-link redirects, token refreshes, and sign-outs from Supabase Auth
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_IN' && session?.user) {
        if (authSyncedUserRef.current === session.user.id) return;
        setTimeout(async () => {
          if (!active) return;
          try {
            const res = await api.me();
            if (res.user && active) {
              await completeAuth({ user: res.user, isNewUser: false });
            }
          } catch {
            // ignore transient lookup failures
          }
        }, 0);
      } else if (event === 'SIGNED_OUT') {
        authSyncedUserRef.current = null;
        setUser(null);
        setCart([]);
        setWishlistIds([]);
        setAppliedCoupon(null);
      }
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [loadAccountState, completeAuth]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    authSyncedUserRef.current = null;
    setUser(null);
    setCart([]);
    setWishlistIds([]);
    setAppliedCoupon(null);
    toast('Signed out successfully.', 'info');
  }, [toast]);

  const addToCart = useCallback(
    async (product, { color, size, quantity = 1, openDrawer = true } = {}) => {
      const selectedColor = color ?? product.colors?.[0]?.name ?? '';
      const selectedSize = size ?? product.sizes?.[0] ?? '';

      if (user) {
        try {
          const res = await api.addCartItem({
            productId: product.id,
            color: selectedColor,
            size: selectedSize,
            quantity,
          });
          setCart(res.items || []);
          if (openDrawer) setCartOpen(true);
          toast(`Added "${product.title}" to cart`);
          return true;
        } catch (err) {
          toast(err.message || 'Could not add item to cart.', 'error');
          return false;
        }
      }

      // Guest local cart
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) =>
            i.productId === product.id &&
            i.color === selectedColor &&
            i.size === selectedSize
        );
        if (idx !== -1) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(product.stock || 20, next[idx].quantity + quantity),
          };
          return next;
        }
        return [
          {
            id: `guest-${product.id}-${selectedColor}-${selectedSize}-${Date.now()}`,
            productId: product.id,
            slug: product.slug,
            title: product.title,
            brand: product.brand,
            category: product.category,
            image: product.image || product.images?.[0],
            color: selectedColor,
            size: selectedSize,
            quantity: Math.min(product.stock || 20, quantity),
            unitPrice: product.price,
            mrp: product.mrp,
            stock: product.stock,
          },
          ...prev,
        ];
      });
      if (openDrawer) setCartOpen(true);
      toast(`Added "${product.title}" to cart`);
      return true;
    },
    [user, toast]
  );

  const updateCartQuantity = useCallback(
    async (itemId, nextQty) => {
      if (user && typeof itemId === 'number') {
        try {
          const res = await api.updateCartItem(itemId, nextQty);
          setCart(res.items || []);
        } catch (err) {
          toast(err.message, 'error');
        }
        return;
      }
      setCart((prev) =>
        nextQty < 1
          ? prev.filter((i) => i.id !== itemId)
          : prev.map((i) => (i.id === itemId ? { ...i, quantity: Math.min(20, nextQty) } : i))
      );
    },
    [user, toast]
  );

  const removeFromCart = useCallback(
    async (itemId) => {
      if (user && typeof itemId === 'number') {
        try {
          const res = await api.removeCartItem(itemId);
          setCart(res.items || []);
          toast('Removed from cart', 'info');
        } catch (err) {
          toast(err.message, 'error');
        }
        return;
      }
      setCart((prev) => prev.filter((i) => i.id !== itemId));
      toast('Removed from cart', 'info');
    },
    [user, toast]
  );

  const clearCartLocal = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
    try {
      localStorage.removeItem(GUEST_CART_KEY);
    } catch {
      // ignore
    }
  }, []);

  const toggleWishlist = useCallback(
    async (product) => {
      const productId = typeof product === 'number' ? product : product.id;
      const title = typeof product === 'object' ? product.title : 'Product';

      if (user) {
        try {
          const res = await api.toggleWishlist(productId);
          setWishlistIds(res.ids || []);
          toast(
            res.wishlisted ? `Liked "${title}"` : `Removed from wishlist`,
            res.wishlisted ? 'success' : 'info'
          );
          return res.wishlisted;
        } catch (err) {
          toast(err.message, 'error');
          return false;
        }
      }

      let added = false;
      setWishlistIds((prev) => {
        if (prev.includes(productId)) {
          return prev.filter((id) => id !== productId);
        }
        added = true;
        return [productId, ...prev];
      });
      toast(added ? `Liked "${title}"` : 'Removed from wishlist', added ? 'success' : 'info');
      return added;
    },
    [user, toast]
  );

  const openAuthModal = useCallback((mode = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const cartMrpTotal = useMemo(
    () => cart.reduce((sum, item) => sum + (item.mrp || item.unitPrice) * item.quantity, 0),
    [cart]
  );

  const value = {
    user,
    setUser,
    authLoading,
    completeAuth,
    logout,
    products,
    productsLoading,
    refreshProducts,
    cart,
    cartCount,
    cartSubtotal,
    cartMrpTotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCartLocal,
    appliedCoupon,
    setAppliedCoupon,
    wishlistIds,
    toggleWishlist,
    cartOpen,
    setCartOpen,
    searchOpen,
    setSearchOpen,
    authModalOpen,
    setAuthModalOpen,
    authModalMode,
    openAuthModal,
    theme,
    setTheme,
    toasts,
    toast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
