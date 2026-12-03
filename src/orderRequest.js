// The id of the order being placed. It stays the same until the API answers for
// certain, even across a reload, so trying again can't create a second order.
const KEY = 'calis.orderRequest'

export function orderRequestId() {
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(KEY, id)
  }
  return id
}

export const endOrderRequest = () => localStorage.removeItem(KEY)
