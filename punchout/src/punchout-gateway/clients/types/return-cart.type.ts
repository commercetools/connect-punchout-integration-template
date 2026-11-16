import type { PunchoutGatewayMoney } from '@punchout-gateway/dtos/common.dto.js';

/**
 * The return cart the connector sends to the gateway, posted to the session's return cart path. Prices are net, and
 * `totalPrice` is what the lines, the shipping and the tax add up to.
 */
export type PunchoutGatewayReturnCart = {
  /**
   * The id of the commercetools cart. The gateway keeps it and sends it back on the purchase order.
   */
  merchantId: string;
  totalPrice: PunchoutGatewayMoney;
  shippingPrice?: PunchoutGatewayMoney;
  taxPrice?: PunchoutGatewayMoney;
  lineItems: PunchoutGatewayReturnCartLineItem[];
};

/**
 * One line of the return cart.
 */
export type PunchoutGatewayReturnCartLineItem = {
  /**
   * The id of the cart line this line comes from. The gateway keeps it and sends it back on the purchase order line.
   */
  lineItemId: string;
  sku: string;
  quantity: number;
  /**
   * The net price of one unit after every discount.
   */
  price: PunchoutGatewayMoney;
  description: string;
  /**
   * The locale the description is in, such as `en-US`.
   */
  language: string;
  unitOfMeasure: string;
  classification?: string;
  classificationScheme?: string;
  manufacturerName?: string;
  manufacturerPartNumber?: string;
  leadTimeDays?: number;
  imageUrl?: string;
};

/**
 * What the gateway answers to a return cart: where to send the browser.
 */
export type PunchoutGatewayReturnCartResponse = {
  redirectUrl: string;
};
