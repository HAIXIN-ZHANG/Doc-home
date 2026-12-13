import Image from 'next/image';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { css } from '../../../styled-system/css';
import { heading, muted, panel, row, stack } from './owner-types';
import type { Decision, Detail } from './owner-types';

export function RequestReview({
  detail,
  active,
  decide,
}: {
  detail: Detail;
  active: boolean;
  decide: (id: string, decision: Decision) => void;
}) {
  const [returning, setReturning] = useState('');
  const needsReview = (item: Detail['items'][number]) =>
    item.status !== 'waived' && item.files.some((file) => file.status === 'received');
  const items = [...detail.items].sort((a, b) => Number(needsReview(b)) - Number(needsReview(a)));
  const approved = items.flatMap((item) =>
    item.files
      .filter((file) => file.status === 'accepted')
      .map((file) => ({ ...file, title: item.title })),
  );
  return (
    <div>
      {approved.length > 0 && (
        <details className={css({ bg: 'bg.accentSubtle', p: '4', rounded: 'row' })}>
          <summary className={css({ cursor: 'pointer', textStyle: 'label', color: 'action.primary' })}>
            Approved files · {approved.length}
          </summary>
          <ul className={css({ display: 'grid', gap: '3', pt: '3' })}>
            {approved.map((file) => (
              <li key={file.id} className={row}>
                <span>{file.title} · File {file.slot} · v{file.version}</span>
                <a className={css({ textDecoration: 'underline', color: 'action.primary' })}
                  href={'/api/requests/' + detail.id + '/files/' + file.id + '/approved'}
                  download={file.name}>Download {file.name}</a>
              </li>
            ))}
          </ul>
        </details>
      )}
      {items.map((item) => (
        <section
          key={item.id}
          className={css({
            display: 'grid',
            gap: '3',
            minW: '0',
            gridTemplateColumns: 'minmax(0, 1fr)',
            py: '4',
            '& + &': { borderTopWidth: '1px', borderColor: 'border' },
          })}
        >
          <div
            className={css({
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '3',
            })}
          >
            <div className={css({ display: 'grid', gap: '1', minW: '0' })}>
              <h4 className={heading}>{item.title}</h4>
              <p className={muted}>
                {item.required ? 'Required' : 'Optional'}
                {item.sensitive && ' · Sensitive'}
              </p>
            </div>
            <div className={row}>
              <strong
                className={
                  item.status === 'uploaded' || item.status === 'sent_back'
                    ? css({
                        color: 'status.warning',
                        textStyle: 'label',
                        bg: 'status.warningSoft',
                        px: '3',
                        py: '2',
                        rounded: 'control',
                      })
                    : css({ color: 'status.success', textStyle: 'label' })
                }
              >
                {
                  {
                    pending: detail.status === 'draft' ? 'Draft' : 'Awaiting upload',
                    uploaded: 'Ready to review',
                    accepted: 'Accepted',
                    sent_back: needsReview(item) ? 'Review and replacement pending' : 'Replacement requested',
                    waived: 'Waived',
                  }[item.status]
                }
              </strong>
              {active && needsReview(item) && <span className={muted}>Review pending files before waiving this item.</span>}
              {active && item.status !== 'waived' && !needsReview(item) && (
                <Button visual="secondary" onClick={() => decide(item.id, { action: 'waive' })}>
                  Waive item
                </Button>
              )}
            </div>
          </div>
          {item.instructions && <p>{item.instructions}</p>}
          {item.returns.map((file) => (
            <div key={file.id} className={css({
              display: 'grid', gap: '1', bg: 'status.warningSoft', color: 'status.warning',
              px: '4', py: '3', rounded: 'control',
            })}>
              <strong>File {file.slot} · v{file.version} · {file.name}</strong>
              <p>Requested change · {file.returnReason}</p>
            </div>
          ))}
          {item.files.slice().sort((a, b) =>
            Number(b.status === 'received') - Number(a.status === 'received')
          ).map((file) => {
            const src = '/api/requests/' + detail.id + '/files/' + file.id;
            return (
              <div
                key={file.id}
                className={css({
                  display: 'grid',
                  alignItems: 'start',
                  gap: '5',
                  gridTemplateColumns: {
                    mobile: 'minmax(0, 1fr)',
                    tablet: 'minmax(0, 3fr) minmax(230px, 2fr)',
                  },
                })}
              >
                <div
                  className={css({
                    bg: 'bg.canvas',
                    rounded: 'control',
                    overflow: 'hidden',
                    display: 'grid',
                    placeItems: 'center',
                  })}
                >
                  {file.mime === 'application/pdf' ? (
                    <iframe
                      className={css({ width: '100%', height: '420px' })}
                      title={file.name}
                      src={src + '#page=1'}
                    />
                  ) : (
                    <Image
                      unoptimized
                      width={640}
                      height={360}
                      className={css({
                        objectFit: 'contain',
                        maxW: '100%',
                        height: 'auto',
                        maxH: '360px',
                      })}
                      alt={file.name}
                      src={src}
                    />
                  )}
                </div>
                <div className={stack}>
                  <p className={muted}>
                    File {file.slot} · v{file.version}
                    {file.version > 1 && ' · Replacement'}
                    {file.status === 'received' && item.status !== 'waived' && ' · Ready to review'}
                  </p>
                  <a
                    className={css({
                      color: 'action.primary',
                      fontWeight: 'semibold',
                      textDecoration: 'underline',
                      textUnderlineOffset: '3px',
                    })}
                    href={src}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {file.name} ↗
                  </a>
                  {file.previousReason && file.status === 'received' && (
                    <div className={css({
                      display: 'grid', gap: '1', borderLeftWidth: '3px', borderColor: 'action.primary', pl: '3',
                    })}>
                      <span className={muted}>Your feedback on v{file.version - 1}</span>
                      <p>{file.previousReason}</p>
                    </div>
                  )}
                  <div className={row}>
                    {file.status === 'accepted' && item.status !== 'accepted' && (
                      <strong>Accepted</strong>
                    )}
                    {active && item.status !== 'waived' && (
                      <>
                        {file.status === 'received' && (
                          <Button
                            onClick={() => decide(item.id, { action: 'accept', submissionId: file.id })}
                          >
                            Accept
                          </Button>
                        )}
                        <Button visual="secondary" onClick={() => setReturning(file.id)}>
                          Send back
                        </Button>
                      </>
                    )}
                  </div>
                  {active && returning === file.id && item.status !== 'waived' && (
                    <form
                      className={stack}
                      onSubmit={(e) => {
                        e.preventDefault();
                        const reason = String(new FormData(e.currentTarget).get('reason')).trim();
                        if (reason)
                          decide(item.id, { action: 'send_back', submissionId: file.id, reason });
                      }}
                    >
                      <label>
                        Reason for replacement
                        <TextInput name="reason" maxLength={1000} required pattern=".*\S.*" />
                      </label>
                      <div className={row}>
                        <Button type="submit">Request replacement</Button>
                        <Button visual="secondary" onClick={() => setReturning('')}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      ))}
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
