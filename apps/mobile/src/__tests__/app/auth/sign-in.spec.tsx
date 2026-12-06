// Route specs live outside src/app: expo-router turns every file there into a route.
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import SignInScreen from '../../../app/auth/sign-in';
import { AuthStorageKey } from '../../../constants/auth';
import Storage from '../../../utils/storage';

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockSignIn = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
}));

jest.mock('../../../services/auth', () => ({
  authApi: {
    useSignInMutation: () => [mockSignIn, { isLoading: false }],
  },
}));

jest.mock('../../../utils/storage', () => ({
  __esModule: true,
  default: { setItem: jest.fn() },
}));

// Paper's default testID; the sign-in inputs set none, so order is email, password.
const inputs = () => screen.getAllByTestId('text-input-outlined');
const submit = () =>
  fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

const fillAndSubmit = async (email: string, password: string) => {
  const [emailInput, passwordInput] = inputs();
  await fireEvent.changeText(emailInput, email);
  await fireEvent.changeText(passwordInput, password);
  await submit();
};

describe('SignInScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should store the token and go home after signing in', async () => {
    mockSignIn.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { access_token: 'token' } }),
    });
    await render(<SignInScreen />);

    await fillAndSubmit('jane@example.com', 'secret123');

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
    expect(mockSignIn).toHaveBeenCalledWith({
      email: 'jane@example.com',
      password: 'secret123',
    });
    expect(Storage.setItem).toHaveBeenCalledWith(
      AuthStorageKey.AccessToken,
      'token',
    );
  });

  it('should show validation errors and not call the API for an empty form', async () => {
    await render(<SignInScreen />);

    await submit();

    expect(await screen.findByText('Email is invalid!')).toBeTruthy();
    expect(
      screen.getByText('Password must have at least 6 characters!'),
    ).toBeTruthy();
    expect(mockSignIn).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('should show the API error and stay on the screen when sign-in fails', async () => {
    mockSignIn.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 422,
          data: { success: false, data: { message: 'Password is wrong!' } },
        }),
    });
    await render(<SignInScreen />);

    await fillAndSubmit('jane@example.com', 'secret123');

    expect(await screen.findByText('Password is wrong!')).toBeTruthy();
    expect(Storage.setItem).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('should open the sign-up screen', async () => {
    await render(<SignInScreen />);

    await fireEvent.press(screen.getByText('Create an account'));

    expect(mockPush).toHaveBeenCalledWith('/auth/sign-up');
  });
});
