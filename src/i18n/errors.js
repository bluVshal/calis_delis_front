import { productName } from './catalog.js'
import i18n from './index.js'

// The API's error messages are English sentences meant to be shown as they are.
// They are matched here so they can be shown in French too; an unknown message
// is shown in English rather than replaced with something vaguer.
const EXACT = {
  'The bakery can’t be reached right now. Please try again in a moment.': 'errors.unreachable',
  'Something went wrong. Please try again.': 'errors.generic',
  'Products are unavailable right now. Please try again in a moment.': 'errors.productsUnavailable',
  'Something went wrong.': 'common.somethingWrong',
  'We couldn’t find that item.': 'errors.api.notFoundItem',
  'We couldn’t find that order.': 'errors.api.notFoundOrder',
  'Not found.': 'errors.api.notFound',
  'Something went wrong on our side. Please try again.': 'errors.api.server',
  'Please sign in with a demo account.': 'errors.api.signIn',
  'Your demo session has ended. Please sign in again.': 'errors.api.sessionEnded',
  'This page is for the demo manager.': 'errors.api.managerOnly',
  'Your basket is empty.': 'errors.api.emptyBasket',
  'Unknown product in your basket.': 'errors.api.unknownProduct',
  'Quantities must be whole numbers above zero.': 'errors.api.wholeNumbers',
  'Please choose a pickup time.': 'errors.api.chooseTime',
  'Something in your basket is no longer on the menu.': 'errors.api.offMenu',
  'This item is no longer on the menu.': 'errors.api.itemOffMenu',
  'That pickup time is too soon for the kitchen. Please choose a later one.': 'errors.api.tooSoon',
  'That pickup time has just filled up. Please choose another.': 'errors.api.slotFull',
  'Your first order was already saved. Please check it before placing another.': 'errors.api.alreadySaved',
  'Payment could not be started. Please try again.': 'errors.api.paymentFailed',
}

const PATTERNS = [
  [/^A pre-order can hold up to (\d+) different items\.$/, 'errors.api.maxLines', (m) => ({ count: +m[1] })],
  [/^For more than (\d+) of one item, please call the bakery\.$/, 'errors.api.maxQuantity', (m) => ({ count: +m[1] })],
  [/^Your basket has an item that needs (\d+) days' notice\. Please choose a later pickup\.$/, 'errors.api.leadDays', (m) => ({ count: +m[1] })],
  [/^(.+) is sold out for that day\.$/, 'errors.api.soldOut', (m) => ({ name: productName(m[1]) })],
  [/^Only (\d+) (.+) left for that day\.$/, 'errors.api.onlyLeft', (m) => ({ count: +m[1], name: productName(m[2]) })],
]

function localizeSentence(sentence) {
  if (EXACT[sentence]) return i18n.t(EXACT[sentence])
  for (const [pattern, key, values] of PATTERNS) {
    const match = sentence.match(pattern)
    if (match) return i18n.t(key, values(match))
  }
  return sentence
}

/** An error message, in the current language when it is one we know. */
export function localizeError(message) {
  if (!message || i18n.resolvedLanguage === 'en') return message
  if (EXACT[message]) return i18n.t(EXACT[message])
  // Stock problems arrive as several sentences joined by spaces.
  return message.split(/(?<=\.) (?=[A-Z])/).map(localizeSentence).join(' ')
}
