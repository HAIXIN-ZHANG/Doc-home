import { css } from '../../../styled-system/css';
import { heading, muted, row } from './owner-types';
import type { Summary } from './owner-types';

const date = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
const labels = { draft: 'Draft', sent: 'Sent', complete: 'Complete', revoked: 'Revoked' };

function countItems(count: number, label: string) {
  return count > 0 ? count + (count === 1 ? ' item ' : ' items ') + label : '';
}

export function itemCounts({ accepted, waived, outstanding, awaitingReview, optionalPending: optional }: Summary) {
  return [
    countItems(awaitingReview, 'to review'),
    countItems(outstanding, 'awaiting upload'),
    countItems(accepted, 'accepted'),
    countItems(waived, 'waived'),
    countItems(optional, 'optional and pending'),
  ]
    .filter(Boolean)
    .join(' · ');
}

export function RequestSummary({ request, detail = false }: { request: Summary; detail?: boolean }) {
  const { title, status, total, awaitingReview } = request;
  const hasQueue = status === 'complete' && awaitingReview > 0;
  const counts = itemCounts(request);
  const Title = detail ? 'h3' : 'span';
  const Wrapper = detail ? 'div' : 'span';
  return (
    <Wrapper className={css({ display: 'grid', minW: '0', gap: '2', overflowWrap: 'anywhere' })}>
      <Title className={row}>
        <span className={detail ? css({ textStyle: 'pageTitle' }) : heading}>{title}</span>
        <span
          className={
            status === 'complete' && !hasQueue
              ? css({
                  textStyle: 'label',
                  color: 'status.success',
                  bg: 'bg.accentSubtle',
                  px: '2',
                  py: '1',
                  rounded: 'control',
                })
              : muted
          }
        >
          {hasQueue ? 'Required items covered · Review pending' : labels[status]}
        </span>
      </Title>
      <span className={muted}>
        {status === 'draft' ? total + (total === 1 ? ' item' : ' items') : counts}
        {status !== 'revoked' && (
          <span className={css({ display: { mobile: 'block', tablet: 'inline' } })}>
            <span className={css({ display: { mobile: 'none', tablet: 'inline' } })}> · </span>
            Expires {date.format(new Date(request.expiresAt))}
          </span>
        )}
      </span>
    </Wrapper>
  );
}
