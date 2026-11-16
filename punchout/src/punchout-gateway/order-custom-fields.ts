/**
 * The custom field that keeps the gateway's id of the purchase order on the cart and the order. The invoices, advance
 * shipment notices and acknowledgments of that purchase order must carry it.
 */
export const GATEWAY_ORDER_ID_FIELD = 'gatewayOrderId';

/**
 * The custom field that keeps the gateway's id of the punchout session the purchase order comes from.
 */
export const GATEWAY_SESSION_ID_FIELD = 'gatewaySessionId';

/**
 * The custom fields the punchout gateway keeps on carts and orders, all of type String. The post-deploy script creates
 * them in the custom type.
 */
export const GATEWAY_ORDER_FIELDS = [GATEWAY_ORDER_ID_FIELD, GATEWAY_SESSION_ID_FIELD];

/**
 * The custom fields of a purchase order: its order id, and its session id when it has one.
 *
 * @param orderId the gateway's id of the purchase order.
 * @param sessionId the gateway's id of the punchout session, when the purchase order carries it.
 */
export const convertOrderCustomFields = (orderId: string, sessionId?: string): Record<string, string> => ({
  [GATEWAY_ORDER_ID_FIELD]: orderId,
  ...(sessionId === undefined ? {} : { [GATEWAY_SESSION_ID_FIELD]: sessionId }),
});
