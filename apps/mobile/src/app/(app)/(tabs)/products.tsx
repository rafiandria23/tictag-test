import type { FC } from 'react';
import { useMemo } from 'react';
import { FlatList } from 'react-native';
import { ActivityIndicator, HelperText } from 'react-native-paper';

import type { ReadAllProductsPayload } from '../../../types/product';
import { SortDirection } from '../../../constants/api';
import { ProductSortProperty } from '../../../constants/product';
import { productApi } from '../../../services/product';

import ProductCard from '../../../components/product/ProductCard';

const readAllPayload: Omit<ReadAllProductsPayload, 'page'> = {
  sort: SortDirection.Desc,
  sort_by: ProductSortProperty.CreatedAt,
};

const ProductsTabScreen: FC = () => {
  const {
    data,
    isFetching,
    isFetchingNextPage,
    isError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = productApi.useReadAllInfiniteQuery(readAllPayload, {
    refetchOnMountOrArgChange: true,
  });

  const products = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  return (
    <FlatList
      testID="products-list"
      data={products}
      keyExtractor={(product) => product._id}
      onEndReached={() => {
        if (hasNextPage && !isFetching) {
          fetchNextPage();
        }
      }}
      refreshing={isFetching && !isFetchingNextPage}
      onRefresh={() => {
        refetch({ refetchCachedPages: false });
      }}
      renderItem={({ item: product }) => <ProductCard product={product} />}
      ListHeaderComponent={
        isError ? (
          <HelperText type="error">
            Could not load products. Pull down to retry.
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

export default ProductsTabScreen;
