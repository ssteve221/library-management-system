import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { API_URL, readErrorMessage } from '../api.js';
import { saveSession } from '../auth/session.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus('submitting');
    setError('');

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
        }),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Could not sign you in.'));
      }

      const session = await response.json();
      // Persists the returned JWT and user under localStorage keys "token"/"user".
      saveSession(session);

      const from = location.state?.from;
      const destination =
        typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/';

      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Could not sign you in.');
      setStatus('error');
    }
  }

  return (
    <main className="page auth-page">
      <section className="auth-card" aria-labelledby="login-heading">
        <p className="state__eyebrow">Welcome back</p>
        <h1 id="login-heading">Log in to your account</h1>
        <p className="auth-card__lead">
          Sign in to request books and reserve library spaces.
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <form className="form" onSubmit={handleSubmit}>
          <label className="field" htmlFor="login-email">
            <span>Email</span>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
            />
          </label>

          <label className="field" htmlFor="login-password">
            <span>Password</span>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={form.password}
              onChange={handleChange}
              placeholder="Your password"
            />
          </label>

          <button type="submit" className="button" disabled={status === 'submitting'}>
            {status === 'submitting' ? 'Signing in…' : 'Log in'}
          </button>
        </form>

        <p className="auth-card__footer">
          New here? <Link to="/register" state={location.state}>Create an account</Link>
        </p>

        <p className="auth-card__hint">
          Demo librarian: <code>ada@example.com</code> / <code>password123</code>
        </p>
      </section>
    </main>
  );
}
