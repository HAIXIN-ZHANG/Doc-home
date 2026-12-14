'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { ChecklistItem } from '@/features/collections/checklist-item';
import { ChecklistHeader, finePrint } from '@/features/collections/checklist-header';
import { copy } from '@/features/collections/copy';
import { readJson } from '@/features/collections/public-upload';
import type { PublicItem } from '@/features/collections/public-upload';
import { css } from '../../../../styled-system/css';

type Checklist = { owner: string; project: string } & (
  { locked: true } | { locked: false; expiresAt: string; title: string; items: PublicItem[] }
);
const card = css({
  display: 'grid',
  minW: '0',
  gap: '3',
  p: '5',
  bg: 'client.surface',
  rounded: '16px',
  borderWidth: '1px',
  borderColor: 'client.divider',
});

export default function ChecklistPage() {
  const { token } = useParams<{ token: string }>();
  return <Checklist key={token} token={token} />;
}

function Checklist({ token }: { token: string }) {
  const base = '/api/public/' + encodeURIComponent(token);
  const [data, setData] = useState<Checklist>();
  const [message, setMessage] = useState('');
  const refresh = useCallback(
    async (notice = '', requestExpired = false) => {
      // The receipt remains readable after expiry, but the checklist no longer does.
      if (requestExpired) {
        setData(undefined);
        setMessage(notice);
        return;
      }
      try {
        setData(await readJson<Checklist>(base));
        setMessage(notice);
      } catch {
        setData(undefined);
        setMessage(notice === copy.closed ? notice : copy.unavailable);
      }
    },
    [base],
  );
  useEffect(() => {
    const controller = new AbortController();
    void readJson<Checklist>(base, { signal: controller.signal })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setMessage(copy.unavailable);
      });
    return () => controller.abort();
  }, [base]);
  const items = data && !data.locked ? data.items : [];
  const ordered = [...items].sort(
    (a, b) => Number(b.status === 'sent_back') - Number(a.status === 'sent_back'),
  );

  return (
    <main
      className={css({
        minH: '100dvh',
        bg: 'client.paper',
        color: 'client.ink',
        fontSize: '1rem',
        lineHeight: '1.4375rem',
        overflowWrap: 'anywhere',
        '& .button': {
          rounded: 'full',
          w: 'full',
          minH: '12',
          fontSize: '1rem',
          fontWeight: 'semibold',
          boxShadow: 'none',
          bg: 'client.ink',
          color: 'white',
          borderColor: 'client.ink',
          _hover: { bg: '#204969' },
          _disabled: { bg: 'client.track', color: 'client.muted', borderColor: 'client.divider' },
        },
        '& .button--visual_secondary': {
          bg: 'transparent',
          color: 'client.ink',
          borderColor: 'client.divider',
          _hover: { bg: 'client.track' },
        },
      })}
    >
      <div
        className={css({
          minH: '100dvh',
          maxW: '560px',
          mx: 'auto',
          px: '5',
          pt: '8',
          pb: '5',
          display: 'flex',
          flexDirection: 'column',
          gap: '5',
        })}
      >
        {message && <p role="alert">{message}</p>}
        {data ? (
          <>
            <header className={css({ display: 'grid', gap: '5' })}>
              <div
                className={css({
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: '3',
                  flexWrap: 'wrap',
                })}
              >
                <p className={css({ fontFamily: 'editorial', fontSize: '1.1875rem', fontWeight: 'medium' })}>
                  {data.project}
                </p>
                {!data.locked && (
                  <h1
                    className={css({
                      fontSize: '0.6875rem',
                      fontWeight: 'semibold',
                      lineHeight: '1rem',
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      color: 'client.accent',
                    })}
                  >
                    {data.title}
                  </h1>
                )}
              </div>
              <div className={css({ display: 'grid', gap: '1' })}>
                <p className={finePrint}>
                  {copy.requestFrom}
                  <span>{data.owner}</span>
                </p>
                {data.locked ? (
                  <h1 className={css({ fontFamily: 'editorial', fontSize: '1.75rem', lineHeight: '2rem' })}>
                    Open checklist
                  </h1>
                ) : (
                  <ChecklistHeader items={items} />
                )}
              </div>
            </header>
            {data.locked ? (
              <form
                className={card}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const code = new FormData(e.currentTarget).get('code');
                  try {
                    const res = await fetch(base + '/unlock', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ code }),
                    });
                    if (!res.ok) return setMessage(res.status === 429 ? copy.limited : copy.invalid);
                    await refresh();
                  } catch {
                    setMessage(copy.unavailable);
                  }
                }}
              >
                <label htmlFor="code">{copy.code}</label>
                <TextInput
                  id="code"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  required
                />
                <Button type="submit">{copy.unlock}</Button>
              </form>
            ) : (
              <>
                {ordered.map((item) => (
                  <ChecklistItem
                    key={item.id}
                    item={item}
                    base={base}
                    refresh={refresh}
                    single={items.length === 1}
                    owner={data.owner}
                  />
                ))}
                <div
                  className={css({
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '2',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    mt: '-3',
                  })}
                >
                  <p className={finePrint}>
                    {copy.due}
                    <time dateTime={data.expiresAt}>
                      {new Date(data.expiresAt).toLocaleString('en-AU', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </time>
                  </p>
                  <button
                    type="button"
                    className={css({
                      cursor: 'pointer',
                      textStyle: 'small',
                      minH: '11',
                      textDecoration: 'underline',
                      textUnderlineOffset: '3px',
                    })}
                    onClick={() => void refresh()}
                  >
                    {copy.refresh}
                  </button>
                </div>
              </>
            )}
          </>
        ) : (
          !message && <p role="status">{copy.loading}</p>
        )}
        <footer
          className={css({
            mt: 'auto',
            pt: '4',
            textAlign: 'center',
            color: 'client.muted',
            textStyle: 'small',
          })}
        >
          Shared with DocHome
        </footer>
      </div>
    </main>
  );
}
