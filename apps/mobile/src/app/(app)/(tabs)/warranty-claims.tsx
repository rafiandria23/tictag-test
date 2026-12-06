import type { FC } from 'react';
import { useMemo } from 'react';
import { FlatList } from 'react-native';
import { ActivityIndicator, HelperText } from 'react-native-paper';

import type { ReadAllWarrantyClaimsPayload } from '../../../types/product';
import { SortDirection } from '../../../constants/api';
import { WarrantyClaimSortProperty } from '../../../constants/product';
import { warrantyClaimApi } from '../../../services/product';

import WarrantyClaimCard from '../../../components/product/WarrantyClaimCard';

const readAllPayload: Omit<ReadAllWarrantyClaimsPayload, 'page'> = {
  sort: SortDirection.Desc,
  sort_by: WarrantyClaimSortProperty.UpdatedAt,
};

const WarrantyClaimsTabScreen: FC = () => {
  const {
    data,
    isFetching,
    isFetchingNextPage,
    isError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = warrantyClaimApi.useReadAllInfiniteQuery(readAllPayload, {
    refetchOnMountOrArgChange: true,
  });

  const warrantyClaims = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  return (
    <FlatList
      testID="warranty-claims-list"
      data={warrantyClaims}
      keyExtractor={(warrantyClaim) => warrantyClaim._id}
      onEndReached={() => {
        if (hasNextPage && !isFetching) {
          fetchNextPage();
        }
      }}
      refreshing={isFetching && !isFetchingNextPage}
      onRefresh={() => {
        refetch({ refetchCachedPages: false });
      }}
      renderItem={({ item: warrantyClaim }) => (
        <WarrantyClaimCard warrantyClaim={warrantyClaim} />
      )}
      ListHeaderComponent={
        isError ? (
          <HelperText type="error">
            Could not load warranty claims. Pull down to retry.
          </HelperText>
        ) : undefined
      }
      ListFooterComponent={
        isFetchingNextPage ? <ActivityIndicator /> : undefined
      }
      contentContainerStyle={{
        padding: 16,
        gap: 16,
      }}
    />
  );
};

export default WarrantyClaimsTabScreen;
