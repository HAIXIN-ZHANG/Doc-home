import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { css } from '../../../styled-system/css';
import { itemCounts } from './request-summary';
import { muted, row, stack } from './owner-types';
import type { Detail } from './owner-types';

const bar = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: '3',
});

export function ReviewWorkspace({
  project,
  owner,
  detail,
  busy,
  error,
  close,
  refresh,
  linkForm,
  children,
}: {
  project: string;
  owner?: string;
  detail: Detail;
  busy: boolean;
  error: string;
  close: () => void;
  refresh: () => void;
  linkForm: ReactNode;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [manage, setManage] = useState(false);
  const single = detail.items.length === 1 ? detail.items[0] : null;
  const complete = detail.status === 'complete' && !detail.awaitingReview;
  const state =
    detail.status === 'revoked'
      ? 'Revoked'
      : complete
        ? 'Complete'
        : detail.status === 'complete'
          ? 'Required items covered · Review pending'
          : 'Sent';

  // Keep the media workspace mounted so reviewing a file never interrupts an upload.
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label="File review"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
      className={css({
        position: 'fixed',
        inset: '0',
        m: '0',
        p: '0',
        border: '0',
        w: 'full',
        maxW: 'none',
        h: '100dvh',
        maxH: 'none',
        bg: 'bg.canvas',
        color: 'fg',
        overscrollBehavior: 'contain',
        overflowWrap: 'anywhere',
        '& .button': { minH: { mobile: '11', desktop: '8' }, py: '1.5', px: '3', color: 'inherit' },
        '& .button--visual_primary': { color: 'white' },
        '& .button--visual_danger': { color: 'status.danger' },
      })}
    >
      <section aria-label="Requests" className={css({ minH: '100dvh' })}>
        <header className={css({ bg: 'bg.surface', borderBottomWidth: '1px', borderColor: 'border' })}>
          <div
            className={css({
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '3',
              minH: '68px',
              py: '2',
              px: { mobile: '4', desktop: '12' },
              maxW: '1440px',
              mx: 'auto',
            })}
          >
            <div
              className={css({
                display: 'flex',
                gap: { mobile: '1', tablet: '5' },
                flexDirection: { mobile: 'column', tablet: 'row' },
                alignItems: { tablet: 'center' },
              })}
            >
              <span
                className={css({
                  textStyle: 'pageTitle',
                  color: 'action.primary',
                  pr: '5',
                  borderRightWidth: { tablet: '1px' },
                  borderColor: 'border',
                })}
              >
                DocHome
              </span>
              <span className={css({ fontWeight: 'medium' })}>{project}</span>
              <span
                className={css({
                  display: { mobile: 'none', tablet: 'inline' },
                  textStyle: 'small',
                  color: 'fg.muted',
                })}
              >
                /　 Requests
              </span>
            </div>
            <div className={css({ display: 'flex', gap: '4', alignItems: 'center', flexShrink: 0 })}>
              <span
                className={css({
                  display: { mobile: 'none', tablet: 'block' },
                  textStyle: 'small',
                  color: 'fg.muted',
                  maxW: '220px',
                })}
              >
                {owner}
              </span>
              <Button visual="secondary" disabled={busy} onClick={close}>
                All requests
              </Button>
            </div>
          </div>
        </header>
        <fieldset
          disabled={busy}
          className={css({
            w: 'full',
            maxW: '1440px',
            mx: 'auto',
            minW: '0',
            px: { mobile: '4', tablet: '8', desktop: 'min(5vw, 72px)' },
            py: { mobile: '5', desktop: '9' },
            display: 'grid',
            gap: '6',
            gridTemplateColumns: 'minmax(0, 1fr)',
          })}
        >
          <div className={bar}>
            <div className={css({ display: 'grid', gap: '2' })}>
              <h1 className={row}>
                <span
                  className={css({
                    fontSize: { mobile: '1.5rem', desktop: '1.875rem' },
                    fontWeight: 'bold',
                    lineHeight: '2.25rem',
                    letterSpacing: '-0.035em',
                  })}
                >
                  {detail.title}
                </span>
                <span
                  className={css({
                    textStyle: 'caption',
                    px: '2',
                    py: '1',
                    rounded: 'full',
                    bg: complete ? 'bg.accentSubtle' : 'bg.subtle',
                    color: complete ? 'action.primary' : 'fg.muted',
                  })}
                >
                  {state}
                </span>
              </h1>
              <p className={muted}>
                {single
                  ? [single.title, single.required ? 'Required' : 'Optional', single.sensitive && 'Sensitive']
                      .filter(Boolean)
                      .join('　 /　 ')
                  : itemCounts(detail)}
                {'　 /　 Link expires '}
                {new Date(detail.expiresAt).toLocaleDateString('en-AU', { dateStyle: 'medium' })}
              </p>
            </div>
            <div className={row}>
              <Button visual="secondary" onClick={refresh}>
                Refresh request
              </Button>
              {detail.status !== 'revoked' && (
                <Button visual="secondary" aria-expanded={manage} onClick={() => setManage(!manage)}>
                  Manage link{detail.hasCode && ' · Code protected'}
                </Button>
              )}
            </div>
          </div>
          {error && <p role="alert">{error}</p>}
          {manage && detail.status !== 'revoked' && <div className={stack}>{linkForm}</div>}
          {children}
        </fieldset>
      </section>
    </dialog>
  );
}
