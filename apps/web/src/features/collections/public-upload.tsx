'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { css } from '../../../styled-system/css';
import { calculateFileSha256, sendMissingParts } from '../videos/video-api';
import { parseUploadStatus, isResumableUpload } from '../videos/video-types';
import type { UploadStatus } from '../videos/video-types';
import { copy } from './copy';

export type FileIdentity = { slot: number; version: number; name: string; createdAt: string };

export type PublicItem = {
  id: string;
  title: string;
  instructions: string;
  required: boolean;
  count: number;
  maxFiles: number;
  maxBytes: number;
  allowedTypes: (keyof typeof copy.types)[];
  status: keyof typeof copy.status;
  files: (FileIdentity & { status: 'accepted' | 'received' })[];
  returns: (FileIdentity & { id: string; reason: string })[];
};

export async function readJson<T>(url: string, options: RequestInit = {}) {
  const result = await fetch(url, { cache: 'no-store', ...options });
  if (!result.ok) throw new Error(String(result.status));
  return (await result.json()) as T;
}

export function PublicUpload({
  item,
  replacement,
  base,
  refresh,
}: {
  item: PublicItem;
  replacement?: PublicItem['returns'][number];
  base: string;
  refresh: (message?: string, requestExpired?: boolean) => Promise<void>;
}) {
  const replacesId = replacement?.id;
  const choose = replacement ? copy.replaceFile(replacement.slot) : copy.choose;
  const url = base + '/items/' + item.id + '/uploads';
  const key = 'dochome:submission:' + item.id + (replacesId ? ':' + replacesId : '');
  const [file, setFile] = useState<File>();
  const [task, setTask] = useState<UploadStatus>();
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [unknown, setUnknown] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  async function check(id: string) {
    const response = await readJson<{ requestExpired?: boolean }>(url + '/' + id);
    const status = parseUploadStatus(response, '');
    if (status.uploadId !== id) throw new Error();
    setTask(status);
    return { ...status, requestExpired: response.requestExpired === true };
  }

  async function reconcile(id: string) {
    let status = await check(id);
    for (let tries = 0; status.state === 'PROCESSING' && tries < 65; tries++) {
      setNotice(status.requestExpired ? copy.receivedBeforeExpiry : copy.finalizing);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      status = await check(id);
    }
    if (status.state === 'PROCESSING') {
      if (!status.requestExpired) throw new Error();
      setNotice(copy.receivedBeforeExpiry);
      return setUnknown(true);
    }
    if (isResumableUpload(status.state)) return;
    localStorage.removeItem(key);
    setFile(undefined);
    setTask(undefined);
    // The refresh can remove this control. Keep terminal feedback on the checklist.
    const code = status.error?.code;
    const message = code === 'ITEM_CLOSED' ? copy.itemClosed
      : code === 'REQUEST_CLOSED' ? copy.closed
      : code === 'REPLACEMENT_STALE' ? copy.superseded
      : code === 'FILE_REJECTED' ? copy.fileRejected
      : status.state === 'FAILED' ? copy.invalidFile
      : status.requestExpired && status.state === 'READY' ? copy.receivedBeforeExpiry : '';
    await refresh(message, status.requestExpired);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setUnknown(false);
    setNotice('');
    try {
      await action();
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      if (code === '409' && !localStorage.getItem(key)) {
        return refresh(copy.stale);
      }
      if (code === '401') {
        await refresh();
        return;
      }
      if (code === '404' || code === '410') {
        localStorage.removeItem(key);
        setTask(undefined);
        return refresh(copy.closed);
      }
      setUnknown(!!localStorage.getItem(key));
      setNotice(code === '400' ? copy.invalidFile : code === '429' ? copy.limited : copy.error);
    } finally {
      setBusy(false);
    }
  }

  const restore = useEffectEvent((id: string) => run(() => reconcile(id)));
  useEffect(() => {
    const id = localStorage.getItem(key);
    if (!id) return;
    // Strict Mode may immediately unmount a checklist. Only reconcile the live instance.
    const timer = window.setTimeout(() => void restore(id), 0);
    return () => window.clearTimeout(timer);
  }, [key]);

  async function upload() {
    if (!file) return setNotice(copy.empty);
    if (!item.allowedTypes.some((type) => type === file.type) || !file.size || file.size > item.maxBytes)
      return setNotice(copy.invalidFile);
    setNotice(copy.checking);
    const expectedSha256 = await calculateFileSha256(file);
    const saved = localStorage.getItem(key);
    const status = saved
      ? await check(saved)
      : parseUploadStatus(
          await readJson(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              replacesId,
              fileName: file.name,
              fileSizeBytes: file.size,
              mimeType: file.type,
              expectedSha256,
            }),
          }),
          '',
        );
    if (status.expectedSha256 !== expectedSha256 || status.fileSizeBytes !== file.size)
      return setNotice(copy.different);
    const id = status.uploadId;
    localStorage.setItem(key, id);
    setTask(status);
    if (!isResumableUpload(status.state)) return reconcile(id);
    setNotice('');
    await sendMissingParts(
      '',
      status,
      file,
      new AbortController().signal,
      async () => {
        await check(id);
      },
      url + '/' + id,
    );
    await readJson(url + '/' + id + '/complete', { method: 'POST' });
    await reconcile(id);
  }

  function select(source: HTMLInputElement) {
    setFile(source.files?.[0]);
    source.value = '';
    setNotice('');
  }

  return (
    <div className={css({ display: 'grid', gap: '3', minW: '0' })}>
      <input
        hidden
        ref={input}
        type="file"
        aria-label={choose}
        accept={item.allowedTypes.join(',')}
        onChange={(e) => select(e.currentTarget)}
      />
      <div className={css({ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '2' })}>
        <Button
          disabled={busy}
          title={replacement ? copy.replaceNext(replacement.version + 1) : undefined}
          visual={file || task ? 'secondary' : 'primary'}
          onClick={() => input.current?.click()}
        >
          {choose}
        </Button>
        {item.allowedTypes.includes('image/jpeg') && (
          <>
            <input
              hidden
              ref={camera}
              type="file"
              capture="environment"
              accept="image/jpeg"
              aria-label={copy.camera}
              onChange={(e) => select(e.currentTarget)}
            />
            <Button disabled={busy} visual="secondary" onClick={() => camera.current?.click()}>
              {copy.camera}
            </Button>
          </>
        )}
      </div>
      {(file || task) && (
        <p role="status">
          {file?.name ?? task?.fileName} {task && copy.progress(task.uploadPercent)}
        </p>
      )}
      {task && (
        <div
          role="progressbar"
          aria-label={copy.uploadProgress}
          aria-valuenow={task.uploadPercent}
          className={css({ rounded: 'full', h: '1.5', bg: 'border', overflow: 'hidden' })}
        >
          <div
            className={css({ h: 'full', bg: 'action.primary', rounded: 'full' })}
            style={{ width: task.uploadPercent + '%' }}
          />
        </div>
      )}
      {!busy && !file && task && isResumableUpload(task.state) && <p>{copy.reselect}</p>}
      {notice && <p role="status">{notice}</p>}
      {unknown ? (
        <Button disabled={busy} onClick={() => void run(() => reconcile(localStorage.getItem(key)!))}>
          {copy.retry}
        </Button>
      ) : (
        (file || task) && (
          <Button disabled={busy || !file} onClick={() => void run(upload)}>
            {task ? copy.resume : copy.send}
          </Button>
        )
      )}
      {task && isResumableUpload(task.state) && (
        <Button
          visual="secondary"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await readJson(url + '/' + task.uploadId, { method: 'DELETE' });
              await reconcile(task.uploadId);
            })
          }
        >
          {copy.cancel}
        </Button>
      )}
    </div>
  );
}
