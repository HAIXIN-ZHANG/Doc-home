'use client';

import Image from 'next/image';
import { useState } from 'react';
import { css } from '../../../styled-system/css';
import { photoContentUrl } from './photo-urls';
import { Button } from '@/components/ui/button';
import type { ProjectPhoto } from './photo-types';

export interface PhotoDeleteActions {
  onDelete: (photo: ProjectPhoto) => void;
  deletingPhotoId?: string;
  deletionBlocked: boolean;
}

export function PhotoCard({
  projectId,
  photo,
  onDelete,
  deletingPhotoId,
  deletionBlocked,
  eagerPreview = false,
}: {
  projectId: string;
  photo: ProjectPhoto;
  eagerPreview?: boolean;
} & PhotoDeleteActions) {
  const [previewFailed, setPreviewFailed] = useState(false);
  const size =
    photo.sizeBytes >= 1024 * 1024
      ? `${(photo.sizeBytes / (1024 * 1024)).toFixed(1)} MiB`
      : `${Math.max(1, Math.round(photo.sizeBytes / 1024))} KiB`;

  return (
    <li
      className={css({
        position: 'relative',
        _hover: { borderColor: 'action.primary' },
        _focusWithin: { borderColor: 'focus.ring' },
        bg: 'bg.surface',
        borderWidth: '1px',
        borderColor: 'border',
        rounded: 'xl',
        overflow: 'hidden',
        minW: '0',
      })}
    >
      <div className={css({ position: 'relative', aspectRatio: '16 / 10', bg: 'bg.subtle' })}>
        {previewFailed ? (
          <div
            role="img"
            aria-label={`Preview unavailable for ${photo.originalName}`}
            className={css({
              h: 'full',
              display: 'grid',
              placeItems: 'center',
              color: 'fg.muted',
              textStyle: 'small',
            })}
          >
            Preview unavailable
          </div>
        ) : (
          // Sharp already resizes the source. Avoid a second image-optimization cache in Next.
          <Image
            src={photoContentUrl(projectId, photo.id, { w: 800, h: 500 })}
            alt={photo.originalName}
            fill
            unoptimized
            // Do not defer the first visible preview; later photos remain lazy-loaded.
            loading={eagerPreview ? 'eager' : 'lazy'}
            sizes="(min-width: 1024px) 368px, (min-width: 768px) 50vw, 100vw"
            className={css({ objectFit: 'cover' })}
            onError={() => setPreviewFailed(true)}
          />
        )}
      </div>
      <div
        className={css({ p: '4', pr: '16', display: 'flex', flexDirection: 'column', gap: '1' })}
      >
        <h3 className={css({ fontWeight: 'semibold', overflowWrap: 'anywhere', maxW: 'full' })}>
          {photo.originalName}
        </h3>
        <p className={css({ textStyle: 'small', color: 'fg.muted' })}>
          {photo.mimeType === 'image/jpeg' ? 'JPG' : 'PNG'} · {size}
        </p>
        <a
          href={photoContentUrl(projectId, photo.id)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`View original ${photo.originalName} (opens in a new tab)`}
          className={css({
            position: 'absolute',
            inset: '0',
            _focusVisible: {
              outline: '3px solid',
              outlineColor: 'focus.ring',
              outlineOffset: '-3px',
            },
          })}
        />
        <Button
          visual="secondary"
          disabled={deletionBlocked}
          aria-label={`Delete ${photo.originalName}`}
          title="Delete photo"
          onClick={() => onDelete(photo)}
          className={css({
            position: 'absolute',
            right: '3',
            bottom: '4',
            w: '11',
            p: '0',
            color: 'fg.muted',
            borderColor: 'transparent',
            _hover: { color: 'status.danger' },
          })}
        >
          {deletingPhotoId === photo.id ? (
            <span role="status">
              <span className={css({ srOnly: true })}>Deleting</span>…
            </span>
          ) : (
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
            </svg>
          )}
        </Button>
      </div>
    </li>
  );
}
