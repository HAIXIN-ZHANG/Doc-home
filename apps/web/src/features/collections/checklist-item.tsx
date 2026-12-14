import { css } from '../../../styled-system/css';
import { FileDetails, finePrint } from './checklist-header';
import { copy } from './copy';
import { PublicUpload } from './public-upload';
import type { PublicItem } from './public-upload';

const line = css({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  columnGap: '2',
  rowGap: '1',
  lineHeight: '1.3125rem',
  fontWeight: 'semibold',
});
const entry = css({
  minW: '0',
  p: '4',
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: '2',
  '& + &': { borderTopWidth: '1px', borderColor: 'client.divider' },
});

export function ChecklistItem({
  item,
  base,
  refresh,
  owner,
  single,
}: {
  item: PublicItem;
  base: string;
  refresh: (message?: string, requestExpired?: boolean) => Promise<void>;
  owner: string;
  single: boolean;
}) {
  const closed = item.status === 'accepted' || item.status === 'waived';
  const files = item.files.filter((file) => item.status !== 'waived' || file.status === 'accepted');
  const approved = files.filter((file) => file.status === 'accepted').length;
  // Count current slots, including an outstanding correction exactly once. Capacity is not a target.
  const total = files.length + item.returns.length;
  const correction = item.returns.length > 0;
  const hasCapacity = !closed && !correction && item.count < item.maxFiles;
  const progress = approved + ' of ' + total + ' approved';

  return (
    <section className={css({ display: 'grid', minW: '0', gap: '3' })} aria-labelledby={item.id}>
      <div className={line}>
        <h3 id={item.id}>{item.title}</h3>
        {total > 0 && (
          <span className={css({ textStyle: 'small', color: 'client.muted', fontWeight: 'normal' })}>
            {progress}
          </span>
        )}
      </div>
      {total > 0 && (
        <div
          role="progressbar"
          aria-label={item.title + ' approvals'}
          aria-valuenow={approved}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuetext={progress}
          className={css({ bg: 'client.track', rounded: 'full', h: '1.5' })}
        >
          <div
            className={css({ bg: 'client.ink', rounded: 'full', h: 'full' })}
            style={{ width: (approved / total) * 100 + '%' }}
          />
        </div>
      )}
      {(!single || !item.required || !total) && (
        <p className={finePrint}>
          {item.required ? copy.required : copy.optional} · {copy.status[item.status]}
        </p>
      )}
      {item.instructions && !closed && !correction && <p>{item.instructions}</p>}
      {item.status === 'waived' && <p>{copy.waived}</p>}
      {item.status === 'accepted' && !single && <p className={finePrint}>{copy.itemComplete}</p>}
      {(total > 0 || hasCapacity) && (
        <div
          className={css({
            rounded: '16px',
            borderWidth: '1px',
            borderColor: 'client.divider',
            bg: 'client.surface',
            minW: '0',
          })}
        >
          {item.returns.map((file) => (
            <div
              className={entry}
              key={file.id}
              role="group"
              aria-label={copy.version(file.slot, file.version)}
            >
              <div className={line}>
                <span>{copy.version(file.slot, file.version)}</span>
                <span className={css({ textStyle: 'small', color: 'client.accent' })}>{copy.replace}</span>
              </div>
              <FileDetails file={file} />
              <p role="alert">{file.reason}</p>
              <PublicUpload item={item} replacement={file} base={base} refresh={refresh} />
            </div>
          ))}
          {files.map((file) => (
            <div
              key={file.slot}
              className={entry}
              role="group"
              aria-label={copy.version(file.slot, file.version)}
            >
              <div className={line}>
                <span>{copy.version(file.slot, file.version)}</span>
                <span className={css({ textStyle: 'small' })}>
                  {file.status === 'accepted' ? 'Approved' : copy.waiting}
                </span>
              </div>
              <FileDetails file={file} />
              {file.status === 'received' && file.version > 1 && (
                <p className={finePrint}>{owner} will review this version.</p>
              )}
            </div>
          ))}
          {hasCapacity && (
            <div className={entry}>
              <PublicUpload item={item} base={base} refresh={refresh} />
            </div>
          )}
        </div>
      )}
      {!closed && (
        <p className={finePrint}>
          {correction
            ? item.allowedTypes.map((type) => copy.types[type]).join(', ') +
              ' up to ' +
              (item.maxBytes % 1000000 === 0
                ? item.maxBytes / 1000000 + ' MB'
                : item.maxBytes.toLocaleString('en-AU') + ' bytes') +
              ' per file.'
            : copy.rules(
                item.allowedTypes.map((type) => copy.types[type]).join(', '),
                item.maxBytes,
                item.maxFiles,
              )}
          {correction && approved > 0 && ' ' + copy.keepApproved}
        </p>
      )}
      {correction && item.instructions && (
        <details className={finePrint}>
          <summary className={css({ cursor: 'pointer' })}>Original instructions</summary>
          <p>{item.instructions}</p>
        </details>
      )}
    </section>
  );
}
