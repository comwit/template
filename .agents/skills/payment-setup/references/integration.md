# Connect the installed files

- `src/lib/payment-widget` exports `PaymentWidget`, `WidgetSettings`, `WidgetSession`.
  The component owns payment-method and agreement handles. Each identity/amount change
  invalidates the previous session and renders fresh nodes. Do not wait for an initial
  agreement event: the SDK may not emit one for its default terms. Its requestPayment
  validates initial consent; subsequent agreement events update the local gate. Pass a stable
  `onReady` callback (a React state setter works); null means payment must stay disabled.
- `src/server/toss` exports `getTossPaymentSetup`, `requireTossPaymentConfiguration`,
  `paymentReadiness`, and `confirmTossPayment`. Use readiness only in server-side tooling
  to report missing variable names; never serialize raw config or secret keys.

## Page → state → API → repository

Add a checkout API read returning only public widget setup plus a server-derived,
opaque authenticated customer ID. Do not accept a buyer ID from the client. A preview
may use a random non-personal identifier or the SDK ANONYMOUS constant. Keep personal
information out of preview calls. Load the public setup through a state query.

Mount `<PaymentWidget settings={setup} amount={serverQuote.total} onReady={setSession} />`
in the actual checkout. The displayed amount must come from the repository's current
quote. Pass the resulting session into the checkout state action. That action checks
`approvalReady` before preparing an order, calls the prepare API, compares prepared
amount/key/customer/mode with the widget session, then calls `session.request(order)`.
If a quote changes, clear the old session and ask the buyer to confirm the new total.
Keep shipping/address validation, unique order request keys and pending-request guards.

The prepare API authenticates the buyer and calls `requireTossPaymentConfiguration()`
BEFORE order creation/reservation. Recheck the server quote in the repository transaction;
a supplied expectedTotal is a comparison only, never the price source. Persist order
ID, total, currency, mode and idempotency key. Reusing a request key must return the same
valid pending order or reject changed/expired/paid payloads.

## Server approval / callbacks

Preserve a working provider adapter if one exists (Shop does); use the installed guard
in it. For a new adapter call `confirmTossPayment(input, trustedOrder)` from the repository.
`trustedOrder` is loaded and authorized on the server, never copied from request input.
Validate payload with the project's schema layer. Check owner, pending status, expiry,
amount and mode before sending anything to Toss. Atomically claim the persisted order
using its stable idempotency key; concurrent or repeated success callbacks cannot grant
entitlements twice. After verified DONE response, atomically record the provider payment
and grant fulfillment once. A timeout must remain unknown until reconciled; do not mark
it paid or issue another charge with a new idempotency key.

Keep callback URLs on APP_URL: success passes paymentKey/orderId/amount to the authorized
server confirmation path; failure records a failure/cancellation, never a paid order.
Query parameters, a successful redirect and an SDK response alone are NOT proof of payment.
Guard repository entry points too, including callbacks/webhooks that can apply provider
results. Reject a provider result with the wrong merchant, order, amount, currency or mode.

Preserve cancellation/refund APIs and stock restoration, and use the same strict config
and order-mode guard. Never route a live order to test credentials. Preserve already
completed idempotent requests without duplicating effects. Fulfillment is only allowed
for a server-verified payment. The app does not send any real payment during setup.
