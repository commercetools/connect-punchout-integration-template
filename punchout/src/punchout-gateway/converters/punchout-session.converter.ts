import type { Address, PunchoutCustomerDraft, PunchoutSessionDraft } from '@core/services/types/punchout.type.js';
import type { PunchoutGatewayAddress } from '@punchout-gateway/dtos/common.dto.js';
import type { PunchoutGatewaySessionDraft } from '@punchout-gateway/dtos/punchout-session.dto.js';

/**
 * Converts the gateway's session request into the punchout session draft core understands. A session request without
 * an operation is a `create`.
 *
 * @param request a validated session request.
 */
export const convertPunchoutSessionDraft = (request: PunchoutGatewaySessionDraft): PunchoutSessionDraft => ({
  operation: request.operation ?? 'create',
  customer: convertCustomer(request),
  shippingAddress: convertAddress(request.shippingAddress),
  externalSessionId: request.sessionId,
  additionalData: {
    redirectUrl: request.redirectUrl,
    buyerCookie: request.buyerCookie,
    lineItems: request.lineItems,
  },
});

/**
 * Converts the buyer of a session request into the customer.
 */
const convertCustomer = (request: PunchoutGatewaySessionDraft): PunchoutCustomerDraft => ({
  externalId: request.buyer?.externalId,
  email: request.buyer?.email,
  name: request.buyer?.name,
  organization: request.buyer?.organization,
});

/**
 * Converts a gateway address into core's. The gateway gives the country as its code only, so it is both the country
 * and its code.
 *
 * @param address the address as the gateway sent it, if it sent one.
 */
export const convertAddress = (address: PunchoutGatewayAddress | undefined): Address | undefined => {
  if (!address) {
    return undefined;
  }

  return {
    id: address.key,
    name: address.name,
    streets: address.streetName,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country,
    countryCode: address.country,
  };
};
