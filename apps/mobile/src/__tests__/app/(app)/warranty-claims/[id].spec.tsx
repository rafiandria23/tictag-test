// Route specs live outside src/app: expo-router turns every file there into a route.
import { fireEvent, render, screen } from '@testing-library/react-native';

import WarrantyClaimDetailsScreen from '../../../../app/(app)/warranty-claims/[id]';

const ERROR_MESSAGE = 'Could not load the warranty claim. Pull down to retry.';

const mockPush = jest.fn();
let mockQuery: Record<string, unknown> = {};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useLocalSearchParams: () => ({ id: 'c1' }),
}));

jest.mock('../../../../services/product', () => ({
  warrantyClaimApi: {
    useReadByIdQuery: () => mockQuery,
  },
}));

const query = (overrides: Record<string, unknown> = {}) => ({
  data: {
    data: {
      _id: 'c1',
      name: 'Cracked screen',
      description: 'The screen cracked on its own.',
      status: 'pending',
      product: {
        _id: 'p1',
        name: 'Maestro Phone',
        description: 'Seeded for tests.',
      },
    },
  },
  isFetching: false,
  isError: false,
  refetch: jest.fn(),
  ...overrides,
});

describe('WarrantyClaimDetailsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery = query();
  });

  it('should show the claim, its status and its product', async () => {
    await render(<WarrantyClaimDetailsScreen />);

    expect(screen.getByText('Cracked screen')).toBeTruthy();
    expect(screen.getByText('Pending')).toBeTruthy();
    expect(screen.getByText('The screen cracked on its own.')).toBeTruthy();
    expect(screen.getByText('Maestro Phone')).toBeTruthy();
    expect(screen.getByText(ERROR_MESSAGE)).not.toBeVisible();
  });

  it('should open the product from its card', async () => {
    await render(<WarrantyClaimDetailsScreen />);

    await fireEvent.press(screen.getByText('Maestro Phone'));

    expect(mockPush).toHaveBeenCalledWith('/products/p1');
  });

  it('should show an error when loading fails', async () => {
    mockQuery = query({ data: undefined, isError: true });
    await render(<WarrantyClaimDetailsScreen />);

    expect(screen.getByText(ERROR_MESSAGE)).toBeVisible();
    expect(screen.queryByText('Cracked screen')).toBeNull();
  });
});
