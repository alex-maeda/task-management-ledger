const TOKEN_KEY = 'ledger.token'
const EMAIL_KEY = 'ledger.email'

/** Fired when the API rejects our stored token, so the app can sign the user out. */
export const AUTH_EXPIRED_EVENT = 'ledger:auth-expired'

export const authStorage = {
  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY)
  },
  get email(): string | null {
    return localStorage.getItem(EMAIL_KEY)
  },
  save(token: string, email: string) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(EMAIL_KEY, email)
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EMAIL_KEY)
  },
}

interface ProblemDetails {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

export class ApiError extends Error {
  readonly status: number
  /** Validation errors keyed by camelCase field name, as returned by ASP.NET Core. */
  readonly fieldErrors: Record<string, string[]>

  constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/** Message to show a user for any thrown error; ApiError carries the server's wording. */
export function errorMessage(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
}

export function fieldErrorsOf(err: unknown): Record<string, string[]> {
  return err instanceof ApiError ? err.fieldErrors : {}
}

/** ASP.NET reports body errors as "Title" or "$.dueDate"; normalize both to "title" / "dueDate". */
function normalizeFieldKey(key: string): string {
  const cleaned = key.replace(/^\$\./, '')
  return cleaned.length > 0 ? cleaned[0].toLowerCase() + cleaned.slice(1) : cleaned
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = authStorage.token
  const headers: Record<string, string> = {}
  if (init.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers['Authorization'] = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the API running?')
  }

  if (!response.ok) {
    let problem: ProblemDetails | null = null
    try {
      problem = (await response.json()) as ProblemDetails
    } catch {
      // Non-JSON error body; fall through to the generic message.
    }

    if (response.status === 401 && token) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }

    const fieldErrors: Record<string, string[]> = {}
    for (const [key, messages] of Object.entries(problem?.errors ?? {})) {
      fieldErrors[normalizeFieldKey(key)] = messages
    }

    const message =
      problem?.title && problem.title !== 'One or more validation errors occurred.'
        ? problem.title
        : Object.values(fieldErrors)[0]?.[0] ?? problem?.title ?? `Something went wrong (HTTP ${response.status}).`
    throw new ApiError(response.status, message, fieldErrors)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
