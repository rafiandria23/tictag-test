// Route specs live outside src/app: expo-router turns every file there into a route.
import { fireEvent, render, screen } from '@testing-library/react-native';

import ProductDetailsScreen from '../../../../app/(app)/products/[id]';

const PRODUCT_ID = '6b14e65e56a1d0e9ffbec2af';
const ERROR_MESSAGE = 'Could not load the product. Pull down to retry.';

const mockPush = jest.fn();
let mockQuery: Record<string, unknown> = {};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useLocalSearchParams: () => ({ id: '6b14e65e56a1d0e9ffbec2af' }),
}));

jest.mock('../../../../services/product', () => ({
  productApi: {
    useReadByIdQuery: () => mockQuery,
  },
}));

const query = (overrides: Record<string, unknown> = {}) => ({
  data: {
    data: {
      _id: PRODUCT_ID,
      name: 'Maestro Phone',
      description: 'Seeded for tests.',
    },
  },
  isFetching: false,
  isError: false,
  refetch: jest.fn(),
  ...overrides,
});

describe('ProductDetailsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery = query();
  });

  it('should show the product', async () => {
    await render(<ProductDetailsScreen />);

    expect(screen.getByText('Maestro Phone')).toBeTruthy();
    expect(screen.getByText('Seeded for tests.')).toBeTruthy();
    expect(screen.getByText(ERROR_MESSAGE)).not.toBeVisible();
  });

  it('should open the claim form for this product', async () => {
    await render(<ProductDetailsScreen />);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Claim warranty' }),
    );

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/warranty-claims/create',
      params: { product: PRODUCT_ID },
    });
  });

  it('should show an error and no claim button when loading fails', async () => {
    mockQuery = query({ data: undefined, isError: true });
    await render(<ProductDetailsScreen />);

    expect(screen.getByText(ERROR_MESSAGE)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Claim warranty' })).toBeNull();
  });
});
