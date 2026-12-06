import type { BaseQueryApi } from '@reduxjs/toolkit/query';
import { router } from 'expo-router';

import { AuthStorageKey } from '../constants/auth';
import Storage from '../utils/storage';

import { createAuthenticatedBaseQuery } from './base-query';

const mockFetch = jest.fn();
let mockOptions: {
  baseUrl: string;
  prepareHeaders: (headers: Headers) => Promise<Headers>;
};

jest.mock('@reduxjs/toolkit/query/react', () => ({
  fetchBaseQuery: (options: typeof mockOptions) => {
    mockOptions = options;

    return mockFetch;
  },
}));

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
}));

jest.mock('../utils/storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), deleteItem: jest.fn() },
}));

const dispatch = jest.fn();
const api = { dispatch } as unknown as BaseQueryApi;

describe('createAuthenticatedBaseQuery', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should target the resource under the API URL', () => {
    createAuthenticatedBaseQuery('products');

    expect(mockOptions.baseUrl).toBe(
      `${process.env.EXPO_PUBLIC_API_URL}/products`,
    );
  });

  it('should send the stored token, and nothing without one', async () => {
    createAuthenticatedBaseQuery('products');

    jest.mocked(Storage.getItem).mockResolvedValueOnce('token-1');
    const withToken = await mockOptions.prepareHeaders(new Headers());
    jest.mocked(Storage.getItem).mockResolvedValueOnce(null);
    const withoutToken = await mockOptions.prepareHeaders(new Headers());

    expect(Storage.getItem).toHaveBeenCalledWith(AuthStorageKey.AccessToken);
    expect(withToken.get('Authorization')).toBe('Bearer token-1');
    expect(withoutToken.has('Authorization')).toBe(false);
  });

  it('should sign out and open sign-in on 401, still returning the error', async () => {
    const result = { error: { status: 401, data: {} } };
    mockFetch.mockResolvedValue(result);

    await expect(
      createAuthenticatedBaseQuery('users')('/me', api, {}),
    ).resolves.toBe(result);

    expect(Storage.deleteItem).toHaveBeenCalledWith(AuthStorageKey.AccessToken);
    expect(dispatch).toHaveBeenCalledWith({
      type: 'user/setMe',
      payload: null,
    });
    expect(router.replace).toHaveBeenCalledWith('/auth/sign-in');
  });

  it.each([
    [{ data: { success: true } }],
    [{ error: { status: 422, data: {} } }],
    [{ error: { status: 'FETCH_ERROR', error: 'offline' } }],
  ])('should pass %p through untouched', async (result) => {
    mockFetch.mockResolvedValue(result);

    await expect(
      createAuthenticatedBaseQuery('products')('/', api, {}),
    ).resolves.toBe(result);

    expect(Storage.deleteItem).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
