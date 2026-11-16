import { PunchoutGatewaySessionDraft } from '@punchout-gateway/dtos/punchout-session.dto.js';
import { aSessionRequest } from '@tests/helpers/punchout-gateway.fixtures.js';
import { Value } from 'typebox/value';

describe('PunchoutGatewaySessionDraft', () => {
  test('it should parse a missing operation as create', () => {
    // Arrange
    const request = aSessionRequest();
    delete request.operation;

    // Act
    const withDefaults = Value.Default(PunchoutGatewaySessionDraft, request);

    // Assert
    expect(withDefaults).toMatchObject({ operation: 'create' });
  });
});
