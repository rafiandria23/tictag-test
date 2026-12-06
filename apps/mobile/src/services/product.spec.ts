import { getNextReadAllPage } from './product';

// The page logic never touches storage; the real module loads native modules jest-expo can't provide.
jest.mock('../utils/storage', () => ({}));

const page = (count: number, total: number) => ({
  success: true,
  timestamp: '2026-01-01T00:00:00.000Z',
  metadata: { total },
  data: Array.from({ length: count }, (_, index) => index),
});

describe('getNextReadAllPage', () => {
  it('should ask for the next page while fewer items than total are loaded', () => {
    const pages = [page(10, 25), page(10, 25)];

    expect(getNextReadAllPage(pages[1], pages, 2)).toBe(3);
  });

  it('should stop once every item is loaded', () => {
    const pages = [page(10, 25), page(10, 25), page(5, 25)];

    expect(getNextReadAllPage(pages[2], pages, 3)).toBeUndefined();
  });

  it('should stop when the list is empty', () => {
    const pages = [page(0, 0)];

    expect(getNextReadAllPage(pages[0], pages, 1)).toBeUndefined();
  });

  it('should stop on an empty page even if total says more exist', () => {
    const pages = [page(10, 30), page(0, 30)];

    expect(getNextReadAllPage(pages[1], pages, 2)).toBeUndefined();
  });
});
