import _ from 'lodash';
import { Schema, SchemaFactory, Prop } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

import { User } from '../../user/schemas/user.schema';

import { WarrantyClaimStatus } from '../product.constant';
import { Product } from './product.schema';

export type WarrantyClaimDocument = HydratedDocument<WarrantyClaim>;

@Schema({
  collection: 'product_warranty_claims',
  timestamps: {
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
})
export class WarrantyClaim {
  @Prop({
    required: true,
  })
  name: string;

  @Prop({
    required: true,
  })
  description: string;

  @Prop({
    type: Types.ObjectId,
    ref: Product.name,
    required: true,
  })
  product: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    enum: _.values(WarrantyClaimStatus),
    default: WarrantyClaimStatus.Pending,
  })
  status: WarrantyClaimStatus;

  @Prop({
    type: Types.ObjectId,
    ref: User.name,
    required: true,
  })
  submitted_by: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: User.name,
    required: false,
    default: null,
  })
  confirmed_by: Types.ObjectId | null;

  @Prop({
    type: Date,
    required: false,
    default: null,
  })
  confirmed_at: Date | null;
}

export const WarrantyClaimSchema = SchemaFactory.createForClass(WarrantyClaim);
