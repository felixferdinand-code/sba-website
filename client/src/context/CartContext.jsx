import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)
const STORAGE_KEY = 'sba_estimator_cart_v1'

export function splitPrice(item) {
  let productPrice = Number(item.product_price)
  let servicePrice = Number(item.service_price)
  const price = Number(item.price) || 0
  if (!Number.isFinite(productPrice) || !Number.isFinite(servicePrice) || (productPrice === 0 && servicePrice === 0 && price > 0)) {
    if (item.category === 'jasa') { productPrice = 0; servicePrice = price }
    else { productPrice = price; servicePrice = 0 }
  }
  return { productPrice, servicePrice, totalPrice: productPrice + servicePrice }
}

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((i) => i && Number(i.productId) > 0 && Number(i.qty) > 0)
      .map((i) => {
        const split = splitPrice(i)
        return {
          ...i, product_price: split.productPrice, service_price: split.servicePrice, price: split.totalPrice,
          customization: i.customization || null, customizable: !!i.customizable, custom_config: i.custom_config || null,
        }
      })
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)) } catch { /* ignore quota */ }
  }, [items])

  const addItem = useCallback((product, qty, customization = null) => {
    const min = Math.max(1, Number(product.min_order) || 1)
    const quantity = Math.max(min, Number(qty) || min)
    let split = splitPrice(product)
    if (customization && Number(customization.total) >= 0) {
      const servicePrice = split.servicePrice
      const productPrice = Math.max(0, Number(customization.total) || 0)
      split = { productPrice, servicePrice, totalPrice: productPrice + servicePrice }
    }
    const customValue = customization ? { ...customization } : null
    setItems((list) => {
      const existing = list.find((i) => i.productId === product.id)
      const extra = {
        customizable: !!(product.customizable || product.custom_config?.enabled),
        custom_config: product.custom_config || null,
      }
      if (existing) {
        return list.map((i) => i.productId === product.id ? {
          ...i, qty: quantity, price: split.totalPrice, product_price: split.productPrice, service_price: split.servicePrice,
          customization: customValue, ...extra,
        } : i)
      }
      return [...list, {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        price: split.totalPrice,
        product_price: split.productPrice,
        service_price: split.servicePrice,
        unit: product.unit,
        minOrder: min,
        slug: product.slug,
        category: product.category,
        image_url: product.image_url,
        qty: quantity,
        customization: customValue,
        ...extra,
      }]
    })
  }, [])

  const setItemsBulk = useCallback((nextItems) => {
    const normalized = (Array.isArray(nextItems) ? nextItems : [])
      .filter((i) => i && Number(i.productId) > 0 && Number(i.qty) > 0)
      .map((i) => {
        const split = splitPrice(i)
        const min = Math.max(1, Number(i.minOrder ?? i.min_order) || 1)
        return {
          productId: i.productId,
          name: i.name,
          sku: i.sku,
          price: split.totalPrice,
          product_price: split.productPrice,
          service_price: split.servicePrice,
          unit: i.unit,
          minOrder: min,
          slug: i.slug,
          category: i.category,
          image_url: i.image_url,
          qty: Math.max(min, Number(i.qty) || min),
          customization: i.customization || null,
          customizable: !!i.customizable,
          custom_config: i.custom_config || null,
        }
      })
    setItems(normalized)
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
  const productSubtotal = items.reduce((sum, i) => sum + (Number(i.product_price) || 0) * i.qty, 0)
  const serviceSubtotal = items.reduce((sum, i) => sum + (Number(i.service_price) || 0) * i.qty, 0)

  const value = useMemo(() => ({
    items, addItem, setItemsBulk, updateQty, removeItem, clear, count, subtotal, productSubtotal, serviceSubtotal,
  }), [items, addItem, setItemsBulk, updateQty, removeItem, clear, count, subtotal, productSubtotal, serviceSubtotal])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart harus dipakai di dalam CartProvider')
  return ctx
}
