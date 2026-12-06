import { Reflector } from '@nestjs/core';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';

import { UserRole } from '../user/user.constant';

import { AuthMetadataKey } from './auth.constant';
import { AuthGuard } from './auth.guard';

describe('AuthGuard', () => {
  const handler = () => undefined;
  class Controller {}

  let guard: AuthGuard;
  let reflector: { getAllAndOverride: jest.Mock };
  let jwtService: { verifyAsync: jest.Mock };

  const contextFor = (request: object) =>
    ({
      getHandler: () => handler,
      getClass: () => Controller,
      switchToHttp: () => ({ getRequest: () => request }),
    }) as unknown as ExecutionContext;

  beforeEach(async () => {
    reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) };
    jwtService = { verifyAsync: jest.fn() };

    const module = await Test.createTestingModule({
      providers: [
        AuthGuard,
        { provide: Reflector, useValue: reflector },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    guard = module.get(AuthGuard);
  });

  it('should skip authentication for @Public() routes', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);

    await expect(guard.canActivate(contextFor({ headers: {} }))).resolves.toBe(
      true,
    );
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
      AuthMetadataKey.Public,
      [handler, Controller],
    );
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it('should put the verified payload on request.user', async () => {
    const payload = {
      id: 'user-id',
      role: UserRole.Customer,
      iat: 1_800_000_000,
      exp: 1_800_604_800,
    };
    const request: { headers: object; user?: object } = {
      headers: { authorization: 'Bearer valid-token' },
    };
    jwtService.verifyAsync.mockResolvedValue(payload);

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid-token');
    expect(request.user).toEqual(payload);
  });

  it.each([
    [undefined, 'Authorization header is not found!'],
    ['Basic abc', 'Access token type is invalid!'],
    ['Bearer', 'Access token is not found!'],
  ])(
    'should reject authorization header %p',
    async (authorization, message) => {
      await expect(
        guard.canActivate(contextFor({ headers: { authorization } })),
      ).rejects.toThrow(new UnauthorizedException(message));
      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
    },
  );

  it('should reject a verified token without an expiry', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      id: 'user-id',
      role: UserRole.Customer,
    });

    await expect(
      guard.canActivate(
        contextFor({ headers: { authorization: 'Bearer legacy-token' } }),
      ),
    ).rejects.toThrow(new UnauthorizedException('You are not authorized!'));
  });

  it('should reject a token that fails verification', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('invalid signature'));

    await expect(
      guard.canActivate(
        contextFor({ headers: { authorization: 'Bearer bad-token' } }),
      ),
    ).rejects.toThrow(new UnauthorizedException('You are not authorized!'));
  });
});
