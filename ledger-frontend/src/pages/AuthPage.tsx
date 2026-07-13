import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login, register } from '../api/auth'
import { errorMessage, fieldErrorsOf } from '../api/client'
import { useAuth } from '../auth/AuthContext'

const STEPS = [
  { number: '01', title: 'Capture', copy: 'Write it down before it slips away.' },
  { number: '02', title: 'Arrange', copy: 'Dates, priorities, a sense of order.' },
  { number: '03', title: 'Finish', copy: 'Check it off. Feel the difference.' },
]

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Set by the register flow, which sends you here to sign in with the new account.
  const registeredEmail = (location.state as { registeredEmail?: string } | null)?.registeredEmail

  const [email, setEmail] = useState(registeredEmail ?? '')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState<string | null>(
    registeredEmail ? 'Account created. Sign in to continue.' : null,
  )
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [submitting, setSubmitting] = useState(false)

  const isLogin = mode === 'login'

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setFieldErrors({})

    const clientErrors: Record<string, string[]> = {}
    if (!email.trim()) clientErrors.email = ['Email is required.']
    if (!password) clientErrors.password = ['Password is required.']
    else if (!isLogin && password.length < 8) clientErrors.password = ['Use at least 8 characters.']
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      return
    }

    setSubmitting(true)
    try {
      if (isLogin) {
        const auth = await login(email, password)
        signIn(auth.token, auth.email)
        navigate('/', { replace: true })
      } else {
        // Registering does not sign you in: land on the login form with the
        // new address prefilled so the credentials get used at least once.
        const auth = await register(email, password)
        navigate('/login', { replace: true, state: { registeredEmail: auth.email } })
      }
    } catch (err) {
      // Field-level messages render under the inputs; the banner is for everything else
      // (wrong credentials, duplicate email, network) so errors never show twice.
      const fields = fieldErrorsOf(err)
      setFieldErrors(fields)
      setError(Object.keys(fields).length > 0 ? null : errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-layout">
      <aside className="auth-aside">
        <div className="auth-aside-inner">
          <span className="wordmark wordmark-on-dark">
            Ledger<span className="wordmark-dot">.</span>
          </span>

          <div>
            <h1 className="auth-headline">
              The day,
              <br />
              <em>in order.</em>
            </h1>
            <p className="auth-subcopy">
              A quiet place for the work that matters - capture it, shape it, see it through.
            </p>
          </div>

          <ol className="auth-steps">
            {STEPS.map((step) => (
              <li key={step.number}>
                <span className="step-number">{step.number}</span>
                <div>
                  <span className="step-title">{step.title}</span>
                  <span className="step-copy">{step.copy}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </aside>

      <main className="auth-main">
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <h2 className="auth-form-title">{isLogin ? 'Welcome back.' : 'Start your ledger.'}</h2>
          <p className="auth-form-sub">
            {isLogin ? 'Sign in to pick up where you left off.' : 'One account, every task in its place.'}
          </p>

          {notice && (
            <div className="banner banner-success" role="status">
              {notice}
            </div>
          )}

          {error && (
            <div className="banner banner-error" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              autoFocus={!registeredEmail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            {fieldErrors.email && <p className="field-error">{fieldErrors.email[0]}</p>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              required
              autoFocus={Boolean(registeredEmail)}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isLogin ? 'Your password' : 'At least 8 characters'}
            />
            {fieldErrors.password && <p className="field-error">{fieldErrors.password[0]}</p>}
          </div>

          <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
            {submitting ? 'One moment…' : isLogin ? 'Sign in' : 'Create account'}
          </button>

          <p className="auth-switch">
            {isLogin ? (
              <>
                New here? <Link to="/register">Create an account</Link>
              </>
            ) : (
              <>
                Already have an account? <Link to="/login">Sign in</Link>
              </>
            )}
          </p>
        </form>
      </main>
    </div>
  )
}
