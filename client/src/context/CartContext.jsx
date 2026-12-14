import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)
const STORAGE_KEY = 'sba_estimator_cart_v1'

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter((i) => i && Number(i.productId) > 0 && Number(i.qty) > 0)
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)) } catch { /* ignore quota */ }
  }, [items])

  const addItem = useCallback((product, qty) => {
    const min = Math.max(1, Number(product.min_order) || 1)
    const quantity = Math.max(min, Number(qty) || min)
    setItems((list) => {
      const existing = list.find((i) => i.productId === product.id)
      if (existing) {
        return list.map((i) => i.productId === product.id ? { ...i, qty: quantity } : i)
      }
      return [...list, {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        price: product.price,
        unit: product.unit,
        minOrder: min,
        slug: product.slug,
        category: product.category,
        image_url: product.image_url,
        qty: quantity,
      }]
    })
  }, [])

  const updateQty = useCallback((productId, qty) => {
    setItems((list) => list.map((i) => {
      if (i.productId !== productId) return i
      const next = Math.max(i.minOrder || 1, Number(qty) || i.minOrder || 1)
      return { ...i, qty: next }
    }))
  }, [])

  const removeItem = useCallback((productId) => {
    setItems((list) => list.filter((i) => i.productId !== productId))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const count = items.length
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0)

  const value = useMemo(() => ({ items, addItem, updateQty, removeItem, clear, count, subtotal }), [items, addItem, updateQty, removeItem, clear, count, subtotal])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart harus dipakai di dalam CartProvider')
  return ctx
}
