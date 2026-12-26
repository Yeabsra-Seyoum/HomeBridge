import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  confirmSent,
  dayLabel,
  mergeStored,
  touchConversation,
  type ChatMessage,
} from '../src/features/messages/lib/thread.ts';

const message = (over: Partial<ChatMessage>): ChatMessage => ({
  id: 'm1',
  conversationId: 'c1',
  mine: true,
  text: 'Hello',
  sentAt: '2026-12-26T09:00:00.000Z',
  read: false,
  ...over,
});
const ids = (thread: ChatMessage[]) => thread.map((item) => item.id);

test('a sent message appears once when the event beats the acknowledgement', () => {
  const sending = message({ id: 'local-1', status: 'sending' });
  const afterEvent = mergeStored([sending], [message({ id: 'm1' })]);
  assert.deepEqual(ids(afterEvent), ['m1']);
  assert.deepEqual(
    ids(confirmSent(afterEvent, 'local-1', message({ id: 'm1' }))),
    ['m1'],
  );
});

test('and once when the acknowledgement comes first', () => {
  const sending = message({ id: 'local-1', status: 'sending' });
  const afterAck = confirmSent([sending], 'local-1', message({ id: 'm1' }));
  assert.deepEqual(ids(mergeStored(afterAck, [message({ id: 'm1' })])), ['m1']);
});

test('confirming one of two identical messages keeps the other', () => {
  const thread = ['local-1', 'local-2'].map((id) =>
    message({ id, status: 'sending' }),
  );
  const next = confirmSent(thread, 'local-1', message({ id: 'm1' }));
  assert.deepEqual(ids(next), ['m1', 'local-2']);
});

test('stored messages are ordered by time, unsent ones stay last', () => {
  const next = mergeStored(
    [message({ id: 'local-1', text: 'Unsent', status: 'failed' })],
    [
      message({ id: 'b', mine: false, sentAt: '2026-12-26T10:00:00.000Z' }),
      message({ id: 'a', mine: false, sentAt: '2026-12-26T08:00:00.000Z' }),
    ],
  );
  assert.deepEqual(ids(next), ['a', 'b', 'local-1']);
});

test('a new message moves its conversation to the top and counts as unread', () => {
  const conversation = (id: string) => ({
    id,
    name: id,
    initials: id,
    listing: null,
    preview: null,
    lastAt: '2026-12-25T09:00:00.000Z',
    unread: 0,
  });
  const next = touchConversation(
    [conversation('c1'), conversation('c2')],
    message({ conversationId: 'c2', mine: false }),
    { countUnread: true },
  );
  assert.deepEqual(
    next.map((item) => [item.id, item.unread, item.preview]),
    [
      ['c2', 1, 'Hello'],
      ['c1', 0, null],
    ],
  );
});

test('day labels use Addis Ababa days', () => {
  const now = new Date('2026-12-26T09:00:00.000Z');
  // 21:30 UTC is already the next day in Addis Ababa (UTC+3).
  assert.equal(dayLabel('2026-12-25T21:30:00.000Z', now), 'Today');
  assert.equal(dayLabel('2026-12-25T20:30:00.000Z', now), 'Yesterday');
  assert.equal(dayLabel('2026-12-20T09:00:00.000Z', now), '20 Dec 2026');
});
