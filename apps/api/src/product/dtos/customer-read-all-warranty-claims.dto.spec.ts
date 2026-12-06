import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { WarrantyClaimStatus } from '../product.constant';

import { CustomerReadAllWarrantyClaimsDto } from './customer-read-all-warranty-claims.dto';
import { ReadAllWarrantyClaimsDto } from './read-all-warranty-claims.dto';

describe('CustomerReadAllWarrantyClaimsDto', () => {
  it('should not default status, unlike the staff list', () => {
    expect(
      plainToInstance(CustomerReadAllWarrantyClaimsDto, {}).status,
    ).toBeUndefined();
    expect(plainToInstance(ReadAllWarrantyClaimsDto, {}).status).toBe(
      WarrantyClaimStatus.Pending,
    );
  });

  it('should accept a known status and reject an unknown one', async () => {
    const valid = plainToInstance(CustomerReadAllWarrantyClaimsDto, {
      status: WarrantyClaimStatus.Approved,
    });
    const invalid = plainToInstance(CustomerReadAllWarrantyClaimsDto, {
      status: 'lost',
    });

    expect(await validate(valid)).toHaveLength(0);
    expect((await validate(invalid)).map((error) => error.property)).toEqual([
      'status',
    ]);
  });
});
