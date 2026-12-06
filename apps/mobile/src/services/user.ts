import { createApi } from '@reduxjs/toolkit/query/react';

import type { SuccessTimestamp } from '../interfaces/api';
import type { User } from '../interfaces/user';

import { createAuthenticatedBaseQuery } from './base-query';

export const userApi = createApi({
  reducerPath: 'userApi',
  baseQuery: createAuthenticatedBaseQuery('users'),
  endpoints: (builder) => ({
    me: builder.query<SuccessTimestamp<undefined, User>, void>({
      query: () => ({
        method: 'GET',
        url: '/me',
      }),
    }),
  }),
});
