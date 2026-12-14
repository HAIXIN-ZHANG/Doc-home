import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { ChecklistHeader, FileDetails } from './checklist-header';
import type { PublicItem } from './public-upload';
import { ChecklistItem } from './checklist-item';
import { copy } from './copy';

const file = { name: 'Riverside guide.pdf', createdAt: '2026-12-13T02:10:00Z', slot: 1, version: 1 };
const item: PublicItem = {
  id: 'guide',
  title: 'Guide',
  required: true,
  status: 'sent_back',
  instructions: '',
  files: [{ ...file, status: 'accepted' }],
  returns: [{ ...file, slot: 2, id: 'target', reason: 'Include the cover' }],
  count: 1,
  maxFiles: 3,
  maxBytes: 1024,
  allowedTypes: ['application/pdf'],
};

it('labels approvals separately from required item coverage', () => {
  render(
    <ChecklistHeader
      items={[
        item,
        {
          ...item,
          id: 'other',
          required: false,
          status: 'uploaded',
          returns: [],
          files: [{ ...file, status: 'received' }],
        },
        { ...item, id: 'waived', status: 'waived', returns: [], files: [] },
      ]}
    />,
  );
  expect(screen.getByText('1 file approved · 1 file to replace · 1 file awaiting review')).toBeVisible();
  expect(screen.getByText('One more to replace')).toBeVisible();
  expect(screen.getByText('Required items · 1 of 2 submitted or waived')).toBeVisible();
});

it('keeps a file limit out of progress and closes the item after approval', () => {
  const accepted = { ...item, status: 'accepted' as const, returns: [] };
  render(
    <>
      <ChecklistHeader items={[accepted]} />
      <ChecklistItem item={accepted} base="/api" refresh={async () => {}} owner="Studio" single />
    </>,
  );
  expect(screen.getByText('All files approved')).toBeVisible();
  expect(screen.getByText('1 of 1 approved')).toBeVisible();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '1');
  expect(copy.rules('PDF', 1024, 3)).toContain('Up to 3 files');
  expect(copy.rules('PDF', 1024, 3)).not.toContain('received');
});

it('shows the original file name and local upload time without a thumbnail', () => {
  render(<FileDetails file={file} />);
  expect(screen.getByTitle(file.name)).toHaveTextContent(file.name);
  expect(screen.getByTitle(/Uploaded/)).toHaveAttribute('datetime', file.createdAt);
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});

it('counts each current slot once after a partial replacement and keeps the correction first', () => {
  const partial: PublicItem = {
    ...item,
    maxFiles: 5,
    files: [...item.files, { ...file, name: 'Updated.pdf', slot: 3, version: 2, status: 'received' }],
  };
  render(<ChecklistItem item={partial} base="/api" refresh={async () => {}} owner="Studio" single />);
  const bar = screen.getByRole('progressbar', { name: 'Guide approvals' });
  expect(bar).toHaveAttribute('aria-valuenow', '1');
  expect(bar).toHaveAttribute('aria-valuemax', '3');
  expect(screen.getAllByRole('group')[0]).toHaveAccessibleName('File 2 · v1');
  expect(screen.getByText('Studio will review this version.')).toBeVisible();
});
