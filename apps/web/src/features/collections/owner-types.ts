import { css } from '../../../styled-system/css';

export type Rule = {
  title: string;
  instructions: string;
  maxFiles: number;
  maxBytes: number;
  allowedTypes: string[];
  required: boolean;
  sensitive: boolean;
};
export type Draft = { title: string; expiresInDays: number; items: Rule[] };
export type Summary = {
  id: string;
  title: string;
  status: 'draft' | 'sent' | 'complete' | 'revoked';
  accepted: number;
  waived: number;
  awaitingReview: number;
  optionalPending: number;
  outstanding: number;
  total: number;
  expiresAt: string;
};
type FileVersion = { id: string; name: string; slot: number; version: number };
export type Submission = FileVersion & { previousReason: string | null; mime: string; status: 'received' | 'accepted' };
type ReturnedFile = FileVersion & { returnReason: string };
export type Detail = Summary & {
  hasCode: boolean;
  items: (Rule & { id: string; status: string; reason: string | null; files: Submission[]; returns: ReturnedFile[] })[];
};
export type Decision =
  | { action: 'waive' }
  | { action: 'accept'; submissionId: string }
  | { action: 'send_back'; submissionId: string; reason: string };

export const stack = css({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: '4',
  minW: '0',
  overflowWrap: 'anywhere',
});
export const row = css({ display: 'flex', gap: '3', flexWrap: 'wrap', alignItems: 'center' });
export const panel = css({
  display: 'grid',
  gap: '3',
  minW: '0',
  gridTemplateColumns: 'minmax(0, 1fr)',
  p: '4',
  rounded: 'row',
  borderWidth: '1px',
  borderColor: 'border',
});
export const heading = css({ textStyle: 'heading' });
export const muted = css({ textStyle: 'small', color: 'fg.muted' });
