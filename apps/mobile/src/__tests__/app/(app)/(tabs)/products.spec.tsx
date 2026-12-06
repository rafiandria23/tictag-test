// Route specs live outside src/app: expo-router turns every file there into a route.
import { fireEvent, render, screen } from '@testing-library/react-native';

import ProductsTabScreen from '../../../../app/(app)/(tabs)/products';

const mockPush = jest.fn();
const mockFetchNextPage = jest.fn();
const mockRefetch = jest.fn();
let mockQuery: Record<string, unknown> = {};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('../../../../services/product', () => ({
  productApi: {
    useReadAllInfiniteQuery: () => mockQuery,
  },
}));

const product = (id: string, name: string) => ({
  _id: id,
  name,
  description: `${name} description`,
});

const query = (overrides: Record<string, unknown> = {}) => ({
  data: {
    pages: [
      { data: [product('p1', 'Phone A')] },
      { data: [product('p2', 'Phone B')] },
    ],
  },
  isFetching: false,
  isFetchingNextPage: false,
  isError: false,
  hasNextPage: false,
  fetchNextPage: mockFetchNextPage,
  refetch: mockRefetch,
  ...overrides,
});

const list = () => screen.getByTestId('products-list');

describe('ProductsTabScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery = query();
  });

  it('should list the products of every loaded page', async () => {
    await render(<ProductsTabScreen />);

    expect(screen.getByText('Phone A')).toBeTruthy();
    expect(screen.getByText('Phone B')).toBeTruthy();
    expect(
      screen.queryByText('Could not load products. Pull down to retry.'),
    ).toBeNull();
  });

  it('should open a product when its card is pressed', async () => {
    await render(<ProductsTabScreen />);

    await fireEvent.press(screen.getByText('Phone B'));

    expect(mockPush).toHaveBeenCalledWith('/products/p2');
  });

  it('should show an error when loading fails', async () => {
    mockQuery = query({ data: undefined, isError: true });
    await render(<ProductsTabScreen />);

    expect(
      screen.getByText('Could not load products. Pull down to retry.'),
    ).toBeTruthy();
  });

  it('should load the next page at the end of the list', async () => {
    mockQuery = query({ hasNextPage: true });
    await render(<ProductsTabScreen />);

    await fireEvent(list(), 'endReached');

    expect(mockFetchNextPage).toHaveBeenCalled();
  });

  it('should not load more while a request is in flight or nothing is left', async () => {
    mockQuery = query({ hasNextPage: true, isFetching: true });
    const { rerender } = await render(<ProductsTabScreen />);

    await fireEvent(list(), 'endReached');

    mockQuery = query({ hasNextPage: false });
    await rerender(<ProductsTabScreen />);

    await fireEvent(list(), 'endReached');

    expect(mockFetchNextPage).not.toHaveBeenCalled();
  });

  it('should refetch from the first page on pull-to-refresh', async () => {
    await render(<ProductsTabScreen />);

    await fireEvent(list(), 'refresh');

    expect(mockRefetch).toHaveBeenCalledWith({ refetchCachedPages: false });
  });
});
