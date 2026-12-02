import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { DemoSignIn, ErrorNote, Loading } from '../components/ui.jsx'
import { day, money, statusLabel, time } from '../format.js'
import { useApi, useSession } from '../session.jsx'

export default function Orders() {
  const { t } = useTranslation()
  const { user, checking } = useSession()
  const orders = useApi(user?.role === 'customer' ? '/orders' : null)

  if (checking) return <Loading />
  if (user?.role !== 'customer') {
    return (
      <section className="page narrow">
        <h1>{t('orders.title')}</h1>
        <DemoSignIn><p>{t('orders.signIn')}</p></DemoSignIn>
      </section>
    )
  }
  if (orders.error) return <ErrorNote error={orders.error} onRetry={orders.reload} />
  if (!orders.data) return <Loading />

  // Unpaid orders whose hold has lapsed are just abandoned checkouts: don't list them.
  const shown = orders.data.filter((o) => o.status !== 'pending' || new Date(o.hold_until) > new Date())

  return (
    <section className="page narrow">
      <h1>{t('orders.title')}</h1>
      {shown.length === 0 ? (
        <>
          <p>{t('orders.none')}</p>
          <Link className="button" to="/menu">{t('common.seeMenu')}</Link>
        </>
      ) : (
        <ul className="order-list">
          {shown.map((o) => (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`}>
                <span><strong>#{o.id}</strong> · {t('orders.when', { day: day(o.pickup_date), time: time(o.pickup_starts_at) })}</span>
                <span className="muted">{t('orders.items', { count: o.item_count })} · {money(o.total_cents)}</span>
                <span className={`pill pill--${o.status}`}>{statusLabel(o.status)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
