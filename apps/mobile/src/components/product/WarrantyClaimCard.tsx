import type { FC } from 'react';
import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { Card, Text } from 'react-native-paper';

import type { WarrantyClaim } from '../../interfaces/product';

import WarrantyClaimStatusChip from './WarrantyClaimStatusChip';

export interface WarrantyClaimCardProps {
  warrantyClaim: WarrantyClaim;
}

const WarrantyClaimCard: FC<WarrantyClaimCardProps> = ({ warrantyClaim }) => {
  const router = useRouter();

  const handleDetails = useCallback(() => {
    router.push(`/warranty-claims/${warrantyClaim._id}`);
  }, [router, warrantyClaim]);

  return (
    <Card onPress={handleDetails}>
      <Card.Title
        title={<Text variant="titleSmall">{warrantyClaim.name}</Text>}
        right={() => <WarrantyClaimStatusChip status={warrantyClaim.status} />}
        rightStyle={{ paddingRight: 16 }}
      />
      <Card.Content>
        <Text variant="bodySmall">{warrantyClaim.description}</Text>
      </Card.Content>
    </Card>
  );
};

export default WarrantyClaimCard;
