import Image from 'next/image';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { css } from '../../../styled-system/css';
import { muted, row, stack } from './owner-types';
import type { Decision, Detail, Submission } from './owner-types';

const spread = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: '3',
});

export function ReviewSurface({
  item,
  file,
  src,
  decide,
}: {
  item: Detail['items'][number];
  file: Submission;
  src: string;
  decide: (decision: Decision) => void;
}) {
  const [returning, setReturning] = useState(false);
  const pdf = file.mime === 'application/pdf';
  const pending = file.status === 'received' && item.status !== 'waived';
  return (
    <section
      aria-label="Current version"
      className={css({
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        minW: '0',
        gap: '5',
        p: { mobile: '4', desktop: '7' },
        bg: 'bg.surface',
        rounded: '16px',
        borderWidth: '1px',
        borderColor: 'border',
      })}
    >
      <div className={spread}>
        <div>
          <h2 className={css({ textStyle: 'pageTitle', mb: '1' })}>
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              className={css({ _hover: { textDecoration: 'underline' } })}
            >
              {file.name}
            </a>
          </h2>
          <p className={muted}>
            File {file.slot}　 /　 Version {file.version}　 /　 {file.mime.split('/')[1].toUpperCase()}
          </p>
        </div>
        <span
          className={css({
            rounded: 'full',
            textStyle: 'caption',
            fontWeight: 'semibold',
            px: '3',
            py: '1',
            bg: pending ? 'status.warningSoft' : 'bg.selected',
            color: pending ? 'status.warning' : 'action.primary',
          })}
        >
          {pending
            ? file.version > 1
              ? 'Replacement'
              : 'Ready to review'
            : file.status === 'accepted'
              ? 'Approved'
              : 'Waived'}
        </span>
      </div>
      {pdf ? (
        <iframe className={css({ w: 'full', h: '420px' })} title={file.name} src={src + '#page=1'} />
      ) : (
        <Image
          unoptimized
          priority
          alt={file.name}
          src={src}
          width={884}
          height={354}
          className={css({
            w: 'full',
            h: 'auto',
            maxH: '52vh',
            objectFit: 'contain',
            bg: 'bg.canvas',
            rounded: 'control',
          })}
        />
      )}
      {file.previousReason && pending && (
        <div className={css({ bg: 'bg.selected', rounded: 'control', p: '4' })}>
          <p className={css({ textStyle: 'label', color: 'action.primary', mb: '1.5' })}>
            Your feedback on v{file.version - 1}
          </p>
          <p>{file.previousReason}</p>
        </div>
      )}
      {item.status !== 'waived' &&
        (returning ? (
          <form
            className={stack}
            onSubmit={(event) => {
              event.preventDefault();
              const reason = String(new FormData(event.currentTarget).get('reason')).trim();
              if (reason) decide({ action: 'send_back', submissionId: file.id, reason });
            }}
          >
            <label className={css({ display: 'grid', gap: '2', textStyle: 'label' })}>
              Reason for replacement
              <TextInput name="reason" maxLength={1000} required pattern=".*\S.*" />
            </label>
            <div className={spread}>
              <p className={muted}>The client will see this feedback beside file {file.slot}.</p>
              <div className={row}>
                <Button visual="secondary" onClick={() => setReturning(false)}>
                  Cancel
                </Button>
                <Button type="submit">Request replacement</Button>
              </div>
            </div>
          </form>
        ) : (
          <div className={spread}>
            <p className={muted}>
              {pending ? 'Only this version will be approved.' : 'This version has been approved.'}
            </p>
            <div className={row}>
              <Button visual="secondary" onClick={() => setReturning(true)}>
                Send back
              </Button>
              {pending && (
                <Button onClick={() => decide({ action: 'accept', submissionId: file.id })}>Accept</Button>
              )}
            </div>
          </div>
        ))}
    </section>
  );
}
