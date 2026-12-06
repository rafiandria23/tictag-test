import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { UserRole } from '../../user/user.constant';
import { Product } from '../../product/schemas/product.schema';

import { Action, CaslMetadataKey } from '../casl.constant';
import { AppAbility, PolicyHandler } from '../casl.interface';
import { AbilityFactory } from '../factories/ability.factory';
import { PolicyGuard } from './policy.guard';

describe('PolicyGuard', () => {
  const user = { id: 'customer-id', role: UserRole.Customer };
  const handler = () => undefined;
  const context = {
    getHandler: () => handler,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;

  let guard: PolicyGuard;
  let reflector: { get: jest.Mock };
  let abilityFactory: { createForUser: jest.Mock };
  const ability = {} as AppAbility;

  beforeEach(async () => {
    reflector = { get: jest.fn() };
    abilityFactory = { createForUser: jest.fn().mockReturnValue(ability) };

    const module = await Test.createTestingModule({
      providers: [
        PolicyGuard,
        { provide: Reflector, useValue: reflector },
        { provide: AbilityFactory, useValue: abilityFactory },
      ],
    }).compile();

    guard = module.get(PolicyGuard);
  });

  it('should read the policies of the handler and build the ability for the request user', () => {
    reflector.get.mockReturnValue(undefined);

    expect(guard.canActivate(context)).toBe(true);
    expect(reflector.get).toHaveBeenCalledWith(
      CaslMetadataKey.CheckPolicy,
      handler,
    );
    expect(abilityFactory.createForUser).toHaveBeenCalledWith(user);
  });

  it('should allow when every callback and object policy passes', () => {
    const callback = jest.fn().mockReturnValue(true);
    const object = { handle: jest.fn().mockReturnValue(true) };
    reflector.get.mockReturnValue([callback, object] as PolicyHandler[]);

    expect(guard.canActivate(context)).toBe(true);
    expect(callback).toHaveBeenCalledWith(ability);
    expect(object.handle).toHaveBeenCalledWith(ability);
  });

  it('should throw ForbiddenException when any policy fails', () => {
    reflector.get.mockReturnValue([
      jest.fn().mockReturnValue(true),
      { handle: jest.fn().mockReturnValue(false) },
    ] as PolicyHandler[]);

    expect(() => guard.canActivate(context)).toThrow(
      new ForbiddenException('You are not authorized!'),
    );
  });

  it('should enforce real CASL rules end to end', () => {
    abilityFactory.createForUser.mockImplementation((u) =>
      new AbilityFactory().createForUser(u),
    );
    reflector.get.mockReturnValue([
      (a: AppAbility) => a.can(Action.Create, Product),
    ] as PolicyHandler[]);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
