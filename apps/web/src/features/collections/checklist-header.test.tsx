import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { ChecklistHeader, FileDetails } from './checklist-header';
import type { PublicItem } from './public-upload';
import { copy } from './copy';

const file = { name: 'Riverside guide.pdf', createdAt: '2026-12-13T02:10:00Z', slot: 1, version: 1 };
const item: PublicItem = {
  id: 'guide', title: 'Guide', required: true, status: 'sent_back', instructions: '',
  files: [{ ...file, status: 'accepted' }],
  returns: [{ ...file, slot: 2, id: 'target', reason: 'Include the cover' }],
  count: 1, maxFiles: 3, maxBytes: 1024, allowedTypes: ['application/pdf'],
};

it('labels active files separately from the required-item progress bar', () => {
  render(<ChecklistHeader items={[
    item,
    { ...item, id: 'other', required: false, status: 'uploaded', returns: [], files: [{ ...file, status: 'received' }] },
    { ...item, id: 'waived', status: 'waived', returns: [], files: [] },
  ]} />);
  expect(screen.getByText('1 file approved · 1 file to replace · 1 file awaiting review')).toBeVisible();
  const progress = screen.getByRole('progressbar', { name: 'Required items submitted or waived' });
  expect(progress).toHaveAttribute('aria-valuenow', '1');
  expect(progress).toHaveAttribute('aria-valuemax', '2');
  expect(screen.getByText('Required items · 1 of 2 submitted or waived')).toBeVisible();
});

it('keeps a file limit out of progress and closes the item after approval', () => {
  render(<ChecklistHeader items={[{ ...item, status: 'accepted', returns: [] }]} />);
  expect(screen.getByText('Review complete')).toBeVisible();
  expect(screen.getByText('1 file approved')).toBeVisible();
  expect(screen.getByText('Required items · 1 of 1 submitted or waived')).toBeVisible();
  expect(copy.rules('PDF', 1024, 3)).toContain('Up to 3 files');
  expect(copy.rules('PDF', 1024, 3)).not.toContain('received');
});

it('shows the original file name and local upload time without a thumbnail', () => {
  render(<FileDetails file={file} />);
  expect(screen.getByTitle(file.name)).toHaveTextContent(file.name);
  expect(screen.getByText(/Uploaded/)).toHaveAttribute('datetime', file.createdAt);
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});
