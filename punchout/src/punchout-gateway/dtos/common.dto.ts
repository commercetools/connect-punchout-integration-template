import { Text } from '@core/dtos/common.dto.js';
import Type, { type Static } from 'typebox';

/**
 * An amount in the commercetools format: whole cents, in the currency's own fraction digits.
 */
export const PunchoutGatewayMoney = Type.Object({
  centAmount: Type.Integer(),
  currencyCode: Type.String({ pattern: '^[A-Z]{3}$' }),
});
export type PunchoutGatewayMoney = Static<typeof PunchoutGatewayMoney>;

/**
 * An address in the commercetools format, with the country as its ISO 3166-1 alpha-2 code.
 */
export const PunchoutGatewayAddress = Type.Object({
  key: Type.Optional(Text()),
  name: Type.Optional(Text()),
  streetName: Text({ minLength: 1 }),
  city: Text({ minLength: 1 }),
  state: Type.Optional(Text()),
  postalCode: Text({ minLength: 1 }),
  country: Type.String({ pattern: '^[A-Z]{2}$' }),
});
export type PunchoutGatewayAddress = Static<typeof PunchoutGatewayAddress>;
