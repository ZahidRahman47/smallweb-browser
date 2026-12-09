import {
  FRAME_MESSAGE_SOURCE,
  MAX_HREF_LENGTH,
  MAX_SCROLL_Y,
  parseFrameMessage,
} from './frame-messages';

const navigate = (href: unknown) => ({ source: FRAME_MESSAGE_SOURCE, type: 'navigate', href });

describe('parseFrameMessage', () => {
  it('accepts a well-formed navigate message', () => {
    expect(parseFrameMessage(navigate('harbour.zz'))).toEqual({
      type: 'navigate',
      href: 'harbour.zz',
    });
  });

  it('drops only the extra fields of an otherwise valid message', () => {
    expect(parseFrameMessage({ ...navigate('a.zz'), evil: true })).toEqual({
      type: 'navigate',
      href: 'a.zz',
    });
  });

  it('accepts a scroll position', () => {
    expect(parseFrameMessage({ source: FRAME_MESSAGE_SOURCE, type: 'scroll', y: 420.6 })).toEqual({
      type: 'scroll',
      y: 421,
    });
  });

  it.each([-1, Infinity, NaN, MAX_SCROLL_Y + 1, '100'])('rejects a scroll position of %p', (y) => {
    expect(parseFrameMessage({ source: FRAME_MESSAGE_SOURCE, type: 'scroll', y })).toBeNull();
  });

  it.each([
    ['null', null],
    ['a string', 'navigate'],
    ['a number', 42],
    ['a message from something else', { type: 'navigate', href: 'a.zz' }],
    ['an unknown type', { source: FRAME_MESSAGE_SOURCE, type: 'eval', href: 'a.zz' }],
    ['a non-string href', navigate({ toString: () => 'a.zz' })],
    ['an empty href', navigate('')],
    ['an over-long href', navigate('a'.repeat(MAX_HREF_LENGTH + 1))],
  ])('rejects %s', (_name, data) => {
    expect(parseFrameMessage(data)).toBeNull();
  });
});
