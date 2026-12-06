// Route specs live outside src/app: expo-router turns every file there into a route.
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import CreateWarrantyClaimScreen from '../../../../app/(app)/warranty-claims/create';

const PRODUCT_ID = '6b14e65e56a1d0e9ffbec2af';

const mockReplace = jest.fn();
const mockCreate = jest.fn();
let mockParams: { product?: string } = {};

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');

  return {
    useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
    useLocalSearchParams: () => mockParams,
    Redirect: ({ href }: { href: string }) => <Text>{`redirect:${href}`}</Text>,
  };
});

jest.mock('../../../../services/product', () => ({
  productApi: {
    useReadByIdQuery: () => ({
      data: {
        data: {
          _id: '6b14e65e56a1d0e9ffbec2af',
          name: 'Maestro Phone',
          description: 'Seeded for tests.',
        },
      },
    }),
  },
  warrantyClaimApi: {
    useCreateMutation: () => [mockCreate, { isLoading: false }],
  },
}));

const submit = () =>
  fireEvent.press(screen.getByRole('button', { name: 'Submit' }));

describe('CreateWarrantyClaimScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { product: PRODUCT_ID };
  });

  it('should show the chosen product', async () => {
    await render(<CreateWarrantyClaimScreen />);

    expect(screen.getByText('Maestro Phone')).toBeTruthy();
  });

  it('should file the claim against the product and open the claims list', async () => {
    mockCreate.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    await render(<CreateWarrantyClaimScreen />);

    await fireEvent.changeText(screen.getByTestId('name'), 'Broken screen');
    await fireEvent.changeText(
      screen.getByTestId('description'),
      'The screen cracked on its own.',
    );
    await submit();

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith('/warranty-claims'),
    );
    expect(mockCreate).toHaveBeenCalledWith({
      name: 'Broken screen',
      description: 'The screen cracked on its own.',
      product: PRODUCT_ID,
    });
  });

  it('should show a network error and stay on the form when filing fails', async () => {
    mockCreate.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 'FETCH_ERROR',
          error: 'Network request failed',
        }),
    });
    await render(<CreateWarrantyClaimScreen />);

    await fireEvent.changeText(screen.getByTestId('name'), 'Broken screen');
    await fireEvent.changeText(
      screen.getByTestId('description'),
      'The screen cracked on its own.',
    );
    await submit();

    expect(
      await screen.findByText(
        'Cannot reach the server. Check your connection and try again.',
      ),
    ).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('should show validation errors and not call the API for an empty form', async () => {
    await render(<CreateWarrantyClaimScreen />);

    await submit();

    expect(await screen.findByText('Name must not be empty!')).toBeTruthy();
    expect(screen.getByText('Description is invalid!')).toBeTruthy();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('should redirect to the products list without a product', async () => {
    mockParams = {};
    await render(<CreateWarrantyClaimScreen />);

    expect(screen.getByText('redirect:/products')).toBeTruthy();
  });
});
