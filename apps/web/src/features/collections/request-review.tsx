import Image from 'next/image';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { css, cx } from '../../../styled-system/css';
import { heading, muted, panel, row, stack } from './owner-types';
import type { Decision, Detail, Submission } from './owner-types';
import { itemCounts } from './request-summary';
import { ReviewSurface } from './review-surface';

type Item = Detail['items'][number];
type ReviewProps = {
  detail: Detail;
  active: boolean;
  decide: (id: string, decision: Decision) => void;
};
type Entry = { item: Item; file: Submission };
const box = css({ bg: 'bg.surface', rounded: '16px', borderWidth: '1px', borderColor: 'border', minW: '0' });
const card = cx(box, css({ p: '5', display: 'grid', gap: '3', gridTemplateColumns: 'minmax(0, 1fr)' }));
const spread = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '2',
  flexWrap: 'wrap',
});
const needsReview = (item: Item) =>
  item.status !== 'waived' && item.files.some((file) => file.status === 'received');

function FilePicture({ file, url }: { file: Submission; url: string }) {
  return file.mime === 'application/pdf' ? (
    <span>PDF</span>
  ) : (
    <Image
      unoptimized
      width={144}
      height={96}
      alt=""
      src={url + file.id}
      className={css({ w: 'full', h: 'full', objectFit: 'cover' })}
    />
  );
}

