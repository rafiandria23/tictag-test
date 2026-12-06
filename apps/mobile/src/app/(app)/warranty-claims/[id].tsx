import type { FC } from 'react';
import { ScrollView, RefreshControl, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Text, Divider, HelperText } from 'react-native-paper';

import type { WarrantyClaim } from '../../../interfaces/product';
import { warrantyClaimApi } from '../../../services/product';

import ProductCard from '../../../components/product/ProductCard';
import WarrantyClaimStatusChip from '../../../components/product/WarrantyClaimStatusChip';

const WarrantyClaimDetailsScreen: FC = () => {
  const { id } = useLocalSearchParams<{ id: WarrantyClaim['_id'] }>();
  const { data, isFetching, isError, refetch } =
    warrantyClaimApi.useReadByIdQuery(id, {
      refetchOnMountOrArgChange: true,
    });
  const warrantyClaim = data?.data ?? null;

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
        Could not load the warranty claim. Pull down to retry.
      </HelperText>

      {warrantyClaim && (
        <>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 32,
            }}
          >
            <View style={{ flexGrow: 0.8 }}>
              <Text variant="titleMedium">{warrantyClaim.name}</Text>
            </View>

            <View>
              <WarrantyClaimStatusChip status={warrantyClaim.status} />
            </View>
          </View>

          <Divider />

          <Text variant="bodyMedium">{warrantyClaim.description}</Text>

          <ProductCard product={warrantyClaim.product} />
        </>
      )}
    </ScrollView>
  );
};

export default WarrantyClaimDetailsScreen;
