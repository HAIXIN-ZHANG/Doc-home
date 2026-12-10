'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { AssetSection } from '@/components/ui/asset-section';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { heading, muted, panel, row, stack } from './owner-types';
import type { Detail, Draft, Summary } from './owner-types';
import { RequestBuilder } from './request-builder';
import { RequestReview, Share } from './request-review';

async function api<T>(url: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const response = await fetch(url, { method, cache: 'no-store', signal: AbortSignal.timeout(15000),
    headers: body ? { 'Content-Type': 'application/json' } : {}, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(String(response.status));
  return response.status === 204 ? undefined as T : await response.json() as T;
}

export function Requests({ projectId }: { projectId: string }) {
  const base = '/api/projects/' + projectId + '/requests';
  const list = useQuery({ queryKey: ['requests', projectId], queryFn: () => api<Summary[]>(base), retry: false });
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
    try { await work(); }
    catch (e) {
      setError(e instanceof Error && e.message === '401' ? 'Sign in again to continue.' :
        'Could not confirm this operation. Refresh the request before trying again.');
    } finally { setCheckedAt(Date.now()); setBusy(false); }
  }

  function close() {
    setEditing(false);
    setDetail(undefined);
    setShare(undefined);
    setError('');
    void list.refetch();
  }

  async function save(input: Draft) {
    const { id } = await api<{ id: string }>(detail ? base + '/' + detail.id : base, input, detail ? 'PATCH' : 'POST');
    setEditing(false);
    setDetail(undefined);
    void list.refetch();
    setDetail(await api<Detail>('/api/requests/' + id));
  }

  return <AssetSection headingId="requests-heading" title="Requests" count={list.data?.length ?? 0}
    description="Collect files with a private checklist and review each submission."
    action={editing || detail ? <Button disabled={busy} visual="secondary" onClick={close}>All requests</Button>
      : <Button disabled={busy} onClick={() => { setError(''); setEditing(true); }}>+ New request</Button>}>
    {error && <p role="alert">{error}</p>}
    <fieldset disabled={busy} className={stack}>
      {editing ? <RequestBuilder draft={detail} save={input => void run(() => save(input))} />
        : detail ? <>
          <h3 className={heading}>{detail.title} · {detail.status}</h3>
          <p className={muted}>{detail.accepted} of {detail.total} accepted · Expires {new Date(detail.expiresAt).toLocaleDateString()}
            {detail.hasCode && ' · Code protected'}</p>
          <div className={row}>
            <Button visual="secondary" onClick={() => void run(async () => setDetail(await api<Detail>(path)))}>Refresh request</Button>
            {draft && <Button visual="secondary" onClick={() => setEditing(true)}>Edit draft</Button>}
            {!draft && detail.status !== 'revoked' && <Button visual="secondary" onClick={() => {
              if (window.confirm('Revoke this request permanently?')) void run(async () => {
                await api(path + '/revoke', {});
                close();
              });
            }}>Revoke request</Button>}
          </div>
          {active && !share && <form className={panel} onSubmit={e => {
            e.preventDefault();
            const code = String(new FormData(e.currentTarget).get('code'));
            if (!draft && !window.confirm('Replace the old link and code? The old link will stop working.')) return;
            void run(async () => {
              const result = await api<{ path: string }>(path + '/send', code ? { code } : {});
              setShare({ link: new URL(result.path, window.location.origin).href, code });
              setDetail(await api<Detail>(path));
            });
          }}>
            <label>Optional six-digit code<TextInput name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" /></label>
            <Button type="submit">{draft ? 'Create link' : 'Replace link'}</Button>
          </form>}
          {share && <Share title={detail.title} {...share} />}
          <RequestReview detail={detail} active={!!active && !draft} decide={(item, decision) =>
            void run(async () => setDetail(await api<Detail>(path + '/items/' + item + '/review', decision)))} />
        </> : <>
          {list.isPending && <p>Loading requests…</p>}
          {list.isError && <Button visual="secondary" onClick={() => void list.refetch()}>Retry loading requests</Button>}
          {list.data?.map(request => <div key={request.id} className={row}>
            <Button visual="secondary" onClick={() => void run(async () =>
              setDetail(await api<Detail>('/api/requests/' + request.id)))}>{request.title}</Button>
            <span className={muted}>{request.status} · {request.accepted} of {request.total} accepted</span>
          </div>)}
        </>}
    </fieldset>
  </AssetSection>;
}
