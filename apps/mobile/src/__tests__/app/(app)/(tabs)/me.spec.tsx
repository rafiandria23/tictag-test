// Route specs live outside src/app: expo-router turns every file there into a route.
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import MeTabScreen from '../../../../app/(app)/(tabs)/me';
import { AuthStorageKey } from '../../../../constants/auth';
import Storage from '../../../../utils/storage';

const ME = {
  _id: 'u1',
  first_name: 'Maestro',
  last_name: 'Tester',
  email: 'maestro@example.com',
};

const mockReplace = jest.fn();
const mockDispatch = jest.fn();
const mockMe = jest.fn();
let mockMeStatus: Record<string, unknown> = {};
let mockState: { user: { me: Record<string, unknown> | null } } = {
  user: { me: null },
};

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

jest.mock('../../../../hooks/store', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (state: unknown) => unknown) =>
    selector(mockState),
}));

jest.mock('../../../../services/user', () => ({
  userApi: {
    useLazyMeQuery: () => [mockMe, mockMeStatus],
  },
}));

jest.mock('../../../../utils/storage', () => ({
  __esModule: true,
  default: { deleteItem: jest.fn() },
}));

describe('MeTabScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState = { user: { me: ME } };
    mockMeStatus = { isLoading: false, isFetching: false, isError: false };
  });

  it('should fetch the signed-in user when the store has none', async () => {
    mockState = { user: { me: null } };
    mockMe.mockReturnValue({ unwrap: () => Promise.resolve({ data: ME }) });
    await render(<MeTabScreen />);

    await waitFor(() =>
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'user/setMe',
        payload: ME,
      }),
    );
  });

  it('should show an error when fetching the user fails', async () => {
    const error = { status: 'FETCH_ERROR', error: 'Network request failed' };
    mockState = { user: { me: null } };
    mockMeStatus = { ...mockMeStatus, isError: true, error };
    mockMe.mockReturnValue({ unwrap: () => Promise.reject(error) });
    await render(<MeTabScreen />);

    expect(
      await screen.findByText(
        'Cannot reach the server. Check your connection and try again.',
      ),
    ).toBeTruthy();
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('should show the user without fetching again', async () => {
    await render(<MeTabScreen />);

    expect(screen.getByText('MT')).toBeTruthy();
    expect(screen.getByText('Maestro Tester')).toBeTruthy();
    expect(screen.getByText('maestro@example.com')).toBeTruthy();
    expect(mockMe).not.toHaveBeenCalled();
  });

  it('should handle a user without a last name', async () => {
    mockState = { user: { me: { ...ME, last_name: undefined } } };
    await render(<MeTabScreen />);

    expect(screen.getByText('M')).toBeTruthy();
    expect(screen.getByText('Maestro')).toBeTruthy();
  });

  it('should forget the token and open sign-in on sign out', async () => {
    await render(<MeTabScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith('/auth/sign-in'),
    );
    expect(Storage.deleteItem).toHaveBeenCalledWith(AuthStorageKey.AccessToken);
  });
});
