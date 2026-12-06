import { UnprocessableEntityException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { CommonService } from '../common/common.service';

import { UserRole } from './user.constant';
import { UserController } from './user.controller';
import { UserService } from './user.service';

describe('UserController', () => {
  const authUser = { id: 'user-id', role: UserRole.Customer };

  let controller: UserController;
  let userService: { readById: jest.Mock };
  let select: jest.Mock;

  const found = (user: object | null) => {
    select = jest.fn(() => ({ lean: () => ({ exec: async () => user }) }));
    userService.readById.mockReturnValue({ select });
  };

  beforeEach(async () => {
    userService = { readById: jest.fn() };

    const module = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        { provide: UserService, useValue: userService },
        {
          provide: CommonService,
          useValue: { successTimestamp: jest.fn((payload) => payload) },
        },
      ],
    }).compile();

    controller = module.get(UserController);
  });

  describe('me', () => {
    it('should return the caller without the password', async () => {
      const user = { _id: 'user-id', email: 'jane@example.com' };
      found(user);

      await expect(controller.me(authUser)).resolves.toEqual({ data: user });
      expect(userService.readById).toHaveBeenCalledWith('user-id');
      expect(select).toHaveBeenCalledWith('-password');
    });

    it('should throw 422 when the caller no longer exists', async () => {
      found(null);

      await expect(controller.me(authUser)).rejects.toThrow(
        new UnprocessableEntityException('User does not exist!'),
      );
    });
  });
});
