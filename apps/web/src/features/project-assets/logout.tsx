'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function Logout() {
  const [failed, setFailed] = useState(false);
  return <div>
    <Button visual="secondary" onClick={async () => {
      try {
        const response = await fetch('/api/auth/logout', { method: 'POST' });
        if (response.ok || response.status === 401) return window.location.replace('/login');
      } catch { /* Leave the workspace open so the owner can retry. */ }
      setFailed(true);
    }}>Sign out</Button>
    {failed && <p role="alert">Sign-out failed. Try again.</p>}
  </div>;
}
