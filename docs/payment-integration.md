# Payment integration

The room has **no payment code of its own**. Its payment gate is a second front door onto the billing that already runs nzt48.uk (`ielts-nzt-back`, `nzt/billing.py` and the provider modules), so prices, plans, receipts, refunds and Premium all stay in one place.

## Flow

1. A learner on the free plan picks a station. `GET /v1/room` says `locked: true`; `POST /v1/room/reserve` and `POST /v1/fullmock` both answer **402 `premium`** (`locks.check_full_mock`, the check nzt48.uk uses). Looking round is free.
2. The gate (`PaymentGate`) reads `GET /v1/billing` and shows only what the server says is configured: **Payme**, **CLICK**, and **Visa** / **Mastercard** (both go through Dodo Payments, the card processor already integrated). Prices come from the server: so'm for Payme and CLICK, whole US dollars for cards. None are written in this repository. If a provider is not configured it is not shown.
3. The learner agrees to the payment terms (the same terms link as nzt48.uk), then **Pay**. `POST /v1/billing/checkout {plan, provider, lang}` creates an order and returns the provider's checkout address, opened in a new tab.
4. `PaymentStatus` polls `GET /v1/billing/orders/{id}` every 3 s and when the page regains focus. The order moves from `new` to `paid` **only** when the provider's callback or webhook reaches the API and the API verifies it (signature, amount, order). Then Premium is added, once.
5. On `paid` the page reloads the learner's plan and carries on with the station they had chosen. `cancelled` / `refunded` shows "nothing was unlocked" and offers to try again.

## What this guarantees

* No card number, CVV or other card detail is ever on this site. The learner types them on the provider's own page.
* The page never reports a payment as successful from its own state, from the address the provider sends the learner back to, or from a timer. It shows success only after the API says the order is `paid`.
* A repeated callback does not extend Premium twice (`billing.pay` returns True only the first time; covered by `tests/test_seats.py::SeatAccessTest`).
* Free learners cannot reserve a station or start a test by calling the API directly (402).
* Existing subscribers are not asked to pay: `locked` is false and the gate never opens.
* Test mode: when the API reports `payme_test` / `dodo_test`, the gate says "Test mode: no real money is taken".

## What was and was not tested

Backend suite (`ielts-nzt-back/tests/test_seats.py`): free learner refused with 402, Premium opens the stations, a started or cancelled order unlocks nothing, only a confirmed payment does and a repeated confirmation adds nothing, expired Premium locks again. This repository's unit tests: the gate is raised on a locked room and on a 402. By hand in a browser against a local API with Payme keys set: the gate shows the server's plans, and "Pay" creates a real Payme order and waits on it.

**Not tested:** a real payment to completion with Payme, CLICK, Visa or Mastercard. That needs merchant credentials and an external checkout, which are not available from the build environment (the provider hosts are blocked). Do it in the provider's test mode before launch.

## Deploy checklist

* `NZT_ORIGINS` on the API must include `https://quest.nzt48.uk` (the default in `nzt/config.py` and `deploy/setup.sh` now does), or the browser blocks every call.
* The provider return address is still `https://nzt48.uk/app/premium?order=N`: after paying, the learner lands on the main site; the room notices by polling and no change to the providers is needed.
