import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  it('keeps the status and message of an expected error', () => {
    expect(filter.toApiError(new NotFoundException('No site at tidepool.zz'))).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'No site at tidepool.zz',
    });
  });

  it('keeps every validation message', () => {
    const error = new BadRequestException([
      'address must be a string',
      'title should not be empty',
    ]);
    expect(filter.toApiError(error)).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: ['address must be a string', 'title should not be empty'],
    });
  });

  it('handles a conflict', () => {
    expect(filter.toApiError(new ConflictException('Address taken'))).toMatchObject({
      statusCode: 409,
      message: 'Address taken',
    });
  });

  it('hides the details of an unexpected error', () => {
    expect(filter.toApiError(new Error('connection string leaked here'))).toEqual({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Something went wrong.',
    });
  });
});
