import { OmitType, ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum } from 'class-validator';
import { Transform } from 'class-transformer';

import { WarrantyClaimStatus } from '../product.constant';

import { ReadAllWarrantyClaimsDto } from './read-all-warranty-claims.dto';

export class CustomerReadAllWarrantyClaimsDto extends OmitType(
  ReadAllWarrantyClaimsDto,
  ['product', 'submitted_by', 'confirmed_by', 'status'],
) {
  // No `pending` default (unlike staff): customers track every claim until it is confirmed and after.
  @ApiProperty({
    required: false,
    enum: WarrantyClaimStatus,
  })
  @IsEnum(WarrantyClaimStatus)
  @Transform(({ value }) => value?.trim())
  @IsString()
  @IsOptional()
  public readonly status?: WarrantyClaimStatus;
}
