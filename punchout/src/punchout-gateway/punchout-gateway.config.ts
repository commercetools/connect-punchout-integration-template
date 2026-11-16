import { GeneratedKey, IssuedSecret, Milliseconds, SecureUrl } from '@core/libs/config/env.schema.js';
import { type Environment, loadConfig } from '@core/libs/config/load-config.js';
import Type from 'typebox';

/**
 * The environment variables of the punchout gateway.
 */
const PunchoutGatewayEnvironmentSchema = Type.Object({
  PUNCHOUT_GATEWAY_API_URL: SecureUrl(),
  PUNCHOUT_GATEWAY_INBOUND_API_KEY: GeneratedKey(),
  PUNCHOUT_GATEWAY_OUTBOUND_API_KEY: IssuedSecret(),
  PUNCHOUT_GATEWAY_TIMEOUT_MS: Milliseconds(30_000),
});

export type PunchoutGatewayConfig = {
  /**
   * The gateway's API. Every call goes here, the return cart included: the connector builds the return cart path itself
   * from the session's external id, so it never calls a host the request names.
   */
  apiUrl: string;

  /**
   * The key the gateway sends to call the connector.
   */
  inboundApiKey: string;

  /**
   * The key the connector sends to call the gateway, issued by the gateway.
   */
  outboundApiKey: string;

  timeoutMs: number;
};

/**
 * Reads and checks the punchout gateway configuration from the environment.
 *
 * @param env the environment to read, `process.env` by default.
 * @throws ErrorConfiguration naming every missing or invalid variable, never their values.
 */
export const loadPunchoutGatewayConfig = (env: Environment = process.env): PunchoutGatewayConfig => {
  const variables = loadConfig(PunchoutGatewayEnvironmentSchema, env);

  return {
    apiUrl: variables.PUNCHOUT_GATEWAY_API_URL,
    inboundApiKey: variables.PUNCHOUT_GATEWAY_INBOUND_API_KEY,
    outboundApiKey: variables.PUNCHOUT_GATEWAY_OUTBOUND_API_KEY,
    timeoutMs: variables.PUNCHOUT_GATEWAY_TIMEOUT_MS,
  };
};

let punchoutGatewayConfig: PunchoutGatewayConfig | undefined;

/**
 * The punchout gateway configuration from `process.env`, read the first time it is asked for and kept after that.
 *
 * @throws ErrorConfiguration naming every missing or invalid variable, never their values.
 */
export const getPunchoutGatewayConfig = (): PunchoutGatewayConfig => {
  punchoutGatewayConfig ??= loadPunchoutGatewayConfig();

  return punchoutGatewayConfig;
};
