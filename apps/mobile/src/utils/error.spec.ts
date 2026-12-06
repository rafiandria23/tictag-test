import {
  DEFAULT_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
  getErrorMessage,
} from './error';

const apiError = (status: number, data: unknown) => ({
  status,
  data: { success: false, timestamp: '2026-01-01T00:00:00.000Z', data },
});

describe('getErrorMessage', () => {
  it('should return the message from the API envelope', () => {
    expect(
      getErrorMessage(apiError(422, { message: 'Password is wrong!' })),
    ).toBe('Password is wrong!');
  });

  it('should return the first message of a string list', () => {
    expect(
      getErrorMessage(
        apiError(400, { message: ['email must be an email', 'other'] }),
      ),
    ).toBe('email must be an email');
  });

  it('should return the first constraint of a validation-error array', () => {
    expect(
      getErrorMessage(
        apiError(400, [
          {
            property: 'email',
            children: [],
            constraints: { isEmail: 'Email is invalid!' },
          },
        ]),
      ),
    ).toBe('Email is invalid!');
  });

  it('should fall back when the API message is empty', () => {
    expect(getErrorMessage(apiError(422, { message: '' }))).toBe(
      DEFAULT_ERROR_MESSAGE,
    );
  });

  it('should explain a network failure', () => {
    expect(
      getErrorMessage({
        status: 'FETCH_ERROR',
        error: 'TypeError: Network request failed',
      }),
    ).toBe(NETWORK_ERROR_MESSAGE);
  });

  it('should fall back for a non-JSON response', () => {
    expect(
      getErrorMessage({
        status: 'PARSING_ERROR',
        originalStatus: 404,
        data: '',
        error: 'x',
      }),
    ).toBe(DEFAULT_ERROR_MESSAGE);
  });

  it('should fall back for anything else', () => {
    expect(getErrorMessage(new Error('boom'))).toBe(DEFAULT_ERROR_MESSAGE);
    expect(getErrorMessage(undefined)).toBe(DEFAULT_ERROR_MESSAGE);
  });
});
