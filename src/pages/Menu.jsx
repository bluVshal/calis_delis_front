import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { ErrorNote, Loading, ProductCard } from '../components/ui.jsx'
import { categoryLabel } from '../i18n/catalog.js'
import { useProducts } from '../products.js'

export default function Menu() {
  const { t } = useTranslation()
  const { products, error, reload } = useProducts()
  const [params, setParams] = useSearchParams()
  const category = params.get('category')

  if (error) {
    return (
      <section className="page">
        <h1>{t('menu.title')}</h1>
        <ErrorNote error={error} onRetry={reload} />
      </section>
    )
  }
  if (!products) return <Loading label={t('menu.loading')} />

  const categories = [...new Set(products.map((p) => p.category))]
  const shown = category ? products.filter((p) => p.category === category) : products

  return (
    <section className="page">
      <h1>{t('menu.title')}</h1>
      <div className="chips" role="group" aria-label={t('menu.filter')}>
        <button type="button" aria-pressed={!category} onClick={() => setParams({})}>{t('menu.everything')}</button>
        {categories.map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setParams({ category: c })}>{categoryLabel(c)}</button>
        ))}
      </div>
      <div className="grid">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </section>
  )
}
