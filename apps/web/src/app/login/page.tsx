'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { css } from '../../../styled-system/css';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <main className={css({ maxW: '440px', mx: 'auto', px: '5', pt: '16' })}>
      <form className={css({ bg: 'bg.surface', rounded: 'row', boxShadow: 'surface', p: '6', display: 'grid', gap: '4' })}
        onSubmit={async event => {
          event.preventDefault();
          const credentials = Object.fromEntries(new FormData(event.currentTarget));
          setBusy(true);
          setError('');
          try {
            const response = await fetch('/api/auth/login', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials),
            });
            if (response.ok) return window.location.replace('/');
            setError(response.status === 429 ? 'Too many attempts. Try again in a minute.' :
              response.status === 401 ? 'Check your email and password.' : 'Sign-in failed. Try again.');
          } catch {
            setError('Check your connection and try again.');
          } finally {
            setBusy(false);
          }
        }}>
        <h1 className={css({ textStyle: 'pageTitle' })}>Sign in to DocHome</h1>
        <label htmlFor="email">Email</label>
        <TextInput id="email" name="email" autoComplete="username" type="email" required />
        <label htmlFor="password">Password</label>
        <TextInput id="password" name="password" autoComplete="current-password" type="password" required />
        {error && <p role="alert" className={css({ color: 'status.danger' })}>{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
    </main>
  );
}
