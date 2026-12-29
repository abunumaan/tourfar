
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const API =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:4000/api/v1';

export default function Home() {
  const router = useRouter();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Login failed. Check your credentials.'
        );
      }

      if (!data.accessToken || !data.user?.role) {
        throw new Error('The server returned an incomplete login response.');
      }

      // Maintain compatibility with existing IQA modules.
      localStorage.setItem('iqa_token', data.accessToken);
      localStorage.setItem('iqa_access_token', data.accessToken);

      const role = data.user.role;

      if (
        ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'EXAM_OFFICER', 'TEACHER']
          .includes(role)
      ) {
        router.replace('/admin');
      } else if (role === 'STUDENT') {
        router.replace('/student');
      } else {
        localStorage.removeItem('iqa_token');
        localStorage.removeItem('iqa_access_token');
        throw new Error('Your account has an unrecognised role.');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to sign in.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="shell">
      <header className="header">
        <div className="brand-mark">IQA</div>

        <div>
          <strong>INTELLIGENCE QUOTIENT ACADEMY</strong>
          <small>Hybrid CBT Examination Platform</small>
        </div>

        <span className="status">Secure access</span>
      </header>

      <section
        className="hero"
        style={{ maxWidth: 480, margin: '65px auto' }}
      >
        <p className="eyebrow">WELCOME TO IQA CBT</p>

        <h1 style={{ fontSize: 38 }}>Sign in</h1>

        <p>
          Enter your account details to access your examination
          portal.
        </p>

        <form
          onSubmit={handleLogin}
          className="panel"
          style={{ marginTop: 28 }}
        >
          <label htmlFor="username">Username</label>

          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
            style={{
              width: '100%',
              padding: 13,
              margin: '8px 0 20px',
              border: '1px solid #cbd9cf',
              borderRadius: 8,
            }}
          />

          <label htmlFor="password">Password</label>

          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            style={{
              width: '100%',
              padding: 13,
              margin: '8px 0 20px',
              border: '1px solid #cbd9cf',
              borderRadius: 8,
            }}
          />

          {error && (
            <p
              role="alert"
              style={{ color: '#b42318', marginBottom: 15 }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: 14,
              fontSize: 16,
            }}
          >
            {loading ? 'Signing in...' : 'Sign in securely'}
          </button>
        </form>
      </section>

      <footer>
        INTELLIGENCE QUOTIENT ACADEMY · IQA CBT
      </footer>
    </main>
  );
}
