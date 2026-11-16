import { AppError } from '@core/libs/errors/app.error.js';
import { PunchoutGatewayRefusalError } from '@punchout-gateway/errors/punchout-gateway-refusal.error.js';

describe('PunchoutGatewayRefusalError', () => {
  test('it should be an application error answered as a PunchoutGatewayRefusal with a 400', () => {
    // Act
    const error = new PunchoutGatewayRefusalError(400, { message: 'Request is not valid' });

    // Assert
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ code: 'PunchoutGatewayRefusal', httpStatus: 400 });
  });

  test('it should give the reason the gateway gave in its message', () => {
    // Act
    const error = new PunchoutGatewayRefusalError(400, { message: ' Request is not valid ' });

    // Assert
    expect(error.message).toBe('The punchout gateway refused the call: Request is not valid');
  });

  test.each([
    ['a body that is text', 'nope'],
    ['an empty body', ''],
    ['no body', undefined],
    ['a null body', null],
    ['a JSON array', ['Request is not valid']],
    ['a message that is not text', { message: 42 }],
    ['a blank message', { message: '  ' }],
    ['an object without a reason', { code: 'x' }],
  ])('it should fall back to a generic message with the status for %s', (_name, body) => {
    // Act
    const error = new PunchoutGatewayRefusalError(400, body);

    // Assert
    expect(error.message).toBe('The punchout gateway refused the call with 400');
  });

  test('it should keep the status and the whole body, only in the private fields', () => {
    // Arrange
    const body = { message: 'Request is not valid', details: ['lineItems.0.unitOfMeasure'] };

    // Act
    const error = new PunchoutGatewayRefusalError(400, body);

    // Assert
    expect(error.status).toBe(400);
    expect(error.body).toBe(body);
    expect(error.privateFields).toEqual({ status: 400, body });
    expect(error.fields).toEqual({});
  });
});
