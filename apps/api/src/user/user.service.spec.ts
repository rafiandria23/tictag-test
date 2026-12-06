import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';

import { UserRole } from './user.constant';
import { User } from './schemas/user.schema';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let userModel: {
    create: jest.Mock;
    findById: jest.Mock;
    findOne: jest.Mock;
  };

  beforeEach(async () => {
    userModel = {
      create: jest.fn().mockResolvedValue({ _id: 'user-id' }),
      findById: jest.fn().mockReturnValue('find-by-id-query'),
      findOne: jest.fn().mockReturnValue('find-one-query'),
    };

    const module = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(User.name), useValue: userModel },
      ],
    }).compile();

    service = module.get(UserService);
  });

  it('should create a user from the whitelisted fields and the password reference', async () => {
    const password = new Types.ObjectId();

    await expect(
      service.create(
        {
          first_name: 'Jane',
          last_name: 'Doe',
          email: 'jane@example.com',
          role: UserRole.Customer,
          extra: 'ignored',
        } as never,
        password,
      ),
    ).resolves.toEqual({ _id: 'user-id' });
    expect(userModel.create).toHaveBeenCalledWith({
      first_name: 'Jane',
      last_name: 'Doe',
      email: 'jane@example.com',
      role: UserRole.Customer,
      password,
    });
  });

  it('should return the findById query so callers can chain it', () => {
    expect(service.readById('user-id')).toBe('find-by-id-query');
    expect(userModel.findById).toHaveBeenCalledWith('user-id');
  });

  it('should return the findOne-by-email query so callers can chain it', () => {
    expect(service.readByEmail('jane@example.com')).toBe('find-one-query');
    expect(userModel.findOne).toHaveBeenCalledWith({
      email: 'jane@example.com',
    });
  });
});
