import type { FC } from 'react';
import { useCallback } from 'react';
import { ScrollView, RefreshControl } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Text, Divider, Button, HelperText } from 'react-native-paper';

import type { Product } from '../../../interfaces/product';
import { productApi } from '../../../services/product';

const ProductDetailsScreen: FC = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: Product['_id'] }>();
  const { data, isFetching, isError, refetch } = productApi.useReadByIdQuery(
    id,
    {
      refetchOnMountOrArgChange: true,
    },
  );
  const product = data?.data ?? null;

  const handleWarrantyClaim = useCallback(() => {
    router.push({
      pathname: '/warranty-claims/create',
      params: {
        product: product?._id,
      },
    });
  }, [router, product]);

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        padding: 32,
        gap: 32,
      }}
      refreshControl={
        <RefreshControl
          refreshing={isFetching}
          onRefresh={() => {
            refetch();
          }}
        />
      }
    >
      <HelperText type="error" visible={isError}>
        Could not load the product. Pull down to retry.
      </HelperText>

      {product && (
        <>
          <Text variant="titleMedium">{product.name}</Text>

          <Text variant="bodyMedium">{product.description}</Text>

          <Divider />

          <Button mode="contained-tonal" onPress={handleWarrantyClaim}>
            Claim warranty
          </Button>
        </>
      )}
    </ScrollView>
  );
};

export default ProductDetailsScreen;
