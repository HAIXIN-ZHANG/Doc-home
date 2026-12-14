'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { AssetSection } from '@/components/ui/asset-section';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { css } from '../../../styled-system/css';
import { RequestSummary } from './request-summary';
import { muted, row, stack } from './owner-types';
import type { Detail, Draft, Summary } from './owner-types';
import { RequestBuilder } from './request-builder';
import { RequestReview, Share } from './request-review';

async function api<T>(url: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(body),
  });
  if (response.status === 409 && body && typeof body === 'object' && 'action' in body && body.action === 'waive')
    throw new Error('waiver-conflict');
  if (!response.ok) throw new Error(String(response.status));
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

export function Requests({ projectId }: { projectId: string }) {
  const base = '/api/projects/' + projectId + '/requests';
  const client = useQueryClient();
  const queryKey = ['requests', projectId];
  const list = useQuery({
    queryKey,
    queryFn: () => api<Summary[]>(base),
    retry: false,
  });
  const [detail, setDetail] = useState<Detail>();
  const [editing, setEditing] = useState(false);
  const [share, setShare] = useState<{ link: string; code: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const path = '/api/requests/' + detail?.id;
  const draft = detail?.status === 'draft';
  const [checkedAt, setCheckedAt] = useState(0);
  const active = detail && detail.status !== 'revoked' && Date.parse(detail.expiresAt) > checkedAt;

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError(
        e instanceof Error && e.message === '401'
          ? 'Sign in again to continue.'
          : e instanceof Error && e.message === 'waiver-conflict'
            ? 'Refresh the request and review pending files before waiving this item.'
            : 'Could not confirm this operation. Refresh the request before trying again.',
      );
    } finally {
      setCheckedAt(Date.now());
      setBusy(false);
    }
  }

  function close(revoked = false) {
    // Show the last confirmed decision while the list refresh is in flight.
    if (detail) {
      const { id, title, status, expiresAt, total, accepted, waived, outstanding, awaitingReview, optionalPending } =
        detail;
      const summary: Summary = {
        id,
        title,
        expiresAt,
        total,
        accepted,
        waived,
        outstanding,
        awaitingReview,
        optionalPending,
        status: revoked ? 'revoked' : status,
      };
      client.setQueryData<Summary[]>(queryKey, (rows) => {
        if (!rows) return rows;
        return rows.some((row) => row.id === id)
          ? rows.map((row) => (row.id === id ? summary : row))
          : [summary, ...rows];
      });
    }
    setEditing(false);
    setDetail(undefined);
    setShare(undefined);
    setError('');
    void list.refetch();
  }

  async function save(input: Draft) {
    const { id } = await api<{ id: string }>(
      detail ? base + '/' + detail.id : base,
      input,
      detail ? 'PATCH' : 'POST',
    );
    setEditing(false);
    setDetail(undefined);
    void list.refetch();
    setDetail(await api<Detail>('/api/requests/' + id));
  }

  return (
    <AssetSection
      headingId="requests-heading"
      title="Requests"
      count={list.data?.length ?? 0}
      description="Collect files by private link and review submissions here."
      action={
        editing || detail ? (
          <Button disabled={busy} visual="secondary" onClick={() => close()}>
            All requests
          </Button>
        ) : (
          <Button
            disabled={busy}
            onClick={() => {
              setError('');
              setEditing(true);
            }}
          >
            + New request
          </Button>
        )
      }
    >
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={busy} className={stack}>
        {editing ? (
          <RequestBuilder draft={detail} save={(input) => void run(() => save(input))} />
        ) : detail ? (
          <>
            <div
              className={css({
                display: 'flex',
                justifyContent: 'space-between',
                gap: '4',
                flexWrap: 'wrap',
                alignItems: 'center',
              })}
            >
              <RequestSummary request={detail} detail />
              <div className={row}>
                <Button
                  visual="secondary"
                  onClick={() => void run(async () => setDetail(await api<Detail>(path)))}
                >
                  Refresh request
                </Button>
                {draft && (
                  <Button visual="secondary" onClick={() => setEditing(true)}>
                    Edit draft
                  </Button>
                )}
              </div>
            </div>
            {detail.status !== 'revoked' && (
              <details
                key={detail.status + String(!!share)}
                open={draft}
                className={css({ borderBlockWidth: '1px', borderColor: 'border', py: '3' })}
              >
                <summary
                  className={css({
                    cursor: 'pointer',
                    color: 'action.primary',
                    textStyle: 'label',
                    py: '1',
                  })}
                >
                  {draft ? 'Share this checklist' : 'Manage link'}
                  {detail.hasCode && ' · Code protected'}
                </summary>
                <div
                  className={css({
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'end',
                    gap: '3',
                    pt: '3',
                  })}
                >
                  {active && (
                    <form
                      className={css({ display: 'flex', alignItems: 'end', flexWrap: 'wrap', gap: '3' })}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const code = String(new FormData(e.currentTarget).get('code'));
                        if (
                          !draft &&
                          !window.confirm(
                            'Replace the old link and code? The old link will stop working.',
                          )
                        )
                          return;
                        void run(async () => {
                          const result = await api<{ path: string }>(
                            path + '/send',
                            code ? { code } : {},
                          );
                          setShare({ link: new URL(result.path, window.location.origin).href, code });
                          setDetail(await api<Detail>(path));
                        });
                      }}
                    >
                      <label>
                        Optional six-digit code
                        <TextInput
                          name="code"
                          inputMode="numeric"
                          pattern="[0-9]{6}"
                          maxLength={6}
                          autoComplete="off"
                        />
                      </label>
                      <Button type="submit" visual={draft ? 'primary' : 'secondary'}>
                        {draft ? 'Create link' : 'Replace link'}
                      </Button>
                    </form>
                  )}
                  {!draft && (
                    <Button
                      visual="danger"
                      onClick={() => {
                        if (window.confirm('Revoke this request permanently?'))
                          void run(async () => {
                            await api(path + '/revoke', {});
                            close(true);
                          });
                      }}
                    >
                      Revoke request
                    </Button>
                  )}
                </div>
              </details>
            )}
            {share && <Share title={detail.title} {...share} />}
            <RequestReview
              detail={detail}
              active={!draft}
              decide={(item, decision) =>
                void run(async () =>
                  setDetail(await api<Detail>(path + '/items/' + item + '/review', decision)),
                )
              }
            />
          </>
        ) : (
          <>
            {list.isPending && <p>Loading requests…</p>}
            {list.isError && (
              <Button visual="secondary" onClick={() => void list.refetch()}>
                Retry loading requests
              </Button>
            )}
            {list.data?.length === 0 && (
              <p className={muted}>No requests yet. Create a checklist to get started.</p>
            )}
            {list.data?.slice().sort((a, b) =>
              Number(b.status !== 'revoked' && b.awaitingReview > 0) -
              Number(a.status !== 'revoked' && a.awaitingReview > 0)
            ).map((request) => (
              <button
                key={request.id}
                type="button"
                aria-label={request.title}
                className={css({
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '3',
                  textAlign: 'left',
                  py: '4',
                  px: '3',
                  borderTopWidth: '1px',
                  borderColor: 'border',
                  cursor: 'pointer',
                  _hover: { bg: 'bg.canvas' },
                  _focusVisible: { outline: '2px solid', outlineColor: 'focus.ring' },
                })}
                onClick={() =>
                  void run(async () => setDetail(await api<Detail>('/api/requests/' + request.id)))
                }
              >
                <RequestSummary request={request} />
                <span aria-hidden="true" className={css({ color: 'action.primary', fontSize: 'xl' })}>
                  ›
                </span>
              </button>
            ))}
          </>
        )}
      </fieldset>
    </AssetSection>
  );
}
