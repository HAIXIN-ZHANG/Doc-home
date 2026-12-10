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
const card = css({
  display: 'grid',
  minW: '0',
  gap: '3',
  p: '5',
  bg: 'bg.surface',
  rounded: 'row',
  boxShadow: 'surface',
});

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
    void readJson<Checklist>(base, { signal: controller.signal })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setMessage(copy.unavailable);
      });
    return () => controller.abort();
  }, [base]);
  const items = data && !data.locked ? data.items : [];
  const required = items.filter((item) => item.required);
  const remaining = items.filter(
    (item) => item.status === 'sent_back' || (item.required && item.status === 'pending'),
  );
  const covered = required.filter((item) => !['pending', 'sent_back'].includes(item.status)).length;
  const returned = items.some((item) => item.status === 'sent_back');
  const reviewing = items.some((item) => item.status === 'uploaded');
  const resolved = items.some((item) => item.status === 'accepted' || item.status === 'waived');
  const ordered = [...items].sort(
    (a, b) => Number(b.status === 'sent_back') - Number(a.status === 'sent_back'),
  );

  return (
    <main
      className={css({
        maxW: '620px',
        mx: 'auto',
        px: { mobile: '4', tablet: '8' },
        py: '8',
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: '4',
        overflowWrap: 'anywhere',
      })}
    >
      {data ? (
        <>
          <header className={css({ display: 'grid', gap: '2' })}>
            <h1 className={css({ textStyle: 'pageTitle' })}>
              {data.locked ? data.project : data.title}
            </h1>
            <p className={css({ color: 'fg.muted', textStyle: 'small' })}>
              {!data.locked && (
                <span className={css({ display: 'block', mb: '1' })}>{data.project}</span>
              )}
              {copy.requestFrom}
              <strong>{data.owner}</strong>
            </p>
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
              <section role="status" className={css({ display: 'grid', gap: '2', py: '2' })}>
                <h2 className={css({ textStyle: 'heading', color: 'action.primary' })}>
                  {returned
                    ? copy.returned
                    : remaining.length
                      ? copy.remaining(remaining.length)
                      : reviewing
                        ? copy.done
                        : resolved
                          ? copy.accepted
                          : copy.optionalOnly}
                </h2>
                {required.length > 0 && (
                  <>
                    <div aria-hidden="true" className={css({ bg: 'border', rounded: 'full', h: '1.5' })}>
                      <div
                        className={css({ bg: 'action.primary', rounded: 'full', h: 'full' })}
                        style={{ width: (covered / required.length) * 100 + '%' }}
                      />
                    </div>
                    <p className={css({ textStyle: 'small', color: 'fg.muted' })}>
                      {copy.progressLabel(covered, required.length)}
                    </p>
                  </>
                )}
                {!remaining.length && (
                  <p>{reviewing ? copy.note : resolved ? copy.acceptedNote : copy.optionalNote}</p>
                )}
              </section>
              {ordered.map((item) => (
                <section key={item.id} className={card} aria-labelledby={item.id}>
                  <h3 id={item.id} className={css({ textStyle: 'heading' })}>
                    {item.title}
                  </h3>
                  <p className={css({ color: 'fg.muted', textStyle: 'small' })}>
                    {item.required ? copy.required : copy.optional} · {copy.status[item.status]}
                  </p>
                  {item.instructions && <p>{item.instructions}</p>}
                  {item.reason && (
                    <p
                      role="alert"
                      className={css({
                        bg: 'status.warningSoft',
                        color: 'status.warning',
                        p: '3',
                        rounded: 'control',
                      })}
                    >
                      {copy.replace} · {item.reason}
                    </p>
                  )}
                  {!['waived', 'accepted'].includes(item.status) && (
                    <p className={css({ textStyle: 'small', color: 'fg.muted' })}>
                      {copy.rules(
                        item.allowedTypes.map((t) => copy.types[t]).join(', '),
                        item.maxBytes,
                        item.count,
                        item.maxFiles,
                      )}
                    </p>
                  )}
                  {item.count < item.maxFiles && !['waived', 'accepted'].includes(item.status) && (
                    <PublicUpload item={item} base={base} refresh={refresh} />
                  )}
                </section>
              ))}
              <Button visual="secondary" onClick={() => void refresh()}>
                {copy.refresh}
              </Button>
            </>
          )}
        </>
      ) : (
        !message && <p role="status">{copy.loading}</p>
      )}
      {message && <p role="alert">{message}</p>}
    </main>
  );
}
