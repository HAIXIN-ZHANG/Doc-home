import { expect, it, jest } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RequestBuilder } from './request-builder';
import { RequestSummary } from './request-summary';
import { RequestReview } from './request-review';
import type { Detail } from './owner-types';

it('keeps item rules with their titles when added, reordered by keyboard and removed', async () => {
  const user = userEvent.setup();
  const save = jest.fn();
  render(<RequestBuilder save={save} />);
  await user.type(screen.getByLabelText('Request title'), 'Records');
  await user.type(screen.getByLabelText('Item title'), 'Report');
  await user.click(screen.getByRole('button', { name: 'Add item' }));
  const second = within(screen.getByRole('group', { name: 'Item 2' }));
  await user.type(second.getByLabelText('Item title'), 'Photo');
  await user.click(second.getByLabelText('Sensitive'));
  await user.click(second.getByLabelText('PDF'));
  second.getByRole('button', { name: 'Move up' }).focus();
  await user.keyboard('{Enter}');
  expect(screen.getAllByLabelText('Item title')[0]).toHaveValue('Photo');
  await user.click(screen.getAllByRole('button', { name: 'Remove item' })[1]);
  await user.click(screen.getByRole('button', { name: 'Save draft' }));
  expect(save).toHaveBeenCalledWith({
    title: 'Records',
    expiresInDays: 7,
    items: [
      expect.objectContaining({
        title: 'Photo',
        sensitive: true,
        allowedTypes: ['image/jpeg', 'image/png'],
      }),
    ],
  });
});

it('previews page one and sends only the chosen decision with a required reason', async () => {
  const user = userEvent.setup();
  const decide = jest.fn();
  const detail: Detail = {
    id: 'req',
    status: 'sent',
    title: 'Records',
    accepted: 0,
    waived: 0,
    awaitingReview: 1,
    optionalPending: 0,
    outstanding: 0,
    total: 1,
    hasCode: false,
    expiresAt: '2030-01-01',
    items: [
      {
        id: 'item',
        status: 'uploaded',
        reason: null,
        title: 'Report',
        instructions: '',
        required: true,
        sensitive: true,
        maxBytes: 1024,
        maxFiles: 1,
        allowedTypes: ['application/pdf'],
        returns: [],
        files: [{ previousReason: null, slot: 1, version: 1, id: 'file', name: 'Site.pdf', mime: 'application/pdf', status: 'received' }],
      },
    ],
  };
  const { rerender } = render(<RequestReview detail={detail} active decide={decide} />);
  expect(screen.getByTitle('Site.pdf')).toHaveAttribute('src', '/api/requests/req/files/file#page=1');
  await user.click(screen.getByText('Send back'));
  await user.click(screen.getByText('Request replacement'));
  expect(decide).not.toHaveBeenCalled();
  await user.type(screen.getByLabelText('Reason for replacement'), 'Missing page');
  await user.click(screen.getByText('Request replacement'));
  expect(decide).toHaveBeenLastCalledWith('item', {
    action: 'send_back',
    submissionId: 'file',
    reason: 'Missing page',
  });
  await user.click(screen.getByText('Cancel'));
  await user.click(screen.getByText('Accept'));
  expect(decide).toHaveBeenLastCalledWith('item', { action: 'accept', submissionId: 'file' });
  expect(screen.queryByText('Waive item')).not.toBeInTheDocument();
  await user.click(screen.getByText('Instructions and item settings'));
  expect(screen.getByText(/Review pending files/)).toBeVisible();
  detail.items[0].status = 'accepted';
  detail.items[0].files[0].status = 'accepted';
  rerender(<RequestReview detail={detail} active decide={decide} />);
  await user.click(screen.getByText('Waive item'));
  detail.items[0].status = 'waived';
  rerender(<RequestReview detail={detail} active decide={decide} />);
  expect(screen.getByText('Approved files')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Download Site.pdf' })).toBeVisible();
  expect(decide).toHaveBeenLastCalledWith('item', { action: 'waive' });
});

it('distinguishes required coverage from pending optional review', () => {
  render(<RequestSummary request={{
    id: 'request', title: 'Website', status: 'complete', accepted: 1, waived: 0, awaitingReview: 1,
    optionalPending: 0, outstanding: 0, total: 2, expiresAt: '2030-01-01',
  }} />);
  expect(screen.getByText(/Required items covered · Review pending/)).toBeVisible();
  expect(screen.queryByText('Complete')).not.toBeInTheDocument();
  expect(screen.getByText(/1 item to review · 1 item accepted/)).toBeVisible();
});

it('counts one item that needs both a review and a replacement without inventing a second item', () => {
  render(<RequestSummary request={{
    id: 'request', title: 'Website', status: 'sent', accepted: 0, waived: 0, awaitingReview: 1,
    optionalPending: 0, outstanding: 1, total: 1, expiresAt: '2030-01-01',
  }} />);
  expect(screen.getByText(/1 item to review · 1 item awaiting upload/)).toBeVisible();
  expect(screen.queryByText(/optional/)).not.toBeInTheDocument();
});
