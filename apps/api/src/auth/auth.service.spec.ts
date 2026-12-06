import { UnprocessableEntityException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcrypt';

import { CommonService } from '../common/common.service';
import { UserRole } from '../user/user.constant';
import { UserService } from '../user/user.service';

import { UserPassword } from './schemas/user-password.schema';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const signUpPayload = {
    email: 'jane@example.com',
    first_name: 'Jane',
    last_name: 'Doe',
    password: 'secret1',
  };
  const signInPayload = { email: 'jane@example.com', password: 'secret1' };

  let service: AuthService;
  let userPasswordModel: { create: jest.Mock };
  let userService: { readByEmail: jest.Mock; create: jest.Mock };
  let jwtService: { signAsync: jest.Mock };

  const existing = (user: object | null) =>
    userService.readByEmail.mockReturnValue({
      populate: () => ({ lean: () => ({ exec: async () => user }) }),
    });

  beforeEach(async () => {
    userPasswordModel = { create: jest.fn() };
    userService = { readByEmail: jest.fn(), create: jest.fn() };
    jwtService = { signAsync: jest.fn().mockResolvedValue('signed-token') };

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getModelToken(UserPassword.name),
          useValue: userPasswordModel,
        },
        {
          provide: CommonService,
          useValue: { successTimestamp: jest.fn((payload) => payload) },
        },
        { provide: JwtService, useValue: jwtService },
        { provide: UserService, useValue: userService },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  describe('sign up', () => {
    it('should store the plain password for the hook, create the user with the role and return a token', async () => {
      existing(null);
      userPasswordModel.create.mockResolvedValue({ _id: 'password-id' });
      userService.create.mockResolvedValue({ _id: 'user-id' });

      await expect(service.staffSignUp(signUpPayload)).resolves.toEqual({
        data: { access_token: 'signed-token' },
      });
      expect(userService.readByEmail).toHaveBeenCalledWith('jane@example.com');
      expect(userPasswordModel.create).toHaveBeenCalledWith({
        hash: 'secret1',
      });
      expect(userService.create).toHaveBeenCalledWith(
        {
          email: 'jane@example.com',
          first_name: 'Jane',
          last_name: 'Doe',
          role: UserRole.Staff,
        },
        'password-id',
      );
      expect(jwtService.signAsync).toHaveBeenCalledWith({
        id: 'user-id',
        role: UserRole.Staff,
      });
    });

    it('should reject an email already used by the same role', async () => {
      existing({ role: UserRole.Customer });

      await expect(service.customerSignUp(signUpPayload)).rejects.toThrow(
        new UnprocessableEntityException('User already exists!'),
      );
      expect(userPasswordModel.create).not.toHaveBeenCalled();
    });

    it('should reject an email used by the other role with an empty message', async () => {
      existing({ role: UserRole.Staff });

      await expect(service.customerSignUp(signUpPayload)).rejects.toThrow(
        new UnprocessableEntityException(),
      );
      expect(userPasswordModel.create).not.toHaveBeenCalled();
    });
  });

  describe('sign in', () => {
    const hash = bcrypt.hashSync('secret1', 4);

    it('should return a token for the right password and role', async () => {
      existing({ _id: 'user-id', role: UserRole.Customer, password: { hash } });

      await expect(service.customerSignIn(signInPayload)).resolves.toEqual({
        data: { access_token: 'signed-token' },
      });
      expect(jwtService.signAsync).toHaveBeenCalledWith({
        id: 'user-id',
        role: UserRole.Customer,
      });
    });

    it('should reject an unknown email', async () => {
      existing(null);

      await expect(service.staffSignIn(signInPayload)).rejects.toThrow(
        new UnprocessableEntityException('User does not exist!'),
      );
    });

    it('should reject an account of the other role', async () => {
      existing({ _id: 'user-id', role: UserRole.Customer, password: { hash } });

      await expect(service.staffSignIn(signInPayload)).rejects.toThrow(
        new UnprocessableEntityException(),
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should reject a wrong password', async () => {
      existing({ _id: 'user-id', role: UserRole.Staff, password: { hash } });

      await expect(
        service.staffSignIn({ ...signInPayload, password: 'wrong-1' }),
      ).rejects.toThrow(
        new UnprocessableEntityException('Wrong email or password!'),
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });
  });
});
