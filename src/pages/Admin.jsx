import { useTranslation } from 'react-i18next'
import { DemoSignIn, ErrorNote, Loading } from '../components/ui.jsx'
import { day, money, shortDay, statusLabel, time } from '../format.js'
import { productName } from '../i18n/catalog.js'
import { useApi, useSession } from '../session.jsx'

export default function Admin() {
  const { t } = useTranslation()
  const { user, checking } = useSession()
  const summary = useApi(user?.role === 'admin' ? '/admin/summary' : null)

  if (checking) return <Loading />
  if (user?.role !== 'admin') {
    return (
      <section className="page narrow">
        <h1>{t('admin.title')}</h1>
        <DemoSignIn role="admin">
          <p>{t('admin.intro')}</p>
        </DemoSignIn>
      </section>
    )
  }
  if (summary.error) return <ErrorNote error={summary.error} onRetry={summary.reload} />
  if (!summary.data) return <Loading label={t('admin.loading')} />

  const { upcoming, stock, sales } = summary.data
  const byDay = Object.groupBy(upcoming, (o) => o.pickup_starts_at && dayOf(o.pickup_starts_at))
  const soldOut = t('admin.soldOut')

  return (
    <section className="page">
      <h1>{t('admin.title')}</h1>
      <p className="muted">{t('admin.readOnly')}</p>

      <h2>{t('admin.pickups')}</h2>
      {upcoming.length === 0 && <p>{t('admin.noPickups')}</p>}
      {Object.entries(byDay).map(([date, orders]) => (
        <div key={date} className="table-wrap">
          <table>
            <caption>{day(date)} · {t('admin.ordersCount', { count: orders.length })}</caption>
            <thead>
              <tr>
                <th scope="col">{t('admin.time')}</th><th scope="col">{t('admin.order')}</th><th scope="col">{t('admin.customer')}</th>
                <th scope="col">{t('admin.items')}</th><th scope="col">{t('admin.status')}</th><th scope="col" className="num">{t('admin.total')}</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{time(o.pickup_starts_at)}</td>
                  <td>#{o.id}</td>
                  <td>{o.customer_name}</td>
                  <td>
                    {o.items.map((i) => `${i.quantity} × ${productName(i.name)}`).join(', ')}
                    {o.note && <div className="muted small">{t('admin.note', { note: o.note })}</div>}
                  </td>
                  <td><span className={`pill pill--${o.status}`}>{statusLabel(o.status)}</span></td>
                  <td className="num">{money(o.total_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      <h2>{t('admin.leftToSell')}</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">{t('admin.product')}</th><th scope="col" className="num">{t('admin.dailyBatch')}</th>
              <th scope="col" className="num">{t('admin.today')}</th><th scope="col" className="num">{t('admin.tomorrow')}</th>
            </tr>
          </thead>
          <tbody>
            {stock.map((p) => (
              <tr key={p.id}>
                <th scope="row">{productName(p.name)}</th>
                <td className="num">{p.daily_limit}</td>
                <td className={`num${p.today === 0 ? ' sold-out' : ''}`}>{p.today === 0 ? soldOut : p.today}</td>
                <td className={`num${p.tomorrow === 0 ? ' sold-out' : ''}`}>{p.tomorrow === 0 ? soldOut : p.tomorrow}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>{t('admin.sales')}</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th scope="col">{t('admin.pickupDay')}</th><th scope="col" className="num">{t('admin.orders')}</th><th scope="col" className="num">{t('admin.salesCol')}</th></tr>
          </thead>
          <tbody>
            {[...sales].reverse().map((d) => (
              <tr key={d.date}>
                <th scope="row">{shortDay(d.date)}</th>
                <td className="num">{d.orders || '–'}</td>
                <td className="num">{d.total_cents ? money(d.total_cents) : t('admin.closed')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// The Mauritius calendar day of a moment, as 'YYYY-MM-DD'.
const dayOf = (iso) => new Date(new Date(iso).getTime() + 4 * 3600_000).toISOString().slice(0, 10)
