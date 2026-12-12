import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { css } from '../../../styled-system/css';
import { copy } from './copy';
import { heading, panel, row } from './owner-types';
import type { Detail, Draft, Rule } from './owner-types';

const fields = css({
  display: 'grid',
  gap: '3',
  gridTemplateColumns: { mobile: 'minmax(0, 1fr)', tablet: 'minmax(0, 2fr) minmax(0, 1fr)' },
  '& label': { display: 'grid', gap: '1.5', textStyle: 'label', minW: '0' },
});
const unit = 1048576;
const blank: Rule = {
  title: '',
  instructions: '',
  maxFiles: 1,
  maxBytes: 10 * unit,
  required: true,
  sensitive: false,
  allowedTypes: Object.keys(copy.types),
};

export function RequestBuilder({ draft, save }: { draft?: Detail; save: (input: Draft) => void }) {
  const [items, setItems] = useState(() =>
    (draft?.items ?? [blank]).map((rule, key) => ({ rule, key })),
  );
  const next = useRef(items.length);
  const drag = useRef<number | null>(null);
  const [error, setError] = useState('');
  const [days] = useState(() =>
    draft ? Math.max(1, Math.ceil((Date.parse(draft.expiresAt) - Date.now()) / 86400000)) : 7,
  );

  function move(from: number, to: number) {
    const updated = [...items];
    updated.splice(to, 0, ...updated.splice(from, 1));
    setItems(updated);
  }

  return (
    <form
      aria-label="Request builder"
      className={css({
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: '5',
        '& input[type=checkbox]': {
          accentColor: 'action.primary',
          width: '4',
          height: '4',
          verticalAlign: 'middle',
        },
      })}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const rules = items.map(({ key }) => ({
          title: String(data.get(key + '-title')).trim(),
          instructions: String(data.get(key + '-instructions')),
          allowedTypes: data.getAll(key + '-types').map(String),
          maxFiles: Number(data.get(key + '-files')),
          maxBytes: Math.round(Number(data.get(key + '-size')) * unit),
          required: data.has(key + '-required'),
          sensitive: data.has(key + '-sensitive'),
        }));
        if (rules.some((rule) => !rule.allowedTypes.length))
          return setError('Choose at least one file type for each item.');
        setError('');
        save({
          title: String(data.get('title')).trim(),
          expiresInDays: Number(data.get('days')),
          items: rules,
        });
      }}
    >
      <div className={fields}>
        <label>
          Request title
          <TextInput
            name="title"
            required
            maxLength={160}
            pattern=".*\S.*"
            defaultValue={draft?.title}
          />
        </label>
        <label>
          Expires in days
          <TextInput name="days" type="number" min={1} max={365} defaultValue={days} required />
        </label>
      </div>
      <p className={css({ textStyle: 'small', color: 'fg.muted' })}>
        Add one required item per deliverable. For two required portraits, create two items.
        Maximum files only limits how many files each item can hold.
      </p>
      {items.map(({ key, rule }, index) => (
        <fieldset
          key={key}
          className={panel}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (drag.current !== null) move(drag.current, index);
            drag.current = null;
          }}
        >
          <legend className={heading}>Item {index + 1}</legend>
          <div className={row}>
            <span
              className={css({ cursor: 'grab', color: 'fg.muted', mr: 'auto' })}
              draggable
              onDragStart={(e) => {
                drag.current = index;
                e.dataTransfer.setData('text/plain', String(index));
              }}
              onDragEnd={() => {
                drag.current = null;
              }}
            >
              ⠿ Drag to reorder
            </span>
            <Button visual="secondary" disabled={!index} onClick={() => move(index, index - 1)}>
              Move up
            </Button>
            <Button
              visual="secondary"
              disabled={index === items.length - 1}
              onClick={() => move(index, index + 1)}
            >
              Move down
            </Button>
            <Button
              visual="danger"
              disabled={items.length === 1}
              onClick={() => setItems(items.filter((i) => i.key !== key))}
            >
              Remove item
            </Button>
          </div>
          <div className={fields}>
            <label>
              Item title
              <TextInput
                name={key + '-title'}
                required
                maxLength={160}
                pattern=".*\S.*"
                defaultValue={rule.title}
              />
            </label>
            <label>
              Instructions
              <TextInput
                name={key + '-instructions'}
                maxLength={2000}
                defaultValue={rule.instructions}
              />
            </label>
          </div>
          <div className={row}>
            <strong>File types</strong>
            {Object.entries(copy.types).map(([type, label]) => (
              <label key={type}>
                <input
                  type="checkbox"
                  name={key + '-types'}
                  value={type}
                  defaultChecked={rule.allowedTypes.includes(type)}
                />{' '}
                {label}
              </label>
            ))}
          </div>
          <div
            className={css({
              display: 'grid',
              gap: '3',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              maxW: '420px',
              '& label': { display: 'grid', gap: '1.5', textStyle: 'label', minW: '0' },
            })}
          >
            <label>
              Maximum files
              <TextInput
                type="number"
                min={1}
                max={10}
                required
                name={key + '-files'}
                defaultValue={rule.maxFiles}
              />
            </label>
            <label>
              MiB per file
              <TextInput
                type="number"
                min={1 / unit}
                max={20}
                step="any"
                required
                name={key + '-size'}
                defaultValue={rule.maxBytes / unit}
              />
            </label>
          </div>
          <div className={row}>
            <label>
              <input type="checkbox" name={key + '-required'} defaultChecked={rule.required} /> Required
            </label>
            <label>
              <input type="checkbox" name={key + '-sensitive'} defaultChecked={rule.sensitive} />{' '}
              Sensitive
            </label>
          </div>
        </fieldset>
      ))}
      {error && <p role="alert">{error}</p>}
      <div className={row}>
        <Button
          visual="secondary"
          disabled={items.length >= 50}
          onClick={() => setItems([...items, { key: next.current++, rule: blank }])}
        >
          Add item
        </Button>
        <Button type="submit">Save draft</Button>
      </div>
    </form>
  );
}
