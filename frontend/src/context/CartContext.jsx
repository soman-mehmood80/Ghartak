import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

const CartContext = createContext(null);
const KEY = 'gt_cart';

function loadCart() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(items)); }, [items]);

  const addItem = (product, qty = 1) => {
    let added = false;
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product._id);
      const maxQty = Number(product.maxQty || 50);
      const minQty = Number(product.minQty || 1);
      if (existing) {
        const nextQty = Math.min(maxQty, existing.quantity + qty);
        if (nextQty === existing.quantity) {
          toast.error(`Maximum quantity for ${product.name} is ${maxQty}.`);
          return prev;
        }
        added = true;
        return prev.map((i) => i.productId === product._id ? { ...i, quantity: nextQty } : i);
      }
      const initial = Math.max(minQty, Math.min(maxQty, qty));
      added = true;
      return [...prev, {
        productId: product._id,
        name: product.name,
        slug: product.slug,
        unit: product.unit,
        image: product.images?.[0]?.url || product.category?.image?.url || '',
        categoryImage: product.category?.image?.url || '',
        categoryIcon: product.category?.icon || '',
        price: Number(product.price || 0),
        marketPrice: Number(product.marketPrice || 0),
        stock: Number(product.stock || 0),
        minQty,
        maxQty,
        isActive: product.isActive !== false,
        quantity: initial,
      }];
    });
    if (added) toast.success('Added to cart');
  };

  const updateQty = (productId, quantity) => {
    setItems((prev) => prev.map((i) => i.productId === productId ? { ...i, quantity: Math.max(i.minQty || 1, Math.min(i.maxQty || 50, quantity)) } : i));
  };

  const removeItem = (productId) => setItems((prev) => prev.filter((i) => i.productId !== productId));
  const clearCart = () => setItems([]);

  const refreshPrices = async () => {
    if (!items.length) return;
    setSyncing(true);
    try {
      const ids = items.map((i) => i.productId).join(',');
      const { data } = await api.get('/products/latest-prices', { params: { ids } });
      const map = new Map((data.data || []).map((p) => [String(p._id), p]));
      setItems((prev) => prev.map((item) => {
        const p = map.get(String(item.productId));
        if (!p) return { ...item, isActive: false, stock: 0, unavailable: true };
        return {
          ...item,
          name: p.name,
          slug: p.slug,
          unit: p.unit,
          image: p.images?.[0]?.url || p.category?.image?.url || item.image || item.categoryImage,
          categoryImage: p.category?.image?.url || item.categoryImage || '',
          categoryIcon: p.category?.icon || item.categoryIcon || '',
          price: Number(p.price || 0),
          marketPrice: Number(p.marketPrice || 0),
          stock: Number(p.stock || 0),
          minQty: Number(p.minQty || 1),
          maxQty: Number(p.maxQty || 50),
          isActive: p.isActive !== false,
          unavailable: p.isActive === false,
          quantity: Math.max(Number(p.minQty || 1), Math.min(Number(p.maxQty || 50), item.quantity)),
        };
      }));
    } catch {
      // Keep local cart; checkout will validate again.
    } finally {
      setSyncing(false);
    }
  };

  const totals = useMemo(() => {
    const valid = items.filter((i) => i.isActive !== false && i.stock > 0);
    const itemsTotal = valid.reduce((s, i) => s + i.price * i.quantity, 0);
    const totalSavings = valid.reduce((s, i) => s + Math.max(0, i.marketPrice - i.price) * i.quantity, 0);
    const count = items.reduce((s, i) => s + i.quantity, 0);
    return { itemsTotal, totalSavings, count, validCount: valid.length };
  }, [items]);

  const value = { items, syncing, addItem, updateQty, removeItem, clearCart, refreshPrices, ...totals };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
