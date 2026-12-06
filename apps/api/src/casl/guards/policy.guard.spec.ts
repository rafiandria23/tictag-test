import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { UserRole } from '../../user/user.constant';
import { Product } from '../../product/schemas/product.schema';

import { Action, CaslMetadataKey, CaslSubject } from '../casl.constant';
import { AppAbility, PolicyHandler } from '../casl.interface';
import { AbilityFactory } from '../factories/ability.factory';
import { PolicyGuard } from './policy.guard';

describe('PolicyGuard', () => {
  const user = { id: 'customer-id', role: UserRole.Customer };
  const handler = () => undefined;
  class Controller {}
  const context = {
    getClass: () => Controller,
    getHandler: () => handler,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;

  let guard: PolicyGuard;
  let reflector: { getAll: jest.Mock };
  let abilityFactory: { createForUser: jest.Mock };
  const ability = {} as AppAbility;

  beforeEach(async () => {
    reflector = { getAll: jest.fn() };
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

  it('should read the policies of the controller and handler and build the ability for the request user', () => {
    reflector.getAll.mockReturnValue([undefined, undefined]);

    expect(guard.canActivate(context)).toBe(true);
    expect(reflector.getAll).toHaveBeenCalledWith(CaslMetadataKey.CheckPolicy, [
      Controller,
      handler,
    ]);
    expect(abilityFactory.createForUser).toHaveBeenCalledWith(user);
  });

  it('should allow when every callback and object policy passes', () => {
    const callback = jest.fn().mockReturnValue(true);
    const object = { handle: jest.fn().mockReturnValue(true) };
    reflector.getAll.mockReturnValue([undefined, [callback, object]]);

    expect(guard.canActivate(context)).toBe(true);
    expect(callback).toHaveBeenCalledWith(ability);
    expect(object.handle).toHaveBeenCalledWith(ability);
  });

  it('should throw ForbiddenException when any policy fails', () => {
    reflector.getAll.mockReturnValue([
      undefined,
      [
        jest.fn().mockReturnValue(true),
        { handle: jest.fn().mockReturnValue(false) },
      ] as PolicyHandler[],
    ]);

    expect(() => guard.canActivate(context)).toThrow(
      new ForbiddenException('You are not authorized!'),
    );
  });

  it('should deny when a controller policy fails even if the handler policy passes', () => {
    reflector.getAll.mockReturnValue([
      [jest.fn().mockReturnValue(false)],
      [jest.fn().mockReturnValue(true)],
    ]);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should enforce real CASL rules end to end', () => {
    abilityFactory.createForUser.mockImplementation((u) =>
      new AbilityFactory().createForUser(u),
    );
    reflector.getAll.mockReturnValue([
      undefined,
      [(a: AppAbility) => a.can(Action.Create, Product)] as PolicyHandler[],
    ]);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should keep customers off the staff dashboard even where they may read', () => {
    abilityFactory.createForUser.mockImplementation((u) =>
      new AbilityFactory().createForUser(u),
    );
    reflector.getAll.mockReturnValue([
      [(a: AppAbility) => a.can(Action.Read, CaslSubject.Dashboard)],
      [(a: AppAbility) => a.can(Action.Read, Product)],
    ]);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
