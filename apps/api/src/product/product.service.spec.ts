import { UnprocessableEntityException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';

import { CommonService } from '../common/common.service';
import { SortDirection } from '../common/common.constant';

import {
  ProductSortProperty,
  WarrantyClaimSortProperty,
  WarrantyClaimStatus,
} from './product.constant';
import { Product } from './schemas/product.schema';
import { WarrantyClaim } from './schemas/warranty-claim.schema';
import { ProductService } from './product.service';

const productId = '64b000000000000000000001';
const customerId = '64b000000000000000000002';
const staffId = '64b000000000000000000003';
const claimId = '64b000000000000000000004';

const claimPopulate = [
  { path: 'product' },
  { path: 'submitted_by', select: '-password' },
  { path: 'confirmed_by', select: '-password' },
];

// Chainable stand-in for a Mongoose query: every builder method returns itself.
const chain = (value: unknown) => {
  const query: Record<string, jest.Mock> = {};

  for (const method of [
    'select',
    'skip',
    'limit',
    'sort',
    'populate',
    'lean',
  ]) {
    query[method] = jest.fn(() => query);
  }
  query.exec = jest.fn().mockResolvedValue(value);

  return query;
};

describe('ProductService', () => {
  let service: ProductService;
  let productModel: Record<
    'create' | 'findById' | 'find' | 'countDocuments' | 'updateOne',
    jest.Mock
  >;
  let warrantyClaimModel: Record<
    'create' | 'findById' | 'find' | 'countDocuments',
    jest.Mock
  >;

  beforeEach(async () => {
    productModel = {
      create: jest.fn(),
      findById: jest.fn(),
      find: jest.fn(),
      countDocuments: jest.fn(),
      updateOne: jest.fn(),
    };
    warrantyClaimModel = {
      create: jest.fn(),
      findById: jest.fn(),
      find: jest.fn(),
      countDocuments: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: getModelToken(Product.name), useValue: productModel },
        {
          provide: getModelToken(WarrantyClaim.name),
          useValue: warrantyClaimModel,
        },
        {
          provide: CommonService,
          useValue: { successTimestamp: jest.fn((payload) => payload) },
        },
      ],
    }).compile();

    service = module.get(ProductService);
  });

  it('should create a product from the whitelisted fields', async () => {
    productModel.create.mockResolvedValue({ _id: productId });

    await service.create({
      name: 'Phone',
      description: 'A phone',
      extra: 'ignored',
    } as never);
    expect(productModel.create).toHaveBeenCalledWith({
      name: 'Phone',
      description: 'A phone',
    });
  });

  describe('readAll', () => {
    it('should turn non-pagination fields into case-insensitive filters and page the results', async () => {
      const query = chain([{ _id: productId }]);
      productModel.find.mockReturnValue(query);
      productModel.countDocuments.mockResolvedValue(21);

      await expect(
        service.readAll({
          page: 3,
          page_size: 10,
          sort: SortDirection.Desc,
          sort_by: ProductSortProperty.Id,
          name: 'pho',
        }),
      ).resolves.toEqual({
        metadata: { total: 21 },
        data: [{ _id: productId }],
      });

      const filters = { name: /pho/i };
      expect(productModel.countDocuments).toHaveBeenCalledWith(filters);
      expect(productModel.find).toHaveBeenCalledWith(filters);
      expect(query.skip).toHaveBeenCalledWith(20);
      expect(query.limit).toHaveBeenCalledWith(10);
      expect(query.sort).toHaveBeenCalledWith({ _id: SortDirection.Desc });
    });

    it('should match filter values literally, not as patterns', async () => {
      productModel.find.mockReturnValue(chain([]));
      productModel.countDocuments.mockResolvedValue(0);

      await service.readAll({
        page: 1,
        page_size: 10,
        sort: SortDirection.Asc,
        sort_by: ProductSortProperty.Id,
        name: 'a(b.*',
      });

      expect(productModel.find).toHaveBeenCalledWith({ name: /a\(b\.\*/i });
    });

    it('should not filter when only pagination and sort are given', async () => {
      const query = chain([]);
      productModel.find.mockReturnValue(query);
      productModel.countDocuments.mockResolvedValue(0);

      await service.readAll({
        page: 1,
        page_size: 10,
        sort: SortDirection.Asc,
        sort_by: ProductSortProperty.CreatedAt,
      });

      expect(productModel.find).toHaveBeenCalledWith({});
      expect(query.sort).toHaveBeenCalledWith({
        created_at: SortDirection.Asc,
      });
    });
  });

  describe('update', () => {
    const payload = { name: 'Phone 2', description: 'Newer' };

    it('should update without upserting', async () => {
      productModel.updateOne.mockReturnValue(chain({ modifiedCount: 1 }));

      await expect(service.update(productId, payload)).resolves.toBeUndefined();
      expect(productModel.updateOne).toHaveBeenCalledWith(
        { _id: productId },
        payload,
        { upsert: false },
      );
    });

    it('should throw 422 when nothing was modified', async () => {
      productModel.updateOne.mockReturnValue(chain({ modifiedCount: 0 }));

      await expect(service.update(productId, payload)).rejects.toThrow(
        new UnprocessableEntityException('Product does not exist!'),
      );
    });
  });

  describe('delete', () => {
    it('should delete a product without warranty claims', async () => {
      const deleteOne = jest.fn(() => chain(undefined));
      const product = { _id: new Types.ObjectId(productId), deleteOne };
      productModel.findById.mockReturnValue(chain(product));
      warrantyClaimModel.countDocuments.mockResolvedValue(0);

      await service.delete(productId);

      expect(productModel.findById).toHaveBeenCalledWith(productId);
      expect(warrantyClaimModel.countDocuments).toHaveBeenCalledWith({
        product: product._id,
      });
      expect(deleteOne).toHaveBeenCalled();
    });

    it('should keep a product that has warranty claims and throw 422', async () => {
      const deleteOne = jest.fn(() => chain(undefined));
      productModel.findById.mockReturnValue(
        chain({ _id: new Types.ObjectId(productId), deleteOne }),
      );
      warrantyClaimModel.countDocuments.mockResolvedValue(2);

      await expect(service.delete(productId)).rejects.toThrow(
        new UnprocessableEntityException('Product has warranty claims!'),
      );
      expect(deleteOne).not.toHaveBeenCalled();
    });

    it('should throw 422 when the product does not exist', async () => {
      productModel.findById.mockReturnValue(chain(null));

      await expect(service.delete(productId)).rejects.toThrow(
        new UnprocessableEntityException('Product is not found!'),
      );
      expect(warrantyClaimModel.countDocuments).not.toHaveBeenCalled();
    });
  });

  describe('createWarrantyClaim', () => {
    const payload = {
      name: 'Broken screen',
      description: 'Cracked',
      product: productId,
    };

    it('should create a claim for the caller and populate it without passwords', async () => {
      const product = { _id: new Types.ObjectId(productId) };
      const populated = { _id: claimId };
      const populate = jest.fn().mockResolvedValue(populated);
      productModel.findById.mockReturnValue(chain(product));
      warrantyClaimModel.create.mockResolvedValue({ populate });

      await expect(
        service.createWarrantyClaim(customerId, payload),
      ).resolves.toEqual({ data: populated });
      expect(warrantyClaimModel.create).toHaveBeenCalledWith({
        name: 'Broken screen',
        description: 'Cracked',
        product: product._id,
        submitted_by: new Types.ObjectId(customerId),
      });
      expect(populate).toHaveBeenCalledWith(claimPopulate);
    });

    it('should throw 422 when the product does not exist', async () => {
      productModel.findById.mockReturnValue(chain(null));

      await expect(
        service.createWarrantyClaim(customerId, payload),
      ).rejects.toThrow(
        new UnprocessableEntityException('Product does not exist!'),
      );
      expect(warrantyClaimModel.create).not.toHaveBeenCalled();
    });
  });

  it('readWarrantyClaimById should populate refs without passwords', () => {
    const query = chain(null);
    warrantyClaimModel.findById.mockReturnValue(query);

    expect(service.readWarrantyClaimById(claimId)).toBe(query);
    expect(warrantyClaimModel.findById).toHaveBeenCalledWith(claimId);
    expect(query.populate).toHaveBeenCalledWith(claimPopulate);
  });

  it('readAllWarrantyClaims should cast ref filters to ObjectId and strings to RegExp', async () => {
    const query = chain([{ _id: claimId }]);
    warrantyClaimModel.find.mockReturnValue(query);
    warrantyClaimModel.countDocuments.mockResolvedValue(1);

    await expect(
      service.readAllWarrantyClaims({
        page: 1,
        page_size: 5,
        sort: SortDirection.Asc,
        sort_by: WarrantyClaimSortProperty.ConfirmedAt,
        status: WarrantyClaimStatus.Pending,
        name: 'screen (2)',
        product: productId,
        submitted_by: customerId,
      }),
    ).resolves.toEqual({ metadata: { total: 1 }, data: [{ _id: claimId }] });

    const filters = {
      status: /pending/i,
      name: /screen \(2\)/i,
      product: new Types.ObjectId(productId),
      submitted_by: new Types.ObjectId(customerId),
    };
    expect(warrantyClaimModel.countDocuments).toHaveBeenCalledWith(filters);
    expect(warrantyClaimModel.find).toHaveBeenCalledWith(filters);
    expect(query.skip).toHaveBeenCalledWith(0);
    expect(query.limit).toHaveBeenCalledWith(5);
    expect(query.sort).toHaveBeenCalledWith({
      confirmed_at: SortDirection.Asc,
    });
    expect(query.populate).toHaveBeenCalledWith(claimPopulate);
  });

  describe('confirmWarrantyClaim', () => {
    it('should confirm a pending claim once', async () => {
      const claim = {
        status: WarrantyClaimStatus.Pending,
        save: jest.fn().mockResolvedValue(undefined),
      };
      warrantyClaimModel.findById.mockReturnValue(chain(claim));

      await expect(
        service.confirmWarrantyClaim(
          claimId,
          WarrantyClaimStatus.Approved,
          staffId,
        ),
      ).resolves.toBeUndefined();
      expect(claim).toMatchObject({
        status: WarrantyClaimStatus.Approved,
        confirmed_by: new Types.ObjectId(staffId),
      });
      expect(claim).toHaveProperty('confirmed_at');
      expect(claim.save).toHaveBeenCalled();
    });

    it('should refuse a claim that is already confirmed', async () => {
      const claim = { status: WarrantyClaimStatus.Rejected, save: jest.fn() };
      warrantyClaimModel.findById.mockReturnValue(chain(claim));

      await expect(
        service.confirmWarrantyClaim(
          claimId,
          WarrantyClaimStatus.Approved,
          staffId,
        ),
      ).rejects.toThrow(
        new UnprocessableEntityException('Warranty claim is already rejected!'),
      );
      expect(claim.save).not.toHaveBeenCalled();
    });

    it('should throw 422 when the claim does not exist', async () => {
      warrantyClaimModel.findById.mockReturnValue(chain(null));

      await expect(
        service.confirmWarrantyClaim(
          claimId,
          WarrantyClaimStatus.Approved,
          staffId,
        ),
      ).rejects.toThrow(
        new UnprocessableEntityException('Warranty claim does not exist!'),
      );
    });
  });
});
