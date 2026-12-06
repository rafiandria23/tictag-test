import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test } from '@nestjs/testing';

import { SortDirection } from '../common/common.constant';
import { UserRole } from '../user/user.constant';
import { CaslMetadataKey } from '../casl/casl.constant';
import { PolicyHandler } from '../casl/casl.interface';
import { AbilityFactory } from '../casl/factories/ability.factory';
import { PolicyGuard } from '../casl/guards/policy.guard';
import {
  ProductSortProperty,
  WarrantyClaimSortProperty,
  WarrantyClaimStatus,
} from '../product/product.constant';

import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

const allows = (method: keyof DashboardController, role: UserRole) => {
  const handlers: PolicyHandler[] = Reflect.getMetadata(
    CaslMetadataKey.CheckPolicy,
    DashboardController.prototype[method],
  );
  const ability = new AbilityFactory().createForUser({ id: 'user-id', role });

  return handlers.every((handler) =>
    typeof handler === 'function' ? handler(ability) : handler.handle(ability),
  );
};

describe('DashboardController', () => {
  const authUser = { id: 'staff-id', role: UserRole.Staff };
  const productPayload = { name: 'Phone', description: 'A phone' };

  let controller: DashboardController;
  let dashboardService: Record<
    | 'createProduct'
    | 'readProductById'
    | 'readAllProducts'
    | 'updateProduct'
    | 'deleteProduct'
    | 'readWarrantyClaimById'
    | 'readAllWarrantyClaims'
    | 'approveWarrantyClaim'
    | 'rejectWarrantyClaim',
    jest.Mock
  >;

  beforeEach(async () => {
    dashboardService = {
      createProduct: jest.fn().mockResolvedValue('result'),
      readProductById: jest.fn().mockResolvedValue('result'),
      readAllProducts: jest.fn().mockResolvedValue('result'),
      updateProduct: jest.fn().mockResolvedValue('result'),
      deleteProduct: jest.fn().mockResolvedValue('result'),
      readWarrantyClaimById: jest.fn().mockResolvedValue('result'),
      readAllWarrantyClaims: jest.fn().mockResolvedValue('result'),
      approveWarrantyClaim: jest.fn().mockResolvedValue('result'),
      rejectWarrantyClaim: jest.fn().mockResolvedValue('result'),
    };

    const module = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [{ provide: DashboardService, useValue: dashboardService }],
    })
      .overrideGuard(PolicyGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(DashboardController);
  });

  it('should be guarded by PolicyGuard', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, DashboardController)).toContain(
      PolicyGuard,
    );
  });

  it.each([
    'createProduct',
    'updateProduct',
    'deleteProduct',
    'approveWarrantyClaim',
    'rejectWarrantyClaim',
  ] as const)('%s should be allowed for staff only', (method) => {
    expect(allows(method, UserRole.Staff)).toBe(true);
    expect(allows(method, UserRole.Customer)).toBe(false);
  });

  it.each([
    'readProductById',
    'readAllProducts',
    'readWarrantyClaimById',
    'readAllWarrantyClaims',
  ] as const)('%s should be allowed for staff', (method) => {
    expect(allows(method, UserRole.Staff)).toBe(true);
  });

  it('should pass product requests to DashboardService', async () => {
    const queries = {
      page: 1,
      page_size: 10,
      sort: SortDirection.Asc,
      sort_by: ProductSortProperty.Name,
    };

    await controller.createProduct(productPayload);
    await controller.readProductById({ id: 'product-id' });
    await controller.readAllProducts(queries);
    await controller.updateProduct({ id: 'product-id' }, productPayload);
    await controller.deleteProduct({ id: 'product-id' });

    expect(dashboardService.createProduct).toHaveBeenCalledWith(productPayload);
    expect(dashboardService.readProductById).toHaveBeenCalledWith('product-id');
    expect(dashboardService.readAllProducts).toHaveBeenCalledWith(queries);
    expect(dashboardService.updateProduct).toHaveBeenCalledWith(
      'product-id',
      productPayload,
    );
    expect(dashboardService.deleteProduct).toHaveBeenCalledWith('product-id');
  });

  it('should pass claim requests to DashboardService with the staff id', async () => {
    const queries = {
      page: 1,
      page_size: 10,
      sort: SortDirection.Asc,
      sort_by: WarrantyClaimSortProperty.Id,
      status: WarrantyClaimStatus.Pending,
    };

    await controller.readWarrantyClaimById({ id: 'claim-id' });
    await controller.readAllWarrantyClaims(queries);
    await controller.approveWarrantyClaim(authUser, { id: 'claim-id' });
    await controller.rejectWarrantyClaim(authUser, { id: 'claim-id' });

    expect(dashboardService.readWarrantyClaimById).toHaveBeenCalledWith(
      'claim-id',
    );
    expect(dashboardService.readAllWarrantyClaims).toHaveBeenCalledWith(
      queries,
    );
    expect(dashboardService.approveWarrantyClaim).toHaveBeenCalledWith(
      'claim-id',
      'staff-id',
    );
    expect(dashboardService.rejectWarrantyClaim).toHaveBeenCalledWith(
      'claim-id',
      'staff-id',
    );
  });
});
