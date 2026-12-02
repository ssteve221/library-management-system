import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { API_URL, readErrorMessage } from '../api.js';
import { saveSession } from '../auth/session.js';

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Your password must be at least 8 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setStatus('submitting');

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        }),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Could not create your account.'));
      }

      const session = await response.json();
      // Persists the returned JWT and user under localStorage keys "token"/"user".
      saveSession(session);

      const from = location.state?.from;
      const destination =
        typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/';

      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Could not create your account.');
      setStatus('error');
    }
  }

  return (
    <main className="page auth-page">
      <section className="auth-card" aria-labelledby="register-heading">
        <p className="state__eyebrow">Join the library</p>
        <h1 id="register-heading">Create your account</h1>
        <p className="auth-card__lead">
          A free account lets you build a reading list and book spaces.
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <form className="form" onSubmit={handleSubmit}>
          <label className="field" htmlFor="register-name">
            <span>Full name</span>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={form.name}
              onChange={handleChange}
              placeholder="Ada Lovelace"
            />
          </label>

          <label className="field" htmlFor="register-email">
            <span>Email</span>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
            />
          </label>

          <label className="field" htmlFor="register-password">
            <span>Password</span>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={form.password}
              onChange={handleChange}
              placeholder="At least 8 characters"
            />
          </label>

          <label className="field" htmlFor="register-confirm-password">
            <span>Confirm password</span>
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Repeat your password"
            />
          </label>

          <button type="submit" className="button" disabled={status === 'submitting'}>
            {status === 'submitting' ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-card__footer">
          Already have an account? <Link to="/login" state={location.state}>Log in</Link>
        </p>
      </section>
    </main>
  );
}
