const BASE = import.meta.env.VITE_API_URL ?? ''
const TOKEN_KEY = 'calis.token'
const UNREACHABLE = 'The bakery can’t be reached right now. Please try again in a moment.'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY))

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error ?? 'Something went wrong. Please try again.')
    this.status = status
    this.body = body
  }
}

/** Calls the API and returns the parsed JSON, or throws an ApiError with a message fit to show. */
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${BASE}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, { error: UNREACHABLE })
  }
  const data = await response.json().catch(() => null)
  // An error without our JSON body didn't come from the API itself: the API is
  // down or a proxy couldn't reach it (in development, Vite answers with a bare 500).
  if (!response.ok && !data?.error) throw new ApiError(response.status, { error: UNREACHABLE })
  if (!response.ok) throw new ApiError(response.status, data)
  return data
}
