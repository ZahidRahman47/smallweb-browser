import { Types } from 'mongoose';

/**
 * Position in a person's history: the last visit of the previous page.
 *
 * Keyset pagination on (at, _id) rather than skip/offset: new visits arriving
 * while someone scrolls never shift the pages, so nothing is shown twice or
 * skipped, and each page is a single index range scan.
 */
export interface HistoryCursor {
  at: Date;
  id: Types.ObjectId;
}

export function encodeCursor(cursor: HistoryCursor): string {
  return Buffer.from(`${cursor.at.toISOString()}|${cursor.id.toHexString()}`).toString(
    'base64url',
  );
}

/** Null for anything that is not a cursor we produced. */
export function decodeCursor(value: string): HistoryCursor | null {
  const [iso, id, ...rest] = Buffer.from(value, 'base64url').toString('utf8').split('|');
  if (!iso || !id || rest.length > 0 || !Types.ObjectId.isValid(id)) return null;
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return null;
  return { at, id: new Types.ObjectId(id) };
}
