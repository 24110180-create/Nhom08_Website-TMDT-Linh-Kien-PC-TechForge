"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface CartItem {
  productId: string;
  sku: string;
  slug: string;
  name: string;
  brand: string;
  categoryCode: string;
  imageUrl: string | null;
  salePrice: number;
  stockQty: number;
  quantity: number;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: "CUSTOMER" | "STAFF" | "ADMIN";
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  addItems: (newItems: Array<{ item: Omit<CartItem, "quantity">; quantity?: number }>) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const CART_STORAGE_KEY = "techforge_cart_v1";
const SEGMENT_STORAGE_KEY = "techforge_segment";

const CartContext = createContext<CartContextValue | null>(null);
const AuthContext = createContext<AuthContextValue | null>(null);

export function savePreferredSegment(segment: "GAMING" | "WORKSTATION" | "OFFICE") {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SEGMENT_STORAGE_KEY, segment);
    document.cookie = `${SEGMENT_STORAGE_KEY}=${segment}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
  } catch {
    // ignore storage quota errors
  }
}

export function readPreferredSegment(): "GAMING" | "WORKSTATION" | "OFFICE" | null {
  if (typeof window === "undefined") return null;
  try {
    const ls = localStorage.getItem(SEGMENT_STORAGE_KEY);
    if (ls === "GAMING" || ls === "WORKSTATION" || ls === "OFFICE") return ls;
    const match = document.cookie.match(/(?:^|;\s*)techforge_segment=(GAMING|WORKSTATION|OFFICE)/);
    if (match) return match[1] as "GAMING" | "WORKSTATION" | "OFFICE";
  } catch {
    // ignore
  }
  return null;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CartItem[];
          if (Array.isArray(parsed)) setItems(parsed);
        }
      } catch {
        // ignore invalid JSON
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const json = (await res.json()) as {
        success: boolean;
        data?: { user: AuthUser | null };
      };
      if (json.success) {
        setUser(json.data?.user ?? null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then(
        (json: {
          success: boolean;
          data?: { user: AuthUser | null };
        }) => {
          if (!active) return;
          if (json.success) {
            setUser(json.data?.user ?? null);
          }
        },
      )
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  const addItem = useCallback(
    (incoming: Omit<CartItem, "quantity">, qty = 1) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.productId === incoming.productId);
        if (existing) {
          return prev.map((i) =>
            i.productId === incoming.productId
              ? { ...i, quantity: Math.min(i.stockQty || 99, i.quantity + qty) }
              : i,
          );
        }
        return [...prev, { ...incoming, quantity: Math.max(1, qty) }];
      });
    },
    [],
  );

  const addItems = useCallback(
    (entries: Array<{ item: Omit<CartItem, "quantity">; quantity?: number }>) => {
      setItems((prev) => {
        const map = new Map(prev.map((i) => [i.productId, { ...i }]));
        for (const entry of entries) {
          const qty = Math.max(1, entry.quantity ?? 1);
          const existing = map.get(entry.item.productId);
          if (existing) {
            existing.quantity = Math.min(
              existing.stockQty || 99,
              existing.quantity + qty,
            );
          } else {
            map.set(entry.item.productId, { ...entry.item, quantity: qty });
          }
        }
        return Array.from(map.values());
      });
    },
    [],
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.productId !== productId);
      }
      return prev.map((i) =>
        i.productId === productId
          ? { ...i, quantity: Math.min(i.stockQty || 99, quantity) }
          : i,
      );
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );
  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + item.salePrice * item.quantity, 0),
    [items],
  );

  const cartValue = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      totalAmount,
      addItem,
      addItems,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items, totalItems, totalAmount, addItem, addItems, updateQuantity, removeItem, clearCart],
  );

  const authValue = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      authModalOpen,
      setAuthModalOpen,
      refreshUser,
      logout,
    }),
    [user, loading, authModalOpen, refreshUser, logout],
  );

  return (
    <AuthContext.Provider value={authValue}>
      <CartContext.Provider value={cartValue}>{children}</CartContext.Provider>
    </AuthContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within AppProviders");
  return ctx;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AppProviders");
  return ctx;
}
