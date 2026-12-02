import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { money, notice } from '../format.js'
import { useProductHover } from '../hover3d/useProductHover.js'
import { productText } from '../i18n/catalog.js'
import { localizeError } from '../i18n/errors.js'
import { useSession } from '../session.jsx'

export function Loading({ label }) {
  const { t } = useTranslation()
  return <p className="status" role="status">{label ?? t('common.loading')}</p>
}

export function ErrorNote({ error, onRetry }) {
  const { t } = useTranslation()
  return (
    <div className="note note--error" role="alert">
      <p>{localizeError(error?.message) ?? t('common.somethingWrong')}</p>
      {onRetry && <button type="button" className="button button--quiet" onClick={onRetry}>{t('common.tryAgain')}</button>}
    </div>
  )
}

/** A product's price; during an offer, the usual price struck through beside it. */
export function Price({ product, large = false }) {
  const { t } = useTranslation()
  const className = `price${large ? ' price--large' : ''}`
  if (!product.regular_price_cents) return <span className={className}>{money(product.price_cents)}</span>
  return (
    <span className={`${className} price--offer`}>
      <span className="visually-hidden">{t('offers.nowWas', { now: money(product.price_cents), was: money(product.regular_price_cents) })}</span>
      <span aria-hidden="true">
        {money(product.price_cents)} <s>{money(product.regular_price_cents)}</s>
      </span>
    </span>
  )
}

export function OfferBadge({ offer }) {
  const { t } = useTranslation()
  if (!offer) return null
  return <span className="offer-badge">{t('offers.badge', { percent: offer.percent })}</span>
}

export function ProductCard({ product }) {
  useTranslation() // re-render when the language changes
  const cardRef = useRef(null)
  const imgRef = useRef(null)
  useProductHover(cardRef, imgRef)
  const { name } = productText(product)
  return (
    <article className="card" ref={cardRef}>
      <Link to={`/menu/${product.slug}`} className="card__link">
        <div className="card__media">
          <img ref={imgRef} src={product.image_url} alt="" width="600" height="400" loading="lazy" />
          <OfferBadge offer={product.offer} />
        </div>
        <div className="card__body">
          <h3>{name}</h3>
          <p className="card__meta">
            <Price product={product} />
            {product.lead_time_hours >= 24 && <span className="tag">{notice(product.lead_time_hours)}</span>}
          </p>
        </div>
      </Link>
    </article>
  )
}

export function Stepper({ value, onChange, max = 50, label }) {
  const { t } = useTranslation()
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={t('common.oneFewer')}>−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t('common.oneMore')}>+</button>
    </div>
  )
}

/** One-click demo sign-in, so nobody has to type real details. */
export function DemoSignIn({ role = 'customer', children }) {
  const { t } = useTranslation()
  const { signIn } = useSession()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const go = async () => {
    setBusy(true)
    setError(null)
    try {
      await signIn(role)
    } catch (e) {
      setError(e)
      setBusy(false)
    }
  }
  return (
    <div className="signin">
      {children}
      <button type="button" className="button" onClick={go} disabled={busy}>
        {busy ? t('signIn.busy') : role === 'admin' ? t('signIn.admin') : t('signIn.customer')}
      </button>
      {error && <ErrorNote error={error} />}
    </div>
  )
}
