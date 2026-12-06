import { UnprocessableEntityException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { CommonService } from '../common/common.service';
import { SortDirection } from '../common/common.constant';
import {
  ProductSortProperty,
  WarrantyClaimSortProperty,
  WarrantyClaimStatus,
} from '../product/product.constant';
import { ProductService } from '../product/product.service';

import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let productService: Record<
    | 'create'
    | 'readById'
    | 'readAll'
    | 'update'
    | 'delete'
    | 'readWarrantyClaimById'
    | 'readAllWarrantyClaims'
    | 'confirmWarrantyClaim',
    jest.Mock
  >;

  const query = (value: object | null) => ({
    lean: () => ({ exec: async () => value }),
  });

  beforeEach(async () => {
    productService = {
      create: jest.fn(),
      readById: jest.fn(),
      readAll: jest.fn().mockResolvedValue('read-all'),
      update: jest.fn().mockResolvedValue('updated'),
      delete: jest.fn().mockResolvedValue('deleted'),
      readWarrantyClaimById: jest.fn(),
      readAllWarrantyClaims: jest.fn().mockResolvedValue('read-all-claims'),
      confirmWarrantyClaim: jest.fn().mockResolvedValue('confirmed'),
    };

    const module = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: CommonService,
          useValue: { successTimestamp: jest.fn((payload) => payload) },
        },
        { provide: ProductService, useValue: productService },
      ],
    }).compile();

    service = module.get(DashboardService);
  });

  it('should wrap the created product in the envelope', async () => {
    const payload = { name: 'Phone', description: 'A phone' };
    productService.create.mockResolvedValue({ _id: 'product-id' });

    await expect(service.createProduct(payload)).resolves.toEqual({
      data: { _id: 'product-id' },
    });
    expect(productService.create).toHaveBeenCalledWith(payload);
  });

  describe('readProductById', () => {
    it('should return the product in the envelope', async () => {
      productService.readById.mockReturnValue(query({ _id: 'product-id' }));

      await expect(service.readProductById('product-id')).resolves.toEqual({
        data: { _id: 'product-id' },
      });
      expect(productService.readById).toHaveBeenCalledWith('product-id');
    });

    it('should throw 422 when the product does not exist', async () => {
      productService.readById.mockReturnValue(query(null));

      await expect(service.readProductById('product-id')).rejects.toThrow(
        new UnprocessableEntityException('Product does not exist!'),
      );
    });
  });

  describe('readWarrantyClaimById', () => {
    it('should return the claim in the envelope', async () => {
      productService.readWarrantyClaimById.mockReturnValue(
        query({ _id: 'claim-id' }),
      );

      await expect(service.readWarrantyClaimById('claim-id')).resolves.toEqual({
        data: { _id: 'claim-id' },
      });
      expect(productService.readWarrantyClaimById).toHaveBeenCalledWith(
        'claim-id',
      );
    });

    it('should throw 422 when the claim does not exist', async () => {
      productService.readWarrantyClaimById.mockReturnValue(query(null));

      await expect(service.readWarrantyClaimById('claim-id')).rejects.toThrow(
        new UnprocessableEntityException('Warranty claim does not exist!'),
      );
    });
  });

  it('should delegate product list, update and delete to ProductService', async () => {
    const queries = {
      page: 1,
      page_size: 10,
      sort: SortDirection.Asc,
      sort_by: ProductSortProperty.Name,
    };
    const payload = { name: 'Phone', description: 'A phone' };

    await expect(service.readAllProducts(queries)).resolves.toBe('read-all');
    await expect(service.updateProduct('product-id', payload)).resolves.toBe(
      'updated',
    );
    await expect(service.deleteProduct('product-id')).resolves.toBe('deleted');
    expect(productService.readAll).toHaveBeenCalledWith(queries);
    expect(productService.update).toHaveBeenCalledWith('product-id', payload);
    expect(productService.delete).toHaveBeenCalledWith('product-id');
  });

  it('should delegate the claim list to ProductService', async () => {
    const queries = {
      page: 1,
      page_size: 10,
      sort: SortDirection.Asc,
      sort_by: WarrantyClaimSortProperty.Id,
      status: WarrantyClaimStatus.Pending,
    };

    await expect(service.readAllWarrantyClaims(queries)).resolves.toBe(
      'read-all-claims',
    );
    expect(productService.readAllWarrantyClaims).toHaveBeenCalledWith(queries);
  });

  it.each([
    ['approveWarrantyClaim', WarrantyClaimStatus.Approved],
    ['rejectWarrantyClaim', WarrantyClaimStatus.Rejected],
  ] as const)(
    '%s should confirm the claim as %s by the staff user',
    async (method, status) => {
      await expect(service[method]('claim-id', 'staff-id')).resolves.toBe(
        'confirmed',
      );
      expect(productService.confirmWarrantyClaim).toHaveBeenCalledWith(
        'claim-id',
        status,
        'staff-id',
      );
    },
  );
});
