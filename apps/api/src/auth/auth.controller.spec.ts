import { Test } from '@nestjs/testing';

import { AuthMetadataKey } from './auth.constant';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  const signUpPayload = {
    email: 'jane@example.com',
    first_name: 'Jane',
    password: 'secret1',
  };
  const signInPayload = { email: 'jane@example.com', password: 'secret1' };

  let controller: AuthController;
  let authService: Record<
    'staffSignUp' | 'staffSignIn' | 'customerSignUp' | 'customerSignIn',
    jest.Mock
  >;

  beforeEach(async () => {
    authService = {
      staffSignUp: jest.fn().mockResolvedValue('staff-sign-up'),
      staffSignIn: jest.fn().mockResolvedValue('staff-sign-in'),
      customerSignUp: jest.fn().mockResolvedValue('customer-sign-up'),
      customerSignIn: jest.fn().mockResolvedValue('customer-sign-in'),
    };

    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get(AuthController);
  });

  it.each([
    ['staffSignUp', signUpPayload, 'staff-sign-up'],
    ['staffSignIn', signInPayload, 'staff-sign-in'],
    ['customerSignUp', signUpPayload, 'customer-sign-up'],
    ['customerSignIn', signInPayload, 'customer-sign-in'],
  ] as const)(
    '%s should delegate to AuthService and be public',
    async (method, payload, result) => {
      await expect(controller[method](payload as never)).resolves.toBe(result);
      expect(authService[method]).toHaveBeenCalledWith(payload);
      expect(
        Reflect.getMetadata(
          AuthMetadataKey.Public,
          AuthController.prototype[method],
        ),
      ).toBe(true);
    },
  );
});
