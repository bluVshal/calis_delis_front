import { useEffect, useRef } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useParams, useSearchParams } from 'react-router'
import { DemoSignIn, ErrorNote, Loading } from '../components/ui.jsx'
import { day, money, pickupWindow, statusLabel } from '../format.js'
import { productName } from '../i18n/catalog.js'
import { useApi, useSession } from '../session.jsx'

export default function Order() {
  const { t } = useTranslation()
  const { id } = useParams()
  const [params] = useSearchParams()
  const { user, checking, clearCart } = useSession()
  const order = useApi(user?.role === 'customer' ? `/orders/${id}` : null)
  const justPaid = params.get('paid') === '1'

  // Coming back from payment: the basket has become this order.
  useEffect(() => { if (justPaid) clearCart() }, [justPaid, clearCart])

  // Stripe's confirmation can take a moment to arrive. Check again a few times.
  const tries = useRef(0)
  const { data, reload } = order
  useEffect(() => {
    if (data?.status !== 'pending' || !justPaid || tries.current >= 5) return
    const timer = setTimeout(() => { tries.current += 1; reload() }, 2000)
    return () => clearTimeout(timer)
  }, [data, justPaid, reload])

  if (checking) return <Loading />
  if (!user) return <DemoSignIn><p>{t('orders.signIn')}</p></DemoSignIn>
  if (order.error) return <ErrorNote error={order.error} />
  if (!order.data) return <Loading label={t('order.loading')} />

  const o = order.data
  const pickup = `${day(o.pickup_date)}, ${pickupWindow(o.pickup_starts_at, o.pickup_ends_at)}`
  const confirmed = ['paid', 'ready', 'collected'].includes(o.status)

  return (
    <section className="page narrow">
      <p className="eyebrow"><Link to="/orders">{t('orders.title')}</Link></p>
      <h1>{confirmed && justPaid ? t('order.thanks') : t('order.title', { id: o.id })}</h1>
      <p className={`pill pill--${o.status}`}>{statusLabel(o.status)}</p>
      {o.status === 'pending' && <p className="note">{t('order.waiting')}</p>}

      <dl className="details">
        <dt>{t('order.pickup')}</dt><dd>{pickup}</dd>
        <dt>{t('order.where')}</dt><dd>{t('order.whereValue')}</dd>
        {o.note && <><dt>{t('order.yourNote')}</dt><dd>{o.note}</dd></>}
      </dl>

      <ul className="summary-lines">
        {o.items.map((i) => (
          <li key={i.product_id}>
            <span>{i.quantity} × {productName(i.name)}</span>
            <span>{money(i.unit_price_cents * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className="total">{t('cart.total')} <strong>{money(o.total_cents)}</strong></p>

      {confirmed && (
        <aside className="email" aria-labelledby="email-title">
          <p className="email__label" id="email-title">{t('order.emailLabel')}</p>
          <div className="email__body">
            <p><Trans i18nKey="order.emailSubject" values={{ id: o.id }} components={[<strong key="s" />]} /></p>
            <p>{t('order.emailHello', { name: o.customer_name })}</p>
            <p>{t('order.emailBody', { pickup, id: o.id })}</p>
            <p>{t('order.emailSign')}</p>
          </div>
        </aside>
      )}
    </section>
  )
}
