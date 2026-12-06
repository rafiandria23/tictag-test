import { UnprocessableEntityException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';

import { CommonService } from '../common/common.service';
import { SortDirection } from '../common/common.constant';
import { UserRole } from '../user/user.constant';
import { CaslMetadataKey } from '../casl/casl.constant';
import { PolicyHandler } from '../casl/casl.interface';
import { AbilityFactory } from '../casl/factories/ability.factory';
import { PolicyGuard } from '../casl/guards/policy.guard';

import { ProductSortProperty } from './product.constant';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

const allows = (method: keyof ProductController, role: UserRole) => {
  const handlers: PolicyHandler[] = Reflect.getMetadata(
    CaslMetadataKey.CheckPolicy,
    ProductController.prototype[method],
  );
  const ability = new AbilityFactory().createForUser({ id: 'user-id', role });

  return handlers.every((handler) =>
    typeof handler === 'function' ? handler(ability) : handler.handle(ability),
  );
};

describe('ProductController', () => {
  let controller: ProductController;
  let productService: { readById: jest.Mock; readAll: jest.Mock };

  beforeEach(async () => {
    productService = {
      readById: jest.fn(),
      readAll: jest.fn().mockResolvedValue('read-all'),
    };

    const module = await Test.createTestingModule({
      controllers: [ProductController],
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

    controller = module.get(ProductController);
  });

  it('should be guarded by PolicyGuard', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, ProductController)).toContain(
      PolicyGuard,
    );
  });

  it.each(['readById', 'readAll'] as const)(
    '%s should be readable by staff and customers',
    (method) => {
      expect(allows(method, UserRole.Staff)).toBe(true);
      expect(allows(method, UserRole.Customer)).toBe(true);
    },
  );

  describe('readById', () => {
    const query = (value: object | null) => ({
      lean: () => ({ exec: async () => value }),
    });

    it('should return the product in the envelope', async () => {
      productService.readById.mockReturnValue(query({ _id: 'product-id' }));

      await expect(controller.readById({ id: 'product-id' })).resolves.toEqual({
        data: { _id: 'product-id' },
      });
      expect(productService.readById).toHaveBeenCalledWith('product-id');
    });

    it('should throw 422 when the product does not exist', async () => {
      productService.readById.mockReturnValue(query(null));

      await expect(controller.readById({ id: 'product-id' })).rejects.toThrow(
        new UnprocessableEntityException('Product does not exist!'),
      );
    });
  });

  it('readAll should delegate to ProductService', async () => {
    const queries = {
      page: 1,
      page_size: 10,
      sort: SortDirection.Asc,
      sort_by: ProductSortProperty.Name,
      name: 'pho',
    };

    await expect(controller.readAll(queries)).resolves.toBe('read-all');
    expect(productService.readAll).toHaveBeenCalledWith(queries);
  });
});
