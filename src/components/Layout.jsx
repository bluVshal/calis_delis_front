import { useEffect } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { LANGUAGES } from '../i18n/index.js'
import { usePromotions } from '../promotions.js'
import { useSession } from '../session.jsx'
import ChristmasTree from './ChristmasTree.jsx'

const PORTFOLIO_URL = import.meta.env.VITE_PORTFOLIO_URL

export default function Layout() {
  const { t } = useTranslation()
  const { user, itemCount, signOut } = useSession()
  const { pathname } = useLocation()
  const { season } = usePromotions()

  // Braces matter: newer browsers make scrollTo return a Promise, and an effect
  // may only return a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#main">{t('layout.skip')}</a>
      <div className="demo-banner" role="note">
        <Trans i18nKey="layout.demoBanner" components={[<strong key="b" />]} />
      </div>
      <header className="site-header">
        <div className="wrap site-header__inner">
          <Link to="/" className="brand" aria-label={t('layout.homeLabel')}>
            <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 40c0-10 8-18 18-18s18 8 18 18c0 3-2 5-5 5H19c-3 0-5-2-5-5z" /><path className="brand__cuts" d="M24 30l3 8M32 28v9M40 30l-3 8" /></svg>
            <span>Calis Delice <small>International</small></span>
          </Link>
          <nav aria-label={t('layout.navLabel')}>
            <NavLink to="/menu">{t('layout.menu')}</NavLink>
            {user?.role === 'customer' && <NavLink to="/orders">{t('layout.myOrders')}</NavLink>}
            {user?.role === 'admin' ? <NavLink to="/manager">{t('layout.manager')}</NavLink> : null}
            <NavLink to="/basket" className="basket-link">
              {t('layout.basket')}
              {itemCount > 0 && <span className="badge" aria-label={t('layout.basketCount', { count: itemCount })}>{itemCount}</span>}
            </NavLink>
            {user && (
              <button type="button" className="link-button" onClick={signOut}>
                {t('layout.signOut')} <span className="muted">({user.display_name})</span>
              </button>
            )}
            <LanguageSwitch />
          </nav>
        </div>
      </header>
      <main id="main" className="wrap">
        <Outlet />
      </main>
      {season && <ChristmasTree />}
      <footer className="site-footer">
        <div className="wrap">
          <p>{t('layout.footerNote')}</p>
          <p>
            <Link to="/manager">{t('layout.managerDemo')}</Link>
            {PORTFOLIO_URL && <> · <a href={PORTFOLIO_URL}>{t('layout.portfolio')}</a></>}
          </p>
        </div>
      </footer>
    </>
  )
}

function LanguageSwitch() {
  const { t, i18n } = useTranslation()
  return (
    <div className="lang-switch" role="group" aria-label={t('layout.language')}>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={i18n.resolvedLanguage === l.code}
          aria-label={l.name}
          onClick={() => i18n.changeLanguage(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
