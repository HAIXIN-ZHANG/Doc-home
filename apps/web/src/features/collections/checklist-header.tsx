import { css } from '../../../styled-system/css';
import { copy } from './copy';
import type { FileIdentity, PublicItem } from './public-upload';

export function FileDetails({ file }: { file: FileIdentity }) {
  return (
    <span className={css({ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', textStyle: 'small' })}>
      <bdi title={file.name} className={css({ truncate: true })}>{file.name}</bdi>
      <time dateTime={file.createdAt}>
        {copy.uploadedAt}
        {new Date(file.createdAt).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })}
      </time>
    </span>
  );
}

export function ChecklistHeader({ items }: { items: PublicItem[] }) {
  const required = items.filter(item => item.required);
  const missing = required.filter(item => ['pending', 'sent_back'].includes(item.status)).length;
  const covered = required.length - missing;
  const returned = items.reduce((sum, item) => sum + item.returns.length, 0);
  const approved = items.flatMap(item => item.files).filter(file => file.status === 'accepted').length;
  const waiting = items.filter(item => item.status !== 'waived')
    .flatMap(item => item.files).filter(file => file.status === 'received').length;
  const resolved = items.some(item => item.status === 'accepted' || item.status === 'waived');
  const counts = [
    approved && copy.files(approved, copy.approved),
    returned && copy.files(returned, copy.toReplace),
    waiting && copy.files(waiting, copy.toReview),
  ].filter(Boolean).join(' · ');
  const title = returned ? copy.corrections : missing ? copy.remaining(missing)
    : waiting ? copy.done : resolved ? copy.accepted : copy.optionalOnly;

  return (
    <section role="status" className={css({ display: 'grid', gap: '2', py: '2' })}>
      <h2 className={css({ textStyle: 'heading', color: 'action.primary' })}>{title}</h2>
      {counts && <p>{counts}</p>}
      {required.length > 0 && (
        <>
          <div role="progressbar" aria-label={copy.requiredProgress}
            aria-valuenow={covered} aria-valuemax={required.length} aria-valuemin={0}
            aria-valuetext={copy.progressLabel(covered, required.length)}
            className={css({ bg: 'border', rounded: 'full', h: '1.5' })}>
            <div className={css({ bg: 'action.primary', rounded: 'full', h: 'full' })}
              style={{ width: (covered / required.length) * 100 + '%' }} />
          </div>
          <p className={css({ textStyle: 'small', color: 'fg.muted' })}>
            {copy.progressLabel(covered, required.length)}
          </p>
        </>
      )}
      {returned > 0 && approved > 0 && <p>{copy.keepApproved}</p>}
      {!returned && !missing && (
        <p>{waiting ? copy.note : resolved ? copy.acceptedNote : copy.optionalNote}</p>
      )}
    </section>
  );
}
