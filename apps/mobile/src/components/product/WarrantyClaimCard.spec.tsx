import { fireEvent, render, screen } from '@testing-library/react-native';

import type { WarrantyClaim } from '../../interfaces/product';
import { WarrantyClaimStatus } from '../../constants/product';

import WarrantyClaimCard from './WarrantyClaimCard';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const claim = (status: WarrantyClaimStatus) =>
  ({
    _id: 'c1',
    name: 'Cracked screen',
    description: 'The screen cracked on its own.',
    status,
  }) as WarrantyClaim;

describe('WarrantyClaimCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    [WarrantyClaimStatus.Pending, 'Pending'],
    [WarrantyClaimStatus.Approved, 'Approved'],
    [WarrantyClaimStatus.Rejected, 'Rejected'],
  ])('should show the claim with its %s status', async (status, label) => {
    await render(<WarrantyClaimCard warrantyClaim={claim(status)} />);

    expect(screen.getByText('Cracked screen')).toBeTruthy();
    expect(screen.getByText('The screen cracked on its own.')).toBeTruthy();
    expect(screen.getByText(label)).toBeTruthy();
  });

  it('should open the claim when pressed', async () => {
    await render(
      <WarrantyClaimCard warrantyClaim={claim(WarrantyClaimStatus.Pending)} />,
    );

    await fireEvent.press(screen.getByText('Cracked screen'));

    expect(mockPush).toHaveBeenCalledWith('/warranty-claims/c1');
  });
});
