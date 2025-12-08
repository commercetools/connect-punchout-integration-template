```mermaid
sequenceDiagram 
title PunchOut Process
autonumber
actor Customer
Note over Customer, ProcurementApp: Create flow
Customer->>ProcurementApp: Customer initiates punchout
ProcurementApp->>connect: [PunchOutSetupRequest (create)] (cXML) (username + password)
connect->>commercetools: validate user
commercetools->>connect: Customer
connect->>commercetools: create a Cart on behalf of customer
commercetools->>connect: Cart
connect->>+commercetools: create a session with Cart and Customer
commercetools->>connect: SessionID (SID)
connect->>ProcurementApp: [PunchoutResponse] (cXML) return redirect URL with SID
ProcurementApp->>connect: Show catalog page (SID)
connect-->>commercetools: validate SID
connect->>ProcurementApp: catalogpage
ProcurementApp->>Customer: Show catalog page
loop 
   Note over Customer, connect: This interaction happens in the browser
   Customer->>+connect: Add item to cart (SID)
   connect-->>commercetools: validate SID
   connect->>commercetools: Get Session (SID)
   commercetools->>connect: SessionID (SID)
   connect->>-commercetools: Add item to cart
end
Customer->>connect: Punchout (SID)
connect-->>commercetools: validate SID
connect->>commercetools: Get Session (SID)
commercetools->>connect: SessionID (SID)
connect->>commercetools: Retrieve cart
commercetools->>connect: cart
connect->>ProcurementApp: [PunchOutOrderMessage] (cXML)

Note over Customer, ProcurementApp: Edit flow
Customer->>ProcurementApp: EditRequest
ProcurementApp->>connect: [PunchOutSetupRequest (edit)] (cXML) (username + password)
connect->>commercetools: validate user
commercetools->>connect: Customer
connect->>commercetools: fetch Cart using BuyerCookie
commercetools->>connect: Cart
connect->>+commercetools: create a session with Cart and Customer
commercetools->>connect: SessionID (SID)
connect->>ProcurementApp: [PunchoutResponse] (cXML) return redirect URL with SID
ProcurementApp->>connect: Show catalog page (SID)
connect-->>commercetools: validate SID
connect->>ProcurementApp: catalogpage
ProcurementApp->>Customer: Show catalog page
loop 
   Note over Customer, connect: This interaction happens in the browser
   Customer->>+connect: Add item to cart (SID)
   connect-->>commercetools: validate SID
   connect->>commercetools: Get Session (SID)
   commercetools->>connect: SessionID (SID)
   connect->>-commercetools: Add item to cart
end
Customer->>connect: Punchout (SID)
connect-->>commercetools: validate SID
connect->>commercetools: Get Session (SID)
commercetools->>connect: SessionID (SID)
connect->>commercetools: Retrieve cart
commercetools->>connect: cart
connect->>ProcurementApp: [PunchOutOrderMessage] (cXML)
ProcurementApp ->>Customer: validations

Note over Customer, ProcurementApp: Order flow
Customer->>ProcurementApp: Approved
ProcurementApp->>connect: [OrderRequest] () (cXML)
connect->>commercetools: fetch cart using BuyerCookie
commercetools->>connect: Cart
connect->>commercetools: CartToOrder (cartID)
commercetools->>connect: Order
connect->>ProcurementApp: [OrderResponse] (cXML)
```
