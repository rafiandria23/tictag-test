import { HttpAdapterHost } from '@nestjs/core';
import {
  ArgumentsHost,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { CommonService } from '../common.service';
import { ExceptionFilter } from './exception.filter';

describe('ExceptionFilter', () => {
  const response = {};
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;

  let filter: ExceptionFilter;
  let reply: jest.Mock;
  let logger: { error: jest.Mock };
  let commonService: { successTimestamp: jest.Mock };

  beforeEach(async () => {
    reply = jest.fn();
    logger = { error: jest.fn() };
    commonService = {
      successTimestamp: jest.fn((payload) => ({
        timestamp: 'now',
        ...payload,
      })),
    };

    const module = await Test.createTestingModule({
      providers: [
        ExceptionFilter,
        { provide: Logger, useValue: logger },
        { provide: HttpAdapterHost, useValue: { httpAdapter: { reply } } },
        { provide: CommonService, useValue: commonService },
      ],
    }).compile();

    filter = module.get(ExceptionFilter);
  });

  it('should wrap an HttpException message in the envelope with its status', () => {
    filter.catch(
      new UnprocessableEntityException('Product does not exist!'),
      host,
    );

    expect(reply).toHaveBeenCalledWith(
      response,
      {
        timestamp: 'now',
        success: false,
        data: { message: 'Product does not exist!' },
      },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('should wrap an HttpException with a string response', () => {
    filter.catch(
      new HttpException('Too many attempts!', HttpStatus.TOO_MANY_REQUESTS),
      host,
    );

    expect(reply).toHaveBeenCalledWith(
      response,
      expect.objectContaining({
        success: false,
        data: { message: 'Too many attempts!' },
      }),
      HttpStatus.TOO_MANY_REQUESTS,
    );
  });

  it('should pass a validation error array through as data', () => {
    const errors = [{ property: 'email', constraints: { isEmail: 'bad' } }];

    filter.catch(new BadRequestException(errors), host);

    expect(reply).toHaveBeenCalledWith(
      response,
      expect.objectContaining({ success: false, data: errors }),
      HttpStatus.BAD_REQUEST,
    );
  });

  it('should turn an unknown error into a logged 500', () => {
    const error = new Error('db exploded');

    filter.catch(error, host);

    expect(reply).toHaveBeenCalledWith(
      response,
      expect.objectContaining({
        success: false,
        data: { message: 'Oops! Something unexpected occurred.' },
      }),
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
    expect(logger.error).toHaveBeenCalledWith(
      'db exploded',
      error.stack,
      'Error',
    );
  });
});
