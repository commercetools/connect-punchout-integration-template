import { testConfig, testEnvironment } from '@tests/helpers/config.helper.js';
import { vi } from 'vitest';

vi.mock('@core/config/config.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@core/config/config.js')>()),
  getConfig: vi.fn(() => testConfig()),
}));

vi.mock('@punchout-gateway/punchout-gateway.config.js', async (importOriginal) => {
  const original = await importOriginal<typeof import('@punchout-gateway/punchout-gateway.config.js')>();

  return { ...original, getPunchoutGatewayConfig: vi.fn(() => original.loadPunchoutGatewayConfig(testEnvironment())) };
});

vi.mock('@core/libs/logger/get-logger.js', () => ({
  getLogger: vi.fn(() => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));
