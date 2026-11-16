import { MAX_LINES, Text, Url } from '@core/dtos/common.dto.js';
import { PunchoutGatewayAddress } from '@punchout-gateway/dtos/common.dto.js';
import Type, { type Static } from 'typebox';

/**
 * The gateway's session request: who the buyer is, where to ship, and the gateway's own reference for the session,
 * which the connector uses to send the cart back. A session request without an operation is a `create`.
 */
export const PunchoutGatewaySessionDraft = Type.Object({
  sessionId: Text({ minLength: 1 }),
  operation: Type.Optional(
    Type.Union([Type.Literal('create'), Type.Literal('edit'), Type.Literal('inspect')], { default: 'create' }),
  ),
  buyer: Type.Optional(
    Type.Object({
      externalId: Type.Optional(Text()),
      email: Type.Optional(Text()),
      name: Type.Optional(Text()),
      organization: Type.Optional(Type.Object({ id: Type.Optional(Text()), name: Text({ minLength: 1 }) })),
    }),
  ),
  shippingAddress: Type.Optional(PunchoutGatewayAddress),
  redirectUrl: Type.Optional(Url()),
  buyerCookie: Type.Optional(Text()),
  lineItems: Type.Optional(Type.Array(Type.Unknown(), { maxItems: MAX_LINES })),
});
export type PunchoutGatewaySessionDraft = Static<typeof PunchoutGatewaySessionDraft>;

/**
 * What the gateway gets back when the session was created: where the buyer starts on the merchant site.
 */
export type PunchoutGatewaySessionDto = {
  startUrl: string;
};
