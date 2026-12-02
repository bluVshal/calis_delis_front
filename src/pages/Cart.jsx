import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ErrorNote, Loading, Price, Stepper } from '../components/ui.jsx'
import { money, notice } from '../format.js'
import { productText } from '../i18n/catalog.js'
import { useProducts } from '../products.js'
import { useSession } from '../session.jsx'

/** The basket's lines joined with their products; lines for products no longer on the menu are dropped. */
export function useBasket() {
  const { cart } = useSession()
  const { products, error, reload } = useProducts()
  if (!products) return { lines: null, error, reload }
  const byId = new Map(products.map((p) => [p.id, p]))
  const lines = cart.filter((l) => byId.has(l.productId)).map((l) => ({ ...l, product: byId.get(l.productId) }))
  const total = lines.reduce((sum, l) => sum + l.product.price_cents * l.quantity, 0)
  const leadHours = Math.max(0, ...lines.map((l) => l.product.lead_time_hours))
  return { lines, total, leadHours, error, reload }
}

export default function Cart() {
  const { t } = useTranslation()
  const { setQuantity } = useSession()
  const { lines, total, leadHours, error, reload } = useBasket()

  if (error) return <section className="page narrow"><h1>{t('cart.title')}</h1><ErrorNote error={error} onRetry={reload} /></section>
  if (!lines) return <Loading />

  if (lines.length === 0) {
    return (
      <section className="page narrow">
        <h1>{t('cart.title')}</h1>
        <p>{t('cart.empty')}</p>
        <Link className="button" to="/menu">{t('common.seeMenu')}</Link>
      </section>
    )
  }

  return (
    <section className="page narrow">
      <h1>{t('cart.title')}</h1>
      <ul className="lines">
        {lines.map(({ product, quantity }) => {
          const { name } = productText(product)
          return (
            <li key={product.id} className="line">
              <img src={product.image_url} alt="" width="96" height="64" />
              <div className="line__name">
                <Link to={`/menu/${product.slug}`}>{name}</Link>
                <span className="muted"><Trans i18nKey="cart.each" components={[<Price key="p" product={product} />]} /></span>
              </div>
              <Stepper value={quantity} onChange={(q) => setQuantity(product.id, q)} label={t('cart.quantityOf', { name })} />
              <span className="line__total">{money(product.price_cents * quantity)}</span>
              <button type="button" className="link-button" onClick={() => setQuantity(product.id, 0)}>
                {t('cart.remove')}<span className="visually-hidden"> {name}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="total">{t('cart.total')} <strong>{money(total)}</strong></p>
      {leadHours >= 24 && (
        <p className="note">{t('cart.leadNote', { notice: notice(leadHours), count: leadHours / 24 })}</p>
      )}
      <div className="actions actions--end">
        <Link className="button button--quiet" to="/menu">{t('cart.keepBrowsing')}</Link>
        <Link className="button" to="/checkout">{t('cart.choosePickup')}</Link>
      </div>
    </section>
  )
}
