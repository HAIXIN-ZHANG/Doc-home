import { css } from '../../../styled-system/css';
import { copy } from './copy';
import type { FileIdentity, PublicItem } from './public-upload';

export const finePrint = css({ color: 'client.muted', textStyle: 'small' });

export function FileDetails({ file }: { file: FileIdentity }) {
  return (
    <span
      className={css({
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1',
        justifyContent: 'space-between',
        textStyle: 'caption',
        color: 'client.muted',
        minW: '0',
      })}
    >
      <bdi title={file.name} className={css({ truncate: true })}>
        {file.name}
      </bdi>
      <time
        dateTime={file.createdAt}
        title={copy.uploadedAt + new Date(file.createdAt).toLocaleString('en-AU')}
      >
        {new Date(file.createdAt).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })}
      </time>
    </span>
  );
}

export function ChecklistHeader({ items }: { items: PublicItem[] }) {
  const required = items.filter((item) => item.required);
  const missing = required.filter((item) => ['pending', 'sent_back'].includes(item.status)).length;
  const covered = required.length - missing;
  const returned = items.reduce((sum, item) => sum + item.returns.length, 0);
  const approved = items.flatMap((item) => item.files).filter((file) => file.status === 'accepted').length;
  const waiting = items
    .filter((item) => item.status !== 'waived')
    .flatMap((item) => item.files)
    .filter((file) => file.status === 'received').length;
  const resolved = items.some((item) => item.status === 'accepted' || item.status === 'waived');
  const counts = [
    approved && copy.files(approved, copy.approved),
    returned && copy.files(returned, copy.toReplace),
    waiting && copy.files(waiting, copy.toReview),
  ]
    .filter(Boolean)
    .join(' · ');
  const allApproved = items.length > 0 && items.every((item) => item.status === 'accepted');
  const title = returned
    ? copy.corrections(returned)
    : missing
      ? copy.remaining(missing)
      : waiting
        ? copy.done
        : allApproved
          ? 'All files approved'
          : resolved
            ? copy.accepted
            : copy.optionalOnly;
  const multiple = items.length > 1;
  const note = returned
    ? items.some((item) => item.required && item.status === 'pending')
      ? 'Replace the marked files and complete the other required items.'
      : 'Only replace the files marked below.'
    : missing
      ? ''
      : waiting
        ? copy.note
        : resolved
          ? copy.acceptedNote
          : copy.optionalNote;

  return (
    <div role="status" className={css({ display: 'grid', gap: '1' })}>
      <h2
        className={css({
          fontFamily: 'editorial',
          fontSize: '1.75rem',
          lineHeight: '2rem',
          fontWeight: 'medium',
          letterSpacing: '-0.025em',
        })}
      >
        {title}
      </h2>
      {note && <p className={finePrint}>{note}</p>}
      {multiple && counts && <p className={finePrint}>{counts}</p>}
      {multiple && required.length > 0 && (
        <p className={finePrint}>{copy.progressLabel(covered, required.length)}</p>
      )}
    </div>
  );
}
