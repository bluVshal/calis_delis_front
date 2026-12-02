import { useEffect, useState } from 'react'
import { api } from './api.js'

// The API decides whether a festive season is on and which offers it has; prices
// in /products already include them. Loaded once and shared, like the menu.
// If it can't be loaded, the site just shows no festive touches.
let request = null
const NONE = { season: null, offers: [] }

export function usePromotions() {
  const [promotions, setPromotions] = useState(NONE)
  useEffect(() => {
    let current = true
    request ??= api('/promotions').catch(() => { request = null; return NONE })
    request.then((p) => current && setPromotions(p))
    return () => { current = false }
  }, [])
  return promotions
}
