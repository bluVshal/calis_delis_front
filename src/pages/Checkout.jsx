import { useEffect, useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api.js'
import { DemoSignIn, ErrorNote, Loading } from '../components/ui.jsx'
import { money, pickupWindow, shortDay } from '../format.js'
import { productText } from '../i18n/catalog.js'
import { endOrderRequest, orderRequestId } from '../orderRequest.js'
import { useApi, useSession } from '../session.jsx'
import { useBasket } from './Cart.jsx'

export default function Checkout() {
  const { t } = useTranslation()
  const { user, checking } = useSession()
  const { lines, total, leadHours, error: menuError, reload } = useBasket()
  const [params, setParams] = useSearchParams()
  const cancelledId = params.get('cancelled')
  const [cancelNote, setCancelNote] = useState(false)

  // Back from Stripe without paying: release the slot and stock straight away.
  useEffect(() => {
    if (!cancelledId || !user) return
    api(`/orders/${cancelledId}/cancel`, { method: 'POST' }).catch(() => {})
    setCancelNote(true)
    setParams({}, { replace: true })
  }, [cancelledId, user, setParams])

  if (menuError) return <section className="page narrow"><h1>{t('checkout.title')}</h1><ErrorNote error={menuError} onRetry={reload} /></section>
  if (!lines || checking) return <Loading />

  if (lines.length === 0) {
    return (
      <section className="page narrow">
        <h1>{t('checkout.title')}</h1>
        <p>{t('cart.empty')}</p>
        <Link className="button" to="/menu">{t('common.seeMenu')}</Link>
      </section>
    )
  }

  return (
    <section className="page narrow">
      <h1>{t('checkout.title')}</h1>
      {cancelNote && <p className="note">{t('checkout.cancelled')}</p>}
      {!user && (
        <DemoSignIn>
          <p>{t('checkout.signInPrompt')}</p>
        </DemoSignIn>
      )}
      {user?.role === 'admin' && <p className="note">{t('checkout.adminNote')}</p>}
      {user?.role === 'customer' && <PickupForm lines={lines} total={total} leadHours={leadHours} />}
    </section>
  )
}

function PickupForm({ lines, total, leadHours }) {
  const { t } = useTranslation()
  const slots = useApi('/slots')
  const [date, setDate] = useState(null)
  const [slotId, setSlotId] = useState(null)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  // Group slots by day, keeping only windows that have room and give the kitchen enough notice.
  const days = useMemo(() => {
    if (!slots.data) return []
    const earliest = Date.now() + leadHours * 3600_000
    const byDay = new Map()
    for (const slot of slots.data) {
      const open = slot.remaining > 0 && new Date(slot.starts_at).getTime() >= earliest
      if (!byDay.has(slot.date)) byDay.set(slot.date, [])
      byDay.get(slot.date).push({ ...slot, open })
    }
    return [...byDay].map(([day, list]) => ({ date: day, slots: list, openCount: list.filter((s) => s.open).length }))
  }, [slots.data, leadHours])

  const chosenDate = date ?? days.find((d) => d.openCount > 0)?.date ?? null
  const chosenDay = days.find((d) => d.date === chosenDate)
  const stock = useApi(chosenDate ? `/stock?date=${chosenDate}` : null)

  // Kept as data rather than text, so a language change shows them in the new language.
  const problems = useMemo(() => {
    if (!stock.data) return []
    const remaining = new Map(stock.data.map((p) => [p.id, p.remaining]))
    return lines
      .filter((l) => (remaining.get(l.product.id) ?? 0) < l.quantity)
      .map((l) => ({ product: l.product, left: remaining.get(l.product.id) ?? 0 }))
  }, [stock.data, lines])

  const chooseDate = (d) => { setDate(d); setSlotId(null); setError(null) }

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const { checkoutUrl } = await api('/orders', {
        method: 'POST',
        body: { items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })), slotId, note, requestId: orderRequestId() },
      })
      endOrderRequest()
      window.location.assign(checkoutUrl)
    } catch (e) {
      setError(e)
      setSubmitting(false)
      // Nothing is in doubt any more: the customer knows about the first order.
      if (e.body?.savedOrderId) endOrderRequest()
      // Someone may have taken the slot or the last items: show the latest picture.
      if (e.status === 409) { slots.reload(); stock.reload(); setSlotId(null) }
    }
  }

  if (slots.error) return <ErrorNote error={slots.error} onRetry={slots.reload} />
  if (!slots.data) return <Loading label={t('checkout.findingTimes')} />

  return (
    <form className="checkout" onSubmit={submit}>
      <fieldset>
        <legend>{t('checkout.dayLegend')}</legend>
        {leadHours >= 24 && <p className="muted">{t('checkout.leadMuted', { count: leadHours / 24 })}</p>}
        <div className="days">
          {days.map((d) => (
            <button
              key={d.date}
              type="button"
              className="day"
              aria-pressed={d.date === chosenDate}
              disabled={d.openCount === 0}
              onClick={() => chooseDate(d.date)}
            >
              <span>{shortDay(d.date)}</span>
              <small>{d.openCount === 0 ? t('checkout.full') : t('checkout.times', { count: d.openCount })}</small>
            </button>
          ))}
        </div>
        {days.every((d) => d.openCount === 0) && <p className="note">{t('checkout.noTimes')}</p>}
      </fieldset>

      {chosenDay && (
        <fieldset>
          <legend>{t('checkout.timeLegend')}</legend>
          {problems.length > 0 && (
            <div className="note note--error" role="alert">
              {problems.map(({ product, left }) => {
                const { name } = productText(product)
                return (
                  <p key={product.id}>
                    {left === 0 ? t('checkout.soldOut', { name }) : t('checkout.onlyLeft', { count: left, name })}
                  </p>
                )
              })}
              <p><Trans i18nKey="checkout.otherDay" components={[<Link key="basket" to="/basket" />]} /></p>
            </div>
          )}
          <div className="slots">
            {chosenDay.slots.map((s) => (
              <label key={s.id} className={`slot${s.open ? '' : ' slot--off'}`}>
                <input
                  type="radio"
                  name="slot"
                  value={s.id}
                  checked={slotId === s.id}
                  disabled={!s.open || problems.length > 0}
                  onChange={() => setSlotId(s.id)}
                />
                <span>{pickupWindow(s.starts_at, s.ends_at)}</span>
                <small>{s.remaining === 0 ? t('checkout.full') : s.open ? t('checkout.left', { count: s.remaining }) : t('checkout.tooSoon')}</small>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend>{t('checkout.noteLegend')}</legend>
        <label className="field">
          <span>{t('checkout.noteLabel')}</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2}
            placeholder={t('checkout.notePlaceholder')} />
        </label>
      </fieldset>

      <div className="summary">
        <ul>
          {lines.map((l) => <li key={l.productId}><span>{l.quantity} × {productText(l.product).name}</span><span>{money(l.product.price_cents * l.quantity)}</span></li>)}
        </ul>
        <p className="total">{t('cart.total')} <strong>{money(total)}</strong></p>
        {error && <ErrorNote error={error} />}
        {/* No clear answer: the order may or may not have been saved. */}
        {error && (error.status === 0 || error.status >= 500) && <p className="note">{t('checkout.retrySafe')}</p>}
        {error?.body?.savedOrderId && <p><Link to={`/orders/${error.body.savedOrderId}`}>{t('checkout.seeSaved')}</Link></p>}
        <button type="submit" className="button button--wide" disabled={!slotId || submitting || problems.length > 0}>
          {submitting ? t('checkout.reserving') : t('checkout.pay')}
        </button>
        <p className="muted small">{t('checkout.holdNote')}</p>
      </div>
    </form>
  )
}
