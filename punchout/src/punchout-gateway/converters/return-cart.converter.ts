import { ErrorInvalidInput } from '@core/libs/errors/app.error.js';
import type { PunchoutCart, PunchoutCartLine } from '@core/services/types/punchout.type.js';
import type {
  PunchoutGatewayReturnCart,
  PunchoutGatewayReturnCartLineItem,
} from '@punchout-gateway/clients/types/return-cart.type.js';
import type { PunchoutGatewayMoney } from '@punchout-gateway/dtos/common.dto.js';

/**
 * Converts the cart transfer into the gateway's return cart. Core gives amounts in the currency's major unit, and the gateway
 * takes them in cents. The fields the transfer does not carry are left out.
 *
 * @param transfer the cart, in the connector's types.
 * @throws ErrorInvalidInput when the currency is not a currency code.
 */
export const convertReturnCart = (transfer: PunchoutCart): PunchoutGatewayReturnCart => ({
  merchantId: transfer.cartId,
  totalPrice: convertMoney(transfer.total, transfer.currency),
  shippingPrice: transfer.shipping ? convertMoney(transfer.shipping.price, transfer.currency) : undefined,
  taxPrice: transfer.tax ? convertMoney(transfer.tax.price, transfer.currency) : undefined,
  lineItems: transfer.lines.map((line) => convertReturnCartLineItem(line, transfer.currency)),
});

/**
 * Converts one cart line into a line of the return cart.
 */
const convertReturnCartLineItem = (line: PunchoutCartLine, currency: string): PunchoutGatewayReturnCartLineItem => ({
  lineItemId: line.id,
  sku: line.sku,
  quantity: line.quantity,
  price: convertMoney(line.unitPrice, currency),
  description: line.description,
  language: line.language,
  unitOfMeasure: line.unitOfMeasure,
  classification: line.classification,
  classificationScheme: line.classificationScheme,
  manufacturerName: line.manufacturerName,
  manufacturerPartNumber: line.manufacturerPartNumber,
  leadTimeDays: line.leadTimeDays,
  imageUrl: line.imageUrl,
});

/**
 * An amount in a currency's major unit as money in cents, in the currency's own fraction digits.
 *
 * @throws ErrorInvalidInput when the currency is not a currency code.
 */
const convertMoney = (amount: number, currencyCode: string): PunchoutGatewayMoney => {
  const fractionDigits = getFractionDigits(currencyCode);

  return { centAmount: Math.round(amount * 10 ** fractionDigits), currencyCode };
};

/**
 * The number of digits after the decimal point the currency has, such as 2 for USD and 0 for JPY.
 *
 * @throws ErrorInvalidInput when the currency is not a currency code.
 */
const getFractionDigits = (currencyCode: string): number => {
  try {
    return (
      new Intl.NumberFormat('en', { style: 'currency', currency: currencyCode }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch (error: unknown) {
    throw new ErrorInvalidInput(`'${currencyCode}' is not a currency code`, { cause: error });
  }
};
