// Draws a simple illustrated card for each product into public/products/.
// They stand in until there are real photos: drop a photo in with the same
// name (or change image_url in the API's seed data) to replace one.
import { mkdirSync, writeFileSync } from 'node:fs'

const PRODUCTS = [
  ['baguette', 'Baguette', 'bread'],
  ['pain-maison', 'Pain maison', 'loaf'],
  ['pain-complet', 'Wholemeal loaf', 'loaf'],
  ['croissant', 'Butter croissant', 'croissant'],
  ['pain-au-chocolat', 'Pain au chocolat', 'roll'],
  ['macatia-coco', 'Macatia coco', 'bun'],
  ['napolitaine', 'Napolitaine', 'napolitaine'],
  ['gateau-patate', 'Gâteau patate', 'turnover'],
  ['tarte-banane', 'Banana tart', 'tart'],
  ['gateau-coco', 'Coconut cake', 'cake'],
  ['gateau-chocolat', 'Chocolate celebration cake', 'cake-dark'],
  ['foret-noire', 'Black forest gâteau', 'cake-dark'],
  ['buche-de-noel', 'Bûche de Noël', 'buche'],
]

const CRUST = '#c27a3a'
const DARK = '#7a3e1d'
const SHAPES = {
  bread: `<g transform="rotate(-18 300 210)"><rect x="110" y="170" width="380" height="80" rx="40" fill="${CRUST}"/>
    ${[170, 240, 310, 380].map((x) => `<path d="M${x} 190 l40 40" stroke="${DARK}" stroke-width="10" stroke-linecap="round"/>`).join('')}</g>`,
  loaf: `<path d="M160 270c0-70 60-120 140-120s140 50 140 120z" fill="${CRUST}"/>
    <path d="M230 190l20 40M300 175v45M370 190l-20 40" stroke="${DARK}" stroke-width="10" stroke-linecap="round"/>`,
  croissant: `<path d="M150 250c20-80 90-120 150-120s130 40 150 120c-30-10-60-20-80-15-10-40-40-60-70-60s-60 20-70 60c-20-5-50 5-80 15z" fill="${CRUST}"/>
    <path d="M240 150l20 85M300 135v95M360 150l-20 85" stroke="${DARK}" stroke-width="8" stroke-linecap="round"/>`,
  roll: `<rect x="170" y="160" width="260" height="110" rx="24" fill="${CRUST}"/><rect x="200" y="200" width="200" height="14" rx="7" fill="#3b2116"/>`,
  bun: `<ellipse cx="300" cy="225" rx="130" ry="75" fill="${CRUST}"/><ellipse cx="300" cy="205" rx="70" ry="28" fill="#f6ecd7"/>`,
  napolitaine: `<ellipse cx="300" cy="255" rx="120" ry="30" fill="#e9c48a"/><rect x="180" y="200" width="240" height="55" fill="#e9c48a"/>
    <ellipse cx="300" cy="200" rx="120" ry="30" fill="#f1a7b5"/><rect x="180" y="226" width="240" height="8" fill="#b3263a"/>`,
  turnover: `<path d="M170 260a130 130 0 0 1 260 0z" fill="#d8923f"/><path d="M190 258h220" stroke="${DARK}" stroke-width="8" stroke-dasharray="14 12"/>`,
  tart: `<ellipse cx="300" cy="235" rx="150" ry="55" fill="#e3b06a"/><ellipse cx="300" cy="225" rx="125" ry="40" fill="#f6dc8e"/>
    ${[-70, -25, 20, 65].map((d) => `<ellipse cx="${300 + d}" cy="222" rx="22" ry="12" fill="#e9b84a" stroke="${DARK}" stroke-width="3"/>`).join('')}`,
  cake: `<rect x="190" y="170" width="220" height="100" rx="10" fill="#f6ecd7"/><rect x="190" y="215" width="220" height="10" fill="#e3b06a"/>
    <path d="M190 180q27 20 55 0t55 0 55 0 55 0" fill="none" stroke="#fff" stroke-width="10"/>`,
  'cake-dark': `<rect x="190" y="170" width="220" height="100" rx="10" fill="#4a2a1c"/><rect x="190" y="215" width="220" height="10" fill="#f6ecd7"/>
    ${[230, 300, 370].map((x) => `<circle cx="${x}" cy="160" r="14" fill="#b3263a"/>`).join('')}`,
  buche: `<rect x="150" y="180" width="280" height="90" rx="45" fill="#5a3220"/>
    ${[200, 260, 320, 380].map((x, i) => `<path d="M${x} ${190 + (i % 2) * 8}q20 30 0 70" fill="none" stroke="#3b2116" stroke-width="6" stroke-linecap="round"/>`).join('')}
    <ellipse cx="430" cy="225" rx="28" ry="45" fill="#f6ecd7"/><path d="M430 225m-4 0a4 4 0 1 1 8 0a10 10 0 1 1-18 0a16 16 0 1 1 30 0" fill="none" stroke="#5a3220" stroke-width="5"/>
    <path d="M250 182c-20-25 10-35 20-15c10-20 40-10 20 15z" fill="#2f6b3a"/><circle cx="270" cy="178" r="9" fill="#b3263a"/><circle cx="284" cy="184" r="8" fill="#b3263a"/>
    ${[[180, 200], [330, 190], [360, 240], [220, 250], [300, 215]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}`,
}

mkdirSync('public/products', { recursive: true })
for (const [slug, name, shape] of PRODUCTS) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" role="img" aria-label="${name}">
  <rect width="600" height="400" fill="#f3e6cf"/>
  <circle cx="300" cy="215" r="150" fill="#ead6b3"/>
  ${SHAPES[shape]}
  <text x="300" y="350" text-anchor="middle" font-family="Georgia, serif" font-size="30" fill="#3b2116">${name}</text>
</svg>
`
  writeFileSync(`public/products/${slug}.svg`, svg)
}
console.log(`Wrote ${PRODUCTS.length} placeholders to public/products/`)
