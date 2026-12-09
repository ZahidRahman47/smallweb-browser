import { Types } from 'mongoose';
import { decodeCursor, encodeCursor } from './history-cursor.js';

describe('history cursor', () => {
  it('round-trips', () => {
    const cursor = { at: new Date('2026-12-01T09:15:00.000Z'), id: new Types.ObjectId() };
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });

  it.each(['', 'not-a-cursor', Buffer.from('2026-12-01|nope').toString('base64url')])(
    'rejects %j',
    (value) => {
      expect(decodeCursor(value)).toBeNull();
    },
  );

  it('rejects a bad date', () => {
    const value = Buffer.from(`yesterday|${new Types.ObjectId().toHexString()}`).toString(
      'base64url',
    );
    expect(decodeCursor(value)).toBeNull();
  });
});
