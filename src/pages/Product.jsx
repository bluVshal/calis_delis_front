import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { ErrorNote, Loading, OfferBadge, Price, Stepper } from '../components/ui.jsx'
import { lastDay, notice } from '../format.js'
import { categoryLabel, productText } from '../i18n/catalog.js'
import { PRODUCTS_UNAVAILABLE } from '../products.js'
import NotFound from './NotFound.jsx'
import { useApi, useSession } from '../session.jsx'

export default function Product() {
  const { t } = useTranslation()
  const { slug } = useParams()
  const { data: product, error, loading, reload } = useApi(`/products/${slug}`)
  const { add, cart } = useSession()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  // A missing item keeps the API's "couldn't find" message; anything else means the API is down.
  if (error?.status === 404) return <NotFound />
  if (error) return <section className="page narrow"><ErrorNote error={new Error(PRODUCTS_UNAVAILABLE)} onRetry={reload} /></section>
  if (loading || !product) return <Loading />

  const inBasket = cart.find((l) => l.productId === product.id)?.quantity ?? 0
  const { name, description } = productText(product)

  return (
    <article className="page product">
      <div className="product__media">
        <img src={product.image_url} alt="" width="600" height="400" />
        <OfferBadge offer={product.offer} />
      </div>
      <div>
        <p className="eyebrow"><Link to={`/menu?category=${encodeURIComponent(product.category)}`}>{categoryLabel(product.category)}</Link></p>
        <h1>{name}</h1>
        <p className="price-line"><Price product={product} large /></p>
        {product.offer && (
          <p className="offer-note">{t('offers.until', { percent: product.offer.percent, date: lastDay(product.offer.ends_at) })}</p>
        )}
        <p className="lead">{description}</p>
        <ul className="facts">
          <li>{notice(product.lead_time_hours)}</li>
          <li>{t('product.dailyBatch', { count: product.daily_limit })}</li>
        </ul>
        <div className="actions">
          <Stepper value={quantity} onChange={(q) => { setQuantity(q); setAdded(false) }} label={t('product.quantity')} />
          <button type="button" className="button" onClick={() => { add(product.id, quantity); setAdded(true) }}>
            {t('product.add')}
          </button>
        </div>
        <p className="status" role="status">
          {added && <>{t('product.added', { count: inBasket })} <Link to="/basket">{t('product.goToBasket')}</Link></>}
        </p>
      </div>
    </article>
  )
}