function FileList({
  item,
  url,
  current,
  select,
}: {
  item: Item;
  url: string;
  current?: string;
  select: (file: Submission) => void;
}) {
  // Both API shapes can include returnReason. The collection determines whether a slot is actionable.
  const slots = [
    ...item.returns.map((file) => ({ file, returned: true as const })),
    ...item.files.map((file) => ({ file, returned: false as const })),
  ].sort((a, b) => a.file.slot - b.file.slot);
  return (
    <ul>
      {slots.map(({ file, returned }) => {
        const approved = !returned && file.status === 'accepted';
        const label = returned
          ? 'Awaiting replacement'
          : approved
            ? 'Approved'
            : item.status === 'waived'
              ? 'Waived'
              : file.version > 1
                ? 'Replacement to review'
                : 'Ready to review';
        return (
          <li key={file.id} className={css({ '& + &': { mt: '1.5' } })}>
            <button
              type="button"
              disabled={returned}
              aria-pressed={current === file.id}
              onClick={() => {
                if (!returned) select(file);
              }}
              className={css({
                w: 'full',
                display: 'grid',
                gridTemplateColumns: '72px minmax(0,1fr)',
                gap: '3',
                alignItems: 'center',
                textAlign: 'left',
                p: '3',
                minH: '84px',
                borderWidth: '1px',
                borderColor: 'transparent',
                rounded: 'control',
                cursor: 'pointer',
                _disabled: { cursor: 'default' },
                _hover: { bg: 'bg.canvas' },
                '&[aria-pressed=true]': { borderColor: 'action.primary', bg: 'bg.selected' },
              })}
            >
              <span
                className={css({
                  h: '48px',
                  display: 'grid',
                  placeItems: 'center',
                  rounded: '6px',
                  overflow: 'hidden',
                  bg: returned ? 'status.warningSoft' : 'bg.canvas',
                  color: 'status.warning',
                  fontWeight: 'semibold',
                })}
              >
                {returned ? String(file.slot).padStart(2, '0') : <FilePicture file={file} url={url} />}
              </span>
              <span className={css({ display: 'grid', gap: '1', fontWeight: 'medium' })}>
                <span>
                  File {file.slot} · v{file.version}
                </span>
                <span
                  className={css({
                    textStyle: 'label',
                    color: returned ? 'status.warning' : approved ? 'action.primary' : 'fg.muted',
                  })}
                >
                  {label}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Downloads({
  approved,
  url,
  expanded,
  multiple,
}: {
  approved: Entry[];
  url: string;
  expanded: boolean;
  multiple: boolean;
}) {
  return (
    <div className={cx(card, expanded && css({ p: { desktop: '7' }, gap: '5' }))}>
      <div className={spread}>
        <h2 className={expanded ? css({ textStyle: 'pageTitle' }) : heading}>Approved files</h2>
        {expanded && (
          <span
            className={css({
              textStyle: 'label',
              color: 'action.primary',
              bg: 'bg.selected',
              rounded: 'full',
              px: '3',
              py: '1',
            })}
          >
            {approved.length} approved
          </span>
        )}
      </div>
      {expanded && <p className={muted}>Only the latest approved versions are available.</p>}
      {approved.map(({ item, file }) => (
        <div
          key={file.id}
          className={cx(
            spread,
            expanded &&
              css({
                '& + &': { borderTopWidth: '1px', borderColor: 'border', pt: '5' },
              }),
          )}
        >
          <div className={row}>
            {expanded && (
              <div
                className={css({
                  w: { mobile: '96px', desktop: '220px' },
                  aspectRatio: '5 / 2',
                  display: 'grid',
                  placeItems: 'center',
                  bg: 'bg.canvas',
                  overflow: 'hidden',
                  rounded: '6px',
                })}
              >
                <FilePicture file={file} url={url} />
              </div>
            )}
            <div>
              {expanded && <strong>{file.name}</strong>}
              <p className={muted}>
                {multiple && item.title + ' · '}
                {expanded ? 'File ' + file.slot : file.name} · v{file.version}
              </p>
            </div>
          </div>
          <a
            href={url + file.id + '/approved'}
            download={file.name}
            aria-label={'Download ' + file.name}
            className={css({
              px: '3',
              py: '2',
              rounded: 'control',
              boxShadow: 'surface',
              textStyle: 'label',
              _hover: { bg: 'bg.selected' },
            })}
          >
            Download
          </a>
        </div>
      ))}
    </div>
  );
}

export function RequestReview({ detail, active, decide }: ReviewProps) {
  const [selection, setSelection] = useState<Submission>();
  const items = [...detail.items].sort((a, b) => Number(needsReview(b)) - Number(needsReview(a)));
  const files = items.flatMap((item) => item.files.map((file) => ({ file, item })));
  const approved = files.filter(({ file }) => file.status === 'accepted');
  const waiting = items.flatMap((item) => item.returns.map((file) => ({ file, item })));
  const total = files.length + waiting.length;
  const multiple = items.length > 1;
  const url = '/api/requests/' + detail.id + '/files/';
  // A successful decision invalidates the selection. Always render the latest server version.
  const current =
    files.find(({ file }) => file.id === selection?.id && file.status === selection.status) ??
    files.find(({ file, item }) => file.status === 'received' && item.status !== 'waived');
  const complete = detail.status === 'complete' && !detail.awaitingReview;
  const downloads = approved.length > 0 && (
    <Downloads approved={approved} url={url} expanded={!current} multiple={multiple} />
  );

  if (!active)
    return (
      <div className={stack}>
        {items.map((item) => (
          <div key={item.id} className={panel}>
            <strong>{item.title}</strong>
            <span>
              {item.required ? 'Required' : 'Optional'}
              {item.sensitive && ' · Sensitive'}
            </span>
            {item.instructions && <p>{item.instructions}</p>}
          </div>
        ))}
      </div>
    );

  return (
    <div
      className={css({
        display: 'grid',
        alignItems: 'start',
        gap: '6',
        gridTemplateColumns: { mobile: 'minmax(0, 1fr)', desktop: '332px minmax(0, 1fr)' },
      })}
    >
      <div className={css({ display: 'grid', minW: '0', gap: '5', gridTemplateColumns: 'minmax(0, 1fr)' })}>
        <div className={cx(box, css({ p: '3' }))}>
          <div className={cx(spread, css({ px: '2.5', pt: '3', pb: '4' }))}>
            <h2 className={heading}>Files</h2>
            {total > 0 && (
              <span className={muted}>
                {approved.length} of {total} approved
              </span>
            )}
          </div>
          {items.map((item) => (
            <div key={item.id}>
              {(multiple || !total) && (
                <div className={css({ p: '2.5', borderTopWidth: '1px', borderColor: 'border' })}>
                  <h3 className={heading}>{item.title}</h3>
                  <p className={muted}>
                    {item.required ? 'Required' : 'Optional'}
                    {item.sensitive && ' · Sensitive'}
                  </p>
                </div>
              )}
              <FileList
                item={item}
                url={url}
                current={current?.file.id}
                select={(file) => setSelection(selection?.id === file.id ? undefined : file)}
              />
              {item.status === 'waived' ? (
                <p className={css({ p: '2' })}>Waived</p>
              ) : (
                !item.files.length &&
                !item.returns.length && <p className={css({ p: '2' })}>Awaiting upload</p>
              )}
            </div>
          ))}
        </div>
        {waiting.length > 0 && (
          <div className={card}>
            <h2 className={heading}>Waiting for the client</h2>
            {waiting.map(({ file, item }) => (
              <div key={file.id}>
                <p className={muted}>
                  {multiple && item.title + ' · '}File {file.slot} · {file.name} · v{file.version}
                </p>
                <p className={css({ mt: '2' })}>{file.returnReason}</p>
              </div>
            ))}
          </div>
        )}
        {complete && (
          <div className={css({ bg: 'bg.selected', p: '5', rounded: '16px', color: 'action.primary' })}>
            <h2 className={heading}>Review complete</h2>
            <p>All required items are approved or waived.</p>
          </div>
        )}
        {current && downloads}
        <details className={css({ px: '2', textStyle: 'small', color: 'fg.muted' })}>
          <summary className={css({ cursor: 'pointer', py: '2' })}>Instructions and item settings</summary>
          {!multiple && <p>{itemCounts(detail)}</p>}
          {items.map((item) => (
            <div key={item.id} className={cx(stack, css({ py: '3' }))}>
              <strong>{item.title}</strong>
              {item.instructions && <p>{item.instructions}</p>}
              {needsReview(item) ? (
                <p>Review pending files before waiving this item.</p>
              ) : (
                item.status !== 'waived' && (
                  <Button visual="secondary" onClick={() => decide(item.id, { action: 'waive' })}>
                    Waive item
                  </Button>
                )
              )}
            </div>
          ))}
        </details>
      </div>
      {current ? (
        <ReviewSurface
          key={current.file.id + current.file.status}
          item={current.item}
          file={current.file}
          src={url + current.file.id}
          decide={(decision) => decide(current.item.id, decision)}
        />
      ) : (
        downloads || (
          <div className={card}>
            <h2 className={heading}>{complete ? 'Review complete' : 'No files to review'}</h2>
            <p className={muted}>
              {waiting.length
                ? 'Requested changes are listed with each file.'
                : 'Refresh the request to check for new submissions.'}
            </p>
          </div>
        )
      )}
    </div>
  );
}

export function Share({ title, link, code }: { title: string; link: string; code: string }) {
  const [notice, setNotice] = useState('');
  const message =
    'Please upload the files for “' +
    title +
    '” here: ' +
    link +
    (code ? ' I’ll share the code separately.' : '');
  return (
    <div className={panel}>
      <p>Copy these now. The link and code cannot be retrieved later.</p>
      {Object.entries({ link, code, message }).map(
        ([name, value]) =>
          value && (
            <div
              key={name}
              className={css({
                display: 'grid',
                gap: '2',
                gridTemplateColumns: { mobile: 'minmax(0, 1fr)', tablet: 'minmax(0, 1fr) 140px' },
              })}
            >
              <TextInput
                readOnly
                aria-label={'Share ' + name}
                value={value}
                onFocus={(e) => e.target.select()}
              />
              <Button
                visual="secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(value);
                    setNotice('Copied ' + name + '.');
                  } catch {
                    setNotice('Select the text and copy it manually.');
                  }
                }}
              >
                Copy {name}
              </Button>
            </div>
          ),
      )}
      <p role="status">{notice}</p>
    </div>
  );
}
