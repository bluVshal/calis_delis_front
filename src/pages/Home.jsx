import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import HeroBackdrop from '../components/HeroBackdrop.jsx'
import { ErrorNote, Loading, ProductCard } from '../components/ui.jsx'
import { lastDay } from '../format.js'
import { useProducts } from '../products.js'
import { usePromotions } from '../promotions.js'

const FEATURED = ['croissant', 'napolitaine', 'gateau-patate', 'gateau-chocolat']
// During the festive season the bûche leads, in place of the croissant.
const FESTIVE_FEATURED = ['buche-de-noel', 'napolitaine', 'gateau-patate', 'gateau-chocolat']

// A spiky holly leaf, 44 long, pointing along +x from the origin.
const HOLLY_LEAF = 'M0 0Q5 -3 7 -9Q11 -5 16 -11Q20 -6 25 -12Q29 -6 33 -10Q37 -4 44 0Q37 4 33 10Q29 6 25 12Q20 6 16 11Q11 5 7 9Q5 3 0 0Z'

/** A wrapped present sitting on a sprig of holly, for the corners of the festive banner. */
function GiftWithHolly({ className, box, ribbon }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      {/* Holly underneath, fanning out on both sides of the box. */}
      {[-165, -125, -55, -15].map((angle, i) => (
        <g key={angle} transform={`translate(50 82) rotate(${angle})`}>
          <path d={HOLLY_LEAF} fill={i % 2 ? '#2f7a47' : '#3f9159'} />
          <path d="M3 0H40" stroke="#1d4a2c" strokeWidth="1.5" />
        </g>
      ))}
      {/* The box, its lid, the ribbon and a bow. */}
      <rect x="28" y="46" width="44" height="36" rx="2" fill={box} />
      <rect x="28" y="46" width="44" height="36" rx="2" fill="#000" opacity="0.12" />
      <rect x="24" y="38" width="52" height="11" rx="2" fill={box} />
      <rect x="46" y="38" width="8" height="44" fill={ribbon} />
      <ellipse cx="41" cy="32" rx="10" ry="6" transform="rotate(-25 41 32)" fill="none" stroke={ribbon} strokeWidth="4.5" />
      <ellipse cx="59" cy="32" rx="10" ry="6" transform="rotate(25 59 32)" fill="none" stroke={ribbon} strokeWidth="4.5" />
      <circle cx="50" cy="36" r="4.5" fill={ribbon} />
      {/* Berries in front. */}
      <circle cx="44" cy="86" r="4.5" fill="#d92b3a" /><circle cx="53" cy="88" r="4.5" fill="#d92b3a" /><circle cx="49" cy="80" r="4.5" fill="#e8394a" />
      <circle cx="47.5" cy="78.5" r="1.3" fill="#fff" opacity="0.7" />
    </svg>
  )
}

export default function Home() {
  const { t } = useTranslation()
  const { products, error, reload } = useProducts()
  const { season, offers } = usePromotions()
  const slugs = season ? FESTIVE_FEATURED : FEATURED
  const featured = products && slugs.map((slug) => products.find((p) => p.slug === slug)).filter(Boolean)

  return (
    <>
      <section className={`hero${season ? ' hero--festive' : ''}`}>
        <HeroBackdrop festive={Boolean(season)} />
        <div>
          <p className="eyebrow">{season ? t('offers.eyebrow') : t('home.eyebrow')}</p>
          <h1><Trans i18nKey="home.title" /></h1>
          <p className="lead">{t('home.lead')}</p>
          <div className="actions">
            <Link className="button" to="/menu">{t('common.seeMenu')}</Link>
            <Link className="button button--quiet" to="/manager">{t('home.tryManager')}</Link>
          </div>
        </div>
        <img src={season ? '/products/buche-de-noel.svg' : '/products/croissant.svg'} alt="" width="600" height="400" />
      </section>

      {season && offers.length > 0 && (
        <section className="festive" aria-labelledby="festive-title">
          <GiftWithHolly className="festive__gift festive__gift--top" box="#c0392b" ribbon="#f3c969" />
          <GiftWithHolly className="festive__gift festive__gift--bottom" box="#f3c969" ribbon="#c0392b" />
          <div>
            <h2 id="festive-title">{t('offers.bannerTitle')}</h2>
            <p>{t('offers.bannerIntro', { date: lastDay(season.ends_at) })}</p>
            <ul>
              {offers.map((o) => (
                <li key={o.id}><Trans i18nKey={`offers.${o.id}`} values={{ percent: o.percent }} components={[<strong key="s" />]} /></li>
              ))}
            </ul>
          </div>
          <Link className="button" to="/menu?category=Cakes">{t('offers.bannerCta')}</Link>
        </section>
      )}

      <section className="steps" aria-labelledby="how">
        <h2 id="how">{t('home.howTitle')}</h2>
        <ol>
          <li><strong>{t('home.step1Title')}</strong> {t('home.step1')}</li>
          <li><strong>{t('home.step2Title')}</strong> {t('home.step2')}</li>
          <li><strong>{t('home.step3Title')}</strong> {t('home.step3')}</li>
        </ol>
      </section>

      <section aria-labelledby="favourites">
        <div className="section-head">
          <h2 id="favourites">{t('home.favourites')}</h2>
          <Link to="/menu">{t('home.fullMenu')}</Link>
        </div>
        {error && <ErrorNote error={error} onRetry={reload} />}
        {!products && !error && <Loading />}
        {featured && <div className="grid">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
      </section>
    </>
  )
}
