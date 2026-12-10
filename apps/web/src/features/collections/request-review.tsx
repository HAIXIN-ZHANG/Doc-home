import Image from 'next/image';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { css } from '../../../styled-system/css';
import { heading, muted, panel, row, stack } from './owner-types';
import type { Decision, Detail } from './owner-types';

export function RequestReview({ detail, active, decide }: {
  detail: Detail; active: boolean; decide: (id: string, decision: Decision) => void;
}) {
  const [returning, setReturning] = useState('');
  return <div className={stack}>{detail.items.map(item => <section key={item.id} className={panel}>
    <h4 className={heading}>{item.title}</h4>
    <p className={muted}>{item.status.replace('_', ' ')} · {item.required ? 'Required' : 'Optional'}{item.sensitive && ' · Sensitive'}</p>
    {item.instructions && <p>{item.instructions}</p>}
    {item.reason && <p>Requested change · {item.reason}</p>}
    {item.files.map(file => {
      const src = '/api/requests/' + detail.id + '/files/' + file.id;
      return <div key={file.id} className={stack}>
        <a href={src} target="_blank" rel="noreferrer">{file.name} ↗</a>
        {file.mime === 'application/pdf'
          ? <iframe className={css({ width: '100%', height: '420px' })} title={file.name} src={src + '#page=1'} />
          : <Image unoptimized width={640} height={360} className={css({ objectFit: 'contain', maxW: '100%', height: 'auto', maxH: '360px' })}
              alt={file.name} src={src} />}
        <div className={row}>
          {file.status === 'accepted' && <strong>Accepted</strong>}
          {active && item.status !== 'waived' && <>
            {file.status === 'received' && <Button onClick={() => decide(item.id, { action: 'accept', submissionId: file.id })}>Accept</Button>}
            <Button visual="secondary" onClick={() => setReturning(file.id)}>Send back</Button>
          </>}
        </div>
        {active && returning === file.id && item.status !== 'waived' && <form className={stack} onSubmit={e => {
          e.preventDefault();
          const reason = String(new FormData(e.currentTarget).get('reason')).trim();
          if (reason) decide(item.id, { action: 'send_back', submissionId: file.id, reason });
        }}>
          <label>Reason for replacement<TextInput name="reason" maxLength={1000} required pattern=".*\S.*" /></label>
          <div className={row}>
            <Button type="submit">Request replacement</Button>
            <Button visual="secondary" onClick={() => setReturning('')}>Cancel</Button>
          </div>
        </form>}
      </div>;
    })}
    {active && !['accepted', 'waived'].includes(item.status) && <div>
      <Button visual="secondary" onClick={() => decide(item.id, { action: 'waive' })}>Waive item</Button>
    </div>}
  </section>)}</div>;
}

export function Share({ title, link, code }: { title: string; link: string; code: string }) {
  const [notice, setNotice] = useState('');
  const message = 'Please upload the files for “' + title + '” here: ' + link + (code ? ' I’ll share the code separately.' : '');
  return <div className={panel}>
    <p>Copy these now. The link and code cannot be retrieved later.</p>
    {Object.entries({ link, code, message }).map(([name, value]) => value && <div key={name} className={row}>
      <TextInput readOnly aria-label={'Share ' + name} value={value} onFocus={e => e.target.select()} />
      <Button visual="secondary" onClick={async () => {
        try { await navigator.clipboard.writeText(value); setNotice('Copied ' + name + '.'); }
        catch { setNotice('Select the text and copy it manually.'); }
      }}>Copy {name}</Button>
    </div>)}
    <p role="status">{notice}</p>
  </div>;
}
