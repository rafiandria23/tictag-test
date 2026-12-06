// Route specs live outside src/app: expo-router turns every file there into a route.
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import SignUpScreen from '../../../app/auth/sign-up';
import { AuthStorageKey } from '../../../constants/auth';
import Storage from '../../../utils/storage';

const mockReplace = jest.fn();
const mockSignUp = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

jest.mock('../../../services/auth', () => ({
  authApi: {
    useSignUpMutation: () => [mockSignUp, { isLoading: false }],
  },
}));

jest.mock('../../../utils/storage', () => ({
  __esModule: true,
  default: { setItem: jest.fn() },
}));

const submit = () =>
  fireEvent.press(screen.getByRole('button', { name: 'Sign up' }));

describe('SignUpScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should sign up, store the token and go home', async () => {
    mockSignUp.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { access_token: 'token' } }),
    });
    await render(<SignUpScreen />);

    await fireEvent.changeText(screen.getByTestId('first_name'), 'Jane');
    await fireEvent.changeText(screen.getByTestId('last_name'), 'Doe');
    await fireEvent.changeText(screen.getByTestId('email'), 'Jane@Example.com');
    await fireEvent.changeText(screen.getByTestId('password'), 'secret123');
    await submit();

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    // The schema trims and lowercases the email before it is sent.
    expect(mockSignUp).toHaveBeenCalledWith({
      first_name: 'Jane',
      last_name: 'Doe',
      email: 'jane@example.com',
      password: 'secret123',
    });
    expect(Storage.setItem).toHaveBeenCalledWith(
      AuthStorageKey.AccessToken,
      'token',
    );
  });

  it('should show the API error and stay on the screen when sign-up fails', async () => {
    mockSignUp.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 422,
          data: { success: false, data: { message: 'User already exists!' } },
        }),
    });
    await render(<SignUpScreen />);

    await fireEvent.changeText(screen.getByTestId('first_name'), 'Jane');
    await fireEvent.changeText(screen.getByTestId('email'), 'jane@example.com');
    await fireEvent.changeText(screen.getByTestId('password'), 'secret123');
    await submit();

    expect(await screen.findByText('User already exists!')).toBeTruthy();
    expect(Storage.setItem).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('should show validation errors and not call the API for an empty form', async () => {
    await render(<SignUpScreen />);

    await submit();

    expect(
      await screen.findByText('First name must not be empty!'),
    ).toBeTruthy();
    expect(screen.getByText('Email is invalid!')).toBeTruthy();
    expect(
      screen.getByText('Password must have at least 6 characters!'),
    ).toBeTruthy();
    expect(mockSignUp).not.toHaveBeenCalled();
  });
});
