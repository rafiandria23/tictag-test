import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import type { SuccessTimestamp, ReadAllMetadata } from '../interfaces/api';
import type {
  Product,
  WarrantyClaim,
  CreateWarrantyClaimPayload,
} from '../interfaces/product';
import {
  ReadAllProductsPayload,
  ReadAllWarrantyClaimsPayload,
} from '../types/product';
import { AuthStorageKey } from '../constants/auth';
import Storage from '../utils/storage';

type ReadAllPage<T> = SuccessTimestamp<ReadAllMetadata, T[]>;

// Next page number while fewer items are loaded than the API's total; an empty page stops the scroll.
export const getNextReadAllPage = <T>(
  lastPage: ReadAllPage<T>,
  allPages: ReadAllPage<T>[],
  lastPageParam: number,
) => {
  const loaded = allPages.reduce((count, page) => count + page.data.length, 0);

  return lastPage.data.length > 0 && loaded < lastPage.metadata.total
    ? lastPageParam + 1
    : undefined;
};

export const productApi = createApi({
  reducerPath: 'productApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${process.env.EXPO_PUBLIC_API_URL}/products`,
    prepareHeaders: async (headers) => {
      const accessToken = await Storage.getItem(AuthStorageKey.AccessToken);

      if (accessToken !== null) {
        headers.set('Authorization', `Bearer ${accessToken}`);
      }

      return headers;
    },
  }),
  endpoints: (builder) => ({
    readById: builder.query<SuccessTimestamp<undefined, Product>, string>({
      query: (id) => ({
        method: 'GET',
        url: `/${id}`,
      }),
    }),
    readAll: builder.infiniteQuery<
      ReadAllPage<Product>,
      Omit<ReadAllProductsPayload, 'page'>,
      number
    >({
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: getNextReadAllPage,
      },
      query: ({ queryArg, pageParam }) => ({
        method: 'GET',
        url: '/',
        params: { ...queryArg, page: pageParam },
      }),
    }),
  }),
});

export const warrantyClaimApi = createApi({
  reducerPath: 'warrantyClaimApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${process.env.EXPO_PUBLIC_API_URL}/warranty-claims`,
    prepareHeaders: async (headers) => {
      const accessToken = await Storage.getItem(AuthStorageKey.AccessToken);

      if (accessToken !== null) {
        headers.set('Authorization', `Bearer ${accessToken}`);
      }

      return headers;
    },
  }),
  endpoints: (builder) => ({
    create: builder.mutation<
      SuccessTimestamp<undefined, WarrantyClaim>,
      CreateWarrantyClaimPayload
    >({
      query: (payload) => ({
        method: 'POST',
        url: '/',
        body: payload,
      }),
    }),
    readById: builder.query<SuccessTimestamp<undefined, WarrantyClaim>, string>(
      {
        query: (id) => ({
          method: 'GET',
          url: `/${id}`,
        }),
      },
    ),
    readAll: builder.infiniteQuery<
      ReadAllPage<WarrantyClaim>,
      Omit<ReadAllWarrantyClaimsPayload, 'page'>,
      number
    >({
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: getNextReadAllPage,
      },
      query: ({ queryArg, pageParam }) => ({
        method: 'GET',
        url: '/',
        params: { ...queryArg, page: pageParam },
      }),
    }),
  }),
});
