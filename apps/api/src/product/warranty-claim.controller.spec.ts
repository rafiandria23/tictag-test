import { UnprocessableEntityException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';

import { CommonService } from '../common/common.service';
import { SortDirection } from '../common/common.constant';
import { UserRole } from '../user/user.constant';
import { CaslMetadataKey } from '../casl/casl.constant';
import { PolicyHandler } from '../casl/casl.interface';
import { AbilityFactory } from '../casl/factories/ability.factory';
import { PolicyGuard } from '../casl/guards/policy.guard';

import {
  WarrantyClaimSortProperty,
  WarrantyClaimStatus,
} from './product.constant';
import { WarrantyClaimController } from './warranty-claim.controller';
import { ProductService } from './product.service';

const customerId = '64b000000000000000000002';
const otherCustomerId = '64b000000000000000000005';

const allows = (method: keyof WarrantyClaimController, role: UserRole) => {
  const handlers: PolicyHandler[] = Reflect.getMetadata(
    CaslMetadataKey.CheckPolicy,
    WarrantyClaimController.prototype[method],
  );
  const ability = new AbilityFactory().createForUser({ id: 'user-id', role });

  return handlers.every((handler) =>
    typeof handler === 'function' ? handler(ability) : handler.handle(ability),
  );
};

describe('WarrantyClaimController', () => {
  const authUser = { id: customerId, role: UserRole.Customer };

  let controller: WarrantyClaimController;
  let productService: {
    createWarrantyClaim: jest.Mock;
    readWarrantyClaimById: jest.Mock;
    readAllWarrantyClaims: jest.Mock;
  };

  beforeEach(async () => {
    productService = {
      createWarrantyClaim: jest.fn().mockResolvedValue('created'),
      readWarrantyClaimById: jest.fn(),
      readAllWarrantyClaims: jest.fn().mockResolvedValue('read-all'),
    };

    const module = await Test.createTestingModule({
      controllers: [WarrantyClaimController],
      providers: [
        { provide: ProductService, useValue: productService },
        {
          provide: CommonService,
          useValue: { successTimestamp: jest.fn((payload) => payload) },
        },
      ],
    })
      .overrideGuard(PolicyGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(WarrantyClaimController);
  });

  it('should be guarded by PolicyGuard', () => {
    expect(
      Reflect.getMetadata(GUARDS_METADATA, WarrantyClaimController),
    ).toContain(PolicyGuard);
  });

  it('create should be allowed for customers only', () => {
    expect(allows('create', UserRole.Customer)).toBe(true);
    expect(allows('create', UserRole.Staff)).toBe(false);
  });

  it.each(['readById', 'readAll'] as const)(
    '%s should be readable by customers',
    (method) => {
      expect(allows(method, UserRole.Customer)).toBe(true);
    },
  );

  it('create should file the claim as the caller', async () => {
    const payload = {
      name: 'Broken screen',
      description: 'Cracked',
      product: '64b000000000000000000001',
    };

    await expect(controller.create(authUser, payload)).resolves.toBe('created');
    expect(productService.createWarrantyClaim).toHaveBeenCalledWith(
      customerId,
      payload,
    );
  });

  describe('readById', () => {
    let where: jest.Mock;

    const found = (value: object | null) => {
      where = jest.fn(() => ({ lean: () => ({ exec: async () => value }) }));
      productService.readWarrantyClaimById.mockReturnValue({ where });
    };

    it("should only find the caller's own claim", async () => {
      found({ _id: 'claim-id' });

      await expect(
        controller.readById(authUser, { id: 'claim-id' }),
      ).resolves.toEqual({ data: { _id: 'claim-id' } });
      expect(productService.readWarrantyClaimById).toHaveBeenCalledWith(
        'claim-id',
      );
      expect(where).toHaveBeenCalledWith({
        submitted_by: new Types.ObjectId(customerId),
      });
    });

    it("should throw 422 for a missing or someone else's claim", async () => {
      found(null);

      await expect(
        controller.readById(authUser, { id: 'claim-id' }),
      ).rejects.toThrow(
        new UnprocessableEntityException('Warranty claim does not exist!'),
      );
    });
  });

  it('readAll should force submitted_by to the caller', async () => {
    const queries = {
      page: 1,
      page_size: 10,
      sort: SortDirection.Asc,
      sort_by: WarrantyClaimSortProperty.Id,
      status: WarrantyClaimStatus.Pending,
      // Not in the DTO (the ValidationPipe rejects it), but must never win.
      submitted_by: otherCustomerId,
    };

    await expect(controller.readAll(authUser, queries)).resolves.toBe(
      'read-all',
    );
    expect(productService.readAllWarrantyClaims).toHaveBeenCalledWith({
      ...queries,
      submitted_by: customerId,
    });
  });
});
