import type {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query';
import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { router } from 'expo-router';

import { AuthStorageKey } from '../constants/auth';
import { userSlice } from '../stores/user';
import Storage from '../utils/storage';

/**
 * Base query for the authenticated APIs (`/<resource>` under EXPO_PUBLIC_API_URL).
 * Sends the stored token; on 401 (expired or invalid token) it signs the user out
 * and opens sign-in, then still returns the error to the caller.
 */
export const createAuthenticatedBaseQuery = (
  resource: string,
): BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> => {
  const baseQuery = fetchBaseQuery({
    baseUrl: `${process.env.EXPO_PUBLIC_API_URL}/${resource}`,
    prepareHeaders: async (headers) => {
      const accessToken = await Storage.getItem(AuthStorageKey.AccessToken);

      if (accessToken !== null) {
        headers.set('Authorization', `Bearer ${accessToken}`);
      }

      return headers;
    },
  });

  return async (args, api, extraOptions) => {
    const result = await baseQuery(args, api, extraOptions);

    if (result.error?.status === 401) {
      await Storage.deleteItem(AuthStorageKey.AccessToken);
      api.dispatch(userSlice.actions.setMe(null));
      router.replace('/auth/sign-in');
    }

    return result;
  };
};
