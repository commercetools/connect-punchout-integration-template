import { loadPunchoutGatewayConfig } from '@punchout-gateway/punchout-gateway.config.js';

const configFor = (env: Record<string, string>) =>
  loadPunchoutGatewayConfig({
    PUNCHOUT_GATEWAY_API_URL: 'https://api.punchout-gateway.test',
    PUNCHOUT_GATEWAY_INBOUND_API_KEY: 'gateway-inbound-api-key-0123456789abcd',
    PUNCHOUT_GATEWAY_OUTBOUND_API_KEY: 'gateway-outbound-api-key',
    ...env,
  });

describe('loadPunchoutGatewayConfig', () => {
  test('it should give each gateway call 30 seconds by default', () => {
    // Act
    const config = configFor({});

    // Assert
    expect(config.timeoutMs).toBe(30000);
  });

  test('it should read the outbound API key', () => {
    // Act
    const config = configFor({});

    // Assert
    expect(config.outboundApiKey).toBe('gateway-outbound-api-key');
  });

  test.each(['https://api.punchout-gateway.test', 'http://localhost:9100'])(
    'it should accept %s as the API URL',
    (url) => {
      // Act
      const config = configFor({ PUNCHOUT_GATEWAY_API_URL: url });

      // Assert
      expect(config.apiUrl).toBe(url);
    },
  );

  test('it should refuse an API URL that is not HTTPS or localhost', () => {
    // Act
    const act = () => configFor({ PUNCHOUT_GATEWAY_API_URL: 'http://api.punchout-gateway.test' });

    // Assert
    expect(act).toThrow(/PUNCHOUT_GATEWAY_API_URL/);
  });

  test.each(['PUNCHOUT_GATEWAY_API_URL', 'PUNCHOUT_GATEWAY_OUTBOUND_API_KEY'])('it should require %s', (variable) => {
    // Act
    const act = () => configFor({ [variable]: '' });

    // Assert
    expect(act).toThrow(new RegExp(variable));
  });
});
