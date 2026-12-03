'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { css } from '../../../styled-system/css';
import { PhotoUploadError, uploadPhoto, validatePhoto } from './photo-upload-api';

interface PhotoUploadProps {
  projectId: string;
  refreshPhotos: () => Promise<void>;
  blocked?: boolean;
}

type Feedback = { kind: 'success' | 'error'; message: string };

export function PhotoUpload({ projectId, refreshPhotos, blocked = false }: PhotoUploadProps) {
  const picker = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const selectionError = file ? validatePhoto(file) : undefined;
  const upload = useMutation({
    mutationKey: ['upload-photo', projectId],
    mutationFn: async (photo: File) => {
      await uploadPhoto(projectId, photo);
      // The write and the follow-up query are separate outcomes; preserve confirmed success.
      try {
        await refreshPhotos();
        return { refreshed: true };
      } catch {
        return { refreshed: false };
      }
    },
    retry: false,
  });
  const busy = upload.isPending || refreshing || blocked;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || selectionError || busy || needsRefresh) return;
    setFeedback(null);
    try {
      const result = await upload.mutateAsync(file);
      setFile(null);
      if (input.current) input.current.value = '';
      setNeedsRefresh(!result.refreshed);
      setFeedback(
        result.refreshed
          ? { kind: 'success', message: 'Photo uploaded.' }
          : {
              kind: 'error',
              message:
                'Photo uploaded, but the list could not be refreshed. Refresh the photos to see it.',
            },
      );
    } catch (error) {
      setNeedsRefresh(error instanceof PhotoUploadError ? error.uncertain : true);
      setFeedback({
        kind: 'error',
        message:
          error instanceof PhotoUploadError
            ? error.message
            : 'The upload result could not be confirmed. Refresh the photos before trying again.',
      });
    }
  }

  async function refreshAfterUpload() {
    if (busy) return;
    // Re-read before another write: an interrupted upload may already be saved.
    setRefreshing(true);
    try {
      await refreshPhotos();
      setNeedsRefresh(false);
      setFeedback({
        kind: 'success',
        message: 'Photos refreshed. Check the list before uploading again.',
      });
    } catch {
      setFeedback({
        kind: 'error',
        message: 'The photos could not be refreshed. Try refreshing again before uploading.',
      });
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Add a photo"
      aria-busy={busy}
      className={css({
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '2',
        minW: '0',
        maxW: 'full',
      })}
    >
      <span id="upload-guidance" className={css({ srOnly: true })}>
        JPG or PNG up to 5 MiB
      </span>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        aria-label="Choose photo"
        hidden
        disabled={busy || needsRefresh}
        onChange={(event) => {
          setFile(event.target.files?.[0] ?? null);
          setFeedback(null);
        }}
      />
      <Button
        ref={picker}
        visual={file ? 'secondary' : 'primary'}
        disabled={busy || needsRefresh}
        aria-describedby="upload-guidance selected-photo"
        onClick={() => input.current?.click()}
      >
        {file ? 'Change photo' : '+ Add photo'}
      </Button>
      <span
        id="selected-photo"
        aria-live="polite"
        className={css({
          textStyle: 'small',
          color: 'fg.muted',
          overflowWrap: 'anywhere',
          maxW: '60',
          minW: '0',
          display: file || needsRefresh ? 'inline' : 'none',
        })}
      >
        {file?.name ?? 'No file selected'}
      </span>
      {file ? (
        <>
          <Button type="submit" disabled={Boolean(selectionError) || busy || needsRefresh}>
            {upload.isPending ? 'Uploading…' : 'Upload photo'}
          </Button>
          <Button
            visual="secondary"
            disabled={busy || needsRefresh}
            onClick={() => {
              setFile(null);
              setFeedback(null);
              if (input.current) input.current.value = '';
              picker.current?.focus();
            }}
          >
            Cancel
          </Button>
        </>
      ) : null}
      {selectionError ? (
        <p role="alert" className={css({ textStyle: 'small', color: 'status.danger' })}>
          {selectionError}
        </p>
      ) : null}
      {feedback ? (
        <p
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={css({
            textStyle: 'small',
            color: feedback.kind === 'error' ? 'status.danger' : 'status.success',
          })}
        >
          {feedback.message}
        </p>
      ) : null}
      {needsRefresh ? (
        <Button
          visual="secondary"
          disabled={busy}
          onClick={() => {
            void refreshAfterUpload();
          }}
          className={css({ alignSelf: 'flex-start' })}
        >
          {refreshing ? 'Refreshing…' : 'Refresh photos'}
        </Button>
      ) : null}
    </form>
  );
}
