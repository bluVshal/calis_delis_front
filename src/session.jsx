import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken, setToken } from './api.js'

const SessionContext = createContext(null)
const CART_KEY = 'calis.cart'

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY))
    return Array.isArray(saved) ? saved.filter((l) => l.productId && l.quantity > 0) : []
  } catch {
    return []
  }
}

/** The demo user and the basket, shared by every page. The basket survives a reload. */
export function SessionProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(Boolean(getToken()))
  const [cart, setCart] = useState(loadCart)

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart))
  }, [cart])

  // Restore the demo session on load. The nightly reset removes demo users,
  // so a stale token just signs the visitor out.
  useEffect(() => {
    if (!getToken()) return
    api('/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setChecking(false))
  }, [])

  const signIn = useCallback(async (role) => {
    const { token, user } = await api('/auth/demo', { method: 'POST', body: { role } })
    setToken(token)
    setUser(user)
    return user
  }, [])

  const signOut = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  // Lines keep their place in the basket when their quantity changes.
  const setQuantity = useCallback((productId, quantity) => {
    setCart((lines) => {
      if (quantity <= 0) return lines.filter((l) => l.productId !== productId)
      const capped = Math.min(50, quantity)
      return lines.some((l) => l.productId === productId)
        ? lines.map((l) => (l.productId === productId ? { ...l, quantity: capped } : l))
        : [...lines, { productId, quantity: capped }]
    })
  }, [])

  const add = useCallback((productId, quantity = 1) => {
    setCart((lines) => {
      const current = lines.find((l) => l.productId === productId)?.quantity ?? 0
      const capped = Math.min(50, current + quantity)
      return current
        ? lines.map((l) => (l.productId === productId ? { ...l, quantity: capped } : l))
        : [...lines, { productId, quantity: capped }]
    })
  }, [])

  const clearCart = useCallback(() => setCart([]), [])

  const value = useMemo(() => ({
    user, checking, signIn, signOut,
    cart, add, setQuantity, clearCart,
    itemCount: cart.reduce((n, l) => n + l.quantity, 0),
  }), [user, checking, signIn, signOut, cart, add, setQuantity, clearCart])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export const useSession = () => useContext(SessionContext)

/** Loads data from the API once per `path`, with loading and error states. */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!path) return
    let current = true
    setState((s) => ({ ...s, loading: true, error: null }))
    api(path)
      .then((data) => current && setState({ data, error: null, loading: false }))
      .catch((error) => current && setState({ data: null, error, loading: false }))
    return () => { current = false }
  }, [path, version])
  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { ...state, reload }
}
