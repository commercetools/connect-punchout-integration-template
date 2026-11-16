import { getConfig } from '@core/config/config.js';
import { PunchoutService } from '@core/services/punchout.service.js';
import { PunchoutGatewayService } from '@punchout-gateway/punchout-gateway.service.js';
import { createApp } from '@/app.js';

describe('createApp', () => {
  test('it should create every service', () => {
    // Act
    const app = createApp();

    // Assert
    expect(app.services.punchout).toBeInstanceOf(PunchoutService);
    expect(app.services.punchoutGateway).toBeInstanceOf(PunchoutGatewayService);
  });

  test('it should read the configuration from the environment through getConfig', () => {
    // Act
    createApp();

    // Assert
    expect(getConfig).toHaveBeenCalled();
  });
});
