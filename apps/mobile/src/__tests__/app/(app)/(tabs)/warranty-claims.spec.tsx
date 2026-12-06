// Route specs live outside src/app: expo-router turns every file there into a route.
import { fireEvent, render, screen } from '@testing-library/react-native';

import WarrantyClaimsTabScreen from '../../../../app/(app)/(tabs)/warranty-claims';

const mockPush = jest.fn();
const mockFetchNextPage = jest.fn();
const mockRefetch = jest.fn();
let mockQuery: Record<string, unknown> = {};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('../../../../services/product', () => ({
  warrantyClaimApi: {
    useReadAllInfiniteQuery: () => mockQuery,
  },
}));

const claim = (id: string, name: string) => ({
  _id: id,
  name,
  description: `${name} description`,
});

const query = (overrides: Record<string, unknown> = {}) => ({
  data: {
    pages: [
      { data: [claim('c1', 'Cracked screen')] },
      { data: [claim('c2', 'Dead battery')] },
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

const list = () => screen.getByTestId('warranty-claims-list');

describe('WarrantyClaimsTabScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery = query();
  });

  it('should list the claims of every loaded page', async () => {
    await render(<WarrantyClaimsTabScreen />);

    expect(screen.getByText('Cracked screen')).toBeTruthy();
    expect(screen.getByText('Dead battery')).toBeTruthy();
    expect(
      screen.queryByText('Could not load warranty claims. Pull down to retry.'),
    ).toBeNull();
  });

  it('should open a claim when its card is pressed', async () => {
    await render(<WarrantyClaimsTabScreen />);

    await fireEvent.press(screen.getByText('Dead battery'));

    expect(mockPush).toHaveBeenCalledWith('/warranty-claims/c2');
  });

  it('should show an error when loading fails', async () => {
    mockQuery = query({ data: undefined, isError: true });
    await render(<WarrantyClaimsTabScreen />);

    expect(
      screen.getByText('Could not load warranty claims. Pull down to retry.'),
    ).toBeTruthy();
  });

  it('should load the next page at the end of the list', async () => {
    mockQuery = query({ hasNextPage: true });
    await render(<WarrantyClaimsTabScreen />);

    await fireEvent(list(), 'endReached');

    expect(mockFetchNextPage).toHaveBeenCalled();
  });

  it('should not load more while a request is in flight or nothing is left', async () => {
    mockQuery = query({ hasNextPage: true, isFetching: true });
    const { rerender } = await render(<WarrantyClaimsTabScreen />);

    await fireEvent(list(), 'endReached');

    mockQuery = query({ hasNextPage: false });
    await rerender(<WarrantyClaimsTabScreen />);

    await fireEvent(list(), 'endReached');

    expect(mockFetchNextPage).not.toHaveBeenCalled();
  });

  it('should refetch from the first page on pull-to-refresh', async () => {
    await render(<WarrantyClaimsTabScreen />);

    await fireEvent(list(), 'refresh');

    expect(mockRefetch).toHaveBeenCalledWith({ refetchCachedPages: false });
  });
});
