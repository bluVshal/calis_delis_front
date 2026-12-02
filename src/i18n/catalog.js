import i18n from './index.js'

// The API serves the menu in English. French names and descriptions live here,
// keyed by slug, so the menu can be translated without changing the database.
// Anything missing falls back to the API's English text.
const FR_PRODUCTS = {
  'baguette': { en: 'Baguette', name: 'Baguette', description: 'Croûte longue et craquante, mie alvéolée. Cuite à l’aube.' },
  'pain-maison': { en: 'Pain maison', name: 'Pain maison', description: 'Le pain rond de tous les jours, moelleux à l’intérieur, pour le beurre et une tasse de thé.' },
  'pain-complet': { en: 'Wholemeal loaf', name: 'Pain complet', description: 'Farine complète et longue pousse pendant la nuit. Se garde bien trois jours.' },
  'croissant': { en: 'Butter croissant', name: 'Croissant au beurre', description: 'Feuilleté à la main au beurre français. Croustillant dehors, tendre dedans.' },
  'pain-au-chocolat': { en: 'Pain au chocolat', name: 'Pain au chocolat', description: 'Pâte à croissant roulée autour de deux barres de chocolat noir.' },
  'macatia-coco': { en: 'Macatia coco', name: 'Macatia coco', description: 'Petit pain sucré et moelleux fourré à la noix de coco râpée, un classique mauricien.' },
  'napolitaine': { en: 'Napolitaine', name: 'Napolitaine', description: 'Deux sablés ronds garnis de confiture, sous un glaçage fondant rose.' },
  'gateau-patate': { en: 'Gâteau patate', name: 'Gâteau patate', description: 'Pâte à la patate douce fourrée coco et cardamome, frite et dorée.' },
  'tarte-banane': { en: 'Banana tart', name: 'Tarte à la banane', description: 'Banane caramélisée sur crème pâtissière à la vanille, dans une pâte croustillante.' },
  'gateau-coco': { en: 'Coconut cake', name: 'Gâteau coco', description: 'Génoise entière à la noix de coco pour 8 personnes. Deux jours de préavis.' },
  'gateau-chocolat': { en: 'Chocolate celebration cake', name: 'Gâteau de fête au chocolat', description: 'Trois couches de génoise au chocolat noir et de ganache, pour 12 personnes. Deux jours de préavis.' },
  'foret-noire': { en: 'Black forest gâteau', name: 'Forêt-noire', description: 'Génoise au chocolat, cerises et crème fouettée, pour 10 personnes. Deux jours de préavis.' },
  'buche-de-noel': { en: 'Bûche de Noël', name: 'Bûche de Noël', description: 'Génoise au chocolat roulée autour d’une crème de marrons, décorée comme une bûche. Pour 8 personnes. Deux jours de préavis.' },
}

const FR_CATEGORIES = { Bread: 'Pains', Viennoiserie: 'Viennoiseries', Pastries: 'Pâtisseries', Cakes: 'Gâteaux' }

// Some API responses (orders, manager tables) carry only the English name.
const FR_BY_ENGLISH_NAME = new Map(Object.values(FR_PRODUCTS).map((p) => [p.en, p.name]))

const isFrench = () => i18n.resolvedLanguage === 'fr'

/** A product's name and description in the current language. */
export function productText(product) {
  const fr = isFrench() && FR_PRODUCTS[product.slug]
  return { name: fr?.name ?? product.name, description: fr?.description ?? product.description }
}

/** A product name given only in English, as the API sends it in orders. */
export const productName = (englishName) => (isFrench() && FR_BY_ENGLISH_NAME.get(englishName)) || englishName

/** A category label; the English value stays the filter's identifier in the URL. */
export const categoryLabel = (category) => (isFrench() && FR_CATEGORIES[category]) || category
