import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

export const PRODUCTS_UNAVAILABLE = 'Products are unavailable right now. Please try again in a moment.'

// The menu rarely changes, so it is loaded once and shared by every page.
// A failed load isn't kept, so the next attempt asks the API again.
let request = null

export function useProducts() {
  const [state, setState] = useState({ products: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    request ??= api('/products').catch((error) => { request = null; throw error })
    request
      .then((products) => current && setState({ products, error: null }))
      .catch(() => current && setState({ products: null, error: new Error(PRODUCTS_UNAVAILABLE) }))
    return () => { current = false }
  }, [attempt])

  const reload = useCallback(() => {
    setState({ products: null, error: null })
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, reload }
}
