'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { copy } from '@/features/collections/copy';
import { PublicUpload, readJson } from '@/features/collections/public-upload';
import type { PublicItem } from '@/features/collections/public-upload';
import { css } from '../../../../styled-system/css';

type Checklist = { owner: string; project: string } & (
  { locked: true } | { locked: false; title: string; items: PublicItem[] }
);
const card = css({ display: 'grid', minW: '0', gap: '3', p: '5', bg: 'bg.surface', rounded: 'row', boxShadow: 'surface' });

export default function ChecklistPage() {
  const { token } = useParams<{ token: string }>();
  return <Checklist key={token} token={token} />;
}

function Checklist({ token }: { token: string }) {
  const base = '/api/public/' + encodeURIComponent(token);
  const [data, setData] = useState<Checklist>();
  const [message, setMessage] = useState('');
  const refresh = useCallback(async () => {
    try {
      setData(await readJson<Checklist>(base));
      setMessage('');
    } catch {
      setData(undefined);
      setMessage(copy.unavailable);
    }
  }, [base]);
  useEffect(() => {
    const controller = new AbortController();
    void readJson<Checklist>(base, { signal: controller.signal }).then(setData).catch(() => {
      if (!controller.signal.aborted) setMessage(copy.unavailable);
    });
    return () => controller.abort();
  }, [base]);
  const done = data && !data.locked && data.items.every(item =>
    item.status !== 'sent_back' && (!item.required || item.status !== 'pending'));

  return <main className={css({ maxW: '620px', mx: 'auto', px: { mobile: '4', tablet: '8' }, py: '8',
    display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '4', overflowWrap: 'anywhere' })}>
    {data ? <>
      <header>
        <p className={css({ color: 'action.primary', fontWeight: 'semibold' })}>{data.owner}</p>
        <h1 className={css({ textStyle: 'pageTitle', mt: '2' })}>{data.project}</h1>
      </header>
      {data.locked ? <form className={card} onSubmit={async e => {
        e.preventDefault();
        const code = new FormData(e.currentTarget).get('code');
        try {
          const res = await fetch(base + '/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code }) });
          if (!res.ok) return setMessage(res.status === 429 ? copy.limited : copy.invalid);
          await refresh();
        } catch { setMessage(copy.unavailable); }
      }}>
        <label htmlFor="code">{copy.code}</label>
        <TextInput id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required />
        <Button type="submit">{copy.unlock}</Button>
      </form> : <>
        <h2 className={css({ textStyle: 'heading' })}>{data.title}</h2>
        {done && <section className={css({ p: '4', bg: 'bg.accentSubtle', rounded: 'row' })} role="status">
          <h3 className={css({ textStyle: 'heading' })}>{copy.done}</h3>{copy.note}
        </section>}
        {data.items.map(item => <section key={item.id} className={card} aria-labelledby={item.id}>
          <h3 id={item.id} className={css({ textStyle: 'heading' })}>{item.title}</h3>
          <p>{item.required ? copy.required : copy.optional} · {copy.status[item.status]}</p>
          {item.instructions && <p>{item.instructions}</p>}
          {item.reason && <p role="alert" className={css({ bg: 'status.warningSoft', color: 'status.warning', p: '3', rounded: 'control' })}>
            {copy.replace} · {item.reason}</p>}
          <p className={css({ textStyle: 'small', color: 'fg.muted' })}>
            {copy.rules(item.allowedTypes.map(t => copy.types[t]).join(', '), item.maxBytes, item.count, item.maxFiles)}
          </p>
          {item.count < item.maxFiles && !['waived','accepted'].includes(item.status) &&
            <PublicUpload item={item} base={base} refresh={refresh} />}
        </section>)}
        <Button visual="secondary" onClick={() => void refresh()}>{copy.refresh}</Button>
      </>}
    </> : !message && <p role="status">{copy.loading}</p>}
    {message && <p role="alert">{message}</p>}
  </main>;
}
