import { Logger } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';

import { CommonService } from '../common/common.service';
import { ExceptionFilter } from '../common/filters/exception.filter';

import {
  AUTH_THROTTLER_OPTIONS,
  AuthMetadataKey,
  AuthThrottle,
} from './auth.constant';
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
      imports: [ThrottlerModule.forRoot(AUTH_THROTTLER_OPTIONS)],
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

describe('AuthController throttling', () => {
  let app: NestFastifyApplication;
  let url: string;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(AUTH_THROTTLER_OPTIONS)],
      controllers: [AuthController],
      providers: [
        Logger,
        CommonService,
        { provide: APP_FILTER, useClass: ExceptionFilter },
        {
          provide: AuthService,
          useValue: { customerSignIn: jest.fn().mockResolvedValue({}) },
        },
      ],
    }).compile();

    app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
      { logger: false },
    );
    await app.listen(0, '127.0.0.1');
    url = `${await app.getUrl()}/auth/customers/sign-in`;
  });

  afterEach(async () => {
    await app.close();
  });

  const signIn = () =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'jane@example.com', password: 'secret1' }),
    });

  it('should reject sign-ins over the limit with 429 in the envelope', async () => {
    for (let attempt = 0; attempt < AuthThrottle.Limit; attempt += 1) {
      expect((await signIn()).status).toBe(201);
    }

    const response = await signIn();

    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({
      success: false,
      data: { message: 'Too many attempts! Please try again later.' },
    });
  });
});
