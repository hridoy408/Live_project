import React, { useState } from 'react';
import { Briefcase, Lock, Moon, Sun, User, ArrowRight } from 'lucide-react';
import { USERS } from '../data/constants';

export function LoginScreen({ onLogin, theme, onToggleTheme }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    const match = USERS.find((usr) => usr.username === u && usr.password === password);
    if (!match) {
      setError('Invalid username or password. Use one of the demo accounts below.');
      return;
    }
    setError('');
    onLogin(match);
  };

  const quickFill = (user) => {
    setUsername(user.username);
    setPassword(user.password);
    setError('');
  };

  return (
    <div className="login-page">
      <div style={{ position: 'fixed', top: 20, right: 20 }}>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>

      <div className="login-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="brand-mark" style={{ width: 42, height: 42, borderRadius: 12 }}>
            <Briefcase size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: '-0.025em' }}>
              FoundIt
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
              Bus Terminal Lost Property Office
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-field">
            <label className="form-label" htmlFor="login-username">
              Username
            </label>
            <div style={{ position: 'relative' }}>
              <User
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                id="login-username"
                className="input input-lg"
                style={{ paddingLeft: 38 }}
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                id="login-password"
                className="input input-lg"
                style={{ paddingLeft: 38 }}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--red-bg)',
                color: 'var(--red-text)',
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" style={{ marginTop: 4 }}>
            Sign in
            <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10 }}>
            Demo Credentials (click to quick-fill)
          </div>
          <div className="demo-chips">
            {USERS.map((u) => (
              <button
                key={u.id}
                type="button"
                className="demo-chip"
                onClick={() => quickFill(u)}
              >
                <div style={{ fontWeight: 700, fontSize: 13 }}>
                  {u.role === 'admin' ? 'Admin: ' : 'Driver: '}
                  {u.name}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {u.username} / {u.password}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
