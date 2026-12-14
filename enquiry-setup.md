# BunManage enquiry delivery

The browser sends only a work email and the selected workflow settings. The delivery address and provider credentials must never be put in HTML, browser code, public DNS TXT records, source control, analytics or logs. Without configuration, both pages retain the pre-existing draft and do not show a direct send button. This is not proof that the mailbox receives mail.

## Enable direct enquiries

1. Set up the business mailbox or private inbound alias independently. Verify the MX records and mailbox before advertising direct email as a reliable fallback. Forwarding only handles inbound mail; the destination Gmail is exposed if a reply is sent from that Gmail rather than the business mailbox.
2. Verify a sending domain or subdomain with Resend (for example a dedicated `notify` subdomain to avoid interfering with Microsoft 365 mail records). Use a restricted sending API key. The actual sender is an address on the verified domain; do not set the customer's address as From.
3. Create a Turnstile widget with `bunmanage.com` and `www.bunmanage.com` as allowed hostnames. Add explicitly authorized preview hostnames separately if doing a real preview delivery test. Keep the secret server-side. Use mock verification for regression tests.
4. Add these Vercel environment variables with access restricted to the project. Do not put real values in this file:
   - `ENQUIRY_ENABLED` (`1` to expose direct delivery after verification)
   - `ENQUIRY_FROM` (verified sender; bare email)
   - `ENQUIRY_TO` (private receiving address; bare email)
   - `RESEND_API_KEY` (restricted to sending)
   - `TURNSTILE_SITE_KEY` (public widget identifier)
   - `TURNSTILE_SECRET_KEY` (server only)
5. Use an internal test payload, view the provider's result, and confirm receipt in the intended inbox before calling production delivery working. Confirm SPF/DKIM for the sending provider and forwarding separately. Acknowledge that an accepted API request is not proof an email was read or finally delivered.
6. Consider provider quota alerts and a persistent edge rate limit for /api/enquiry before high-volume public promotion. The endpoint already requires an origin match, a valid single-use Turnstile token and validated input, which does not replace operational monitoring.

The HTTP handler uses a fixed recipient, customer address as Reply-To, request-size and workflow-field validation, and a provider idempotency key for retries. It never returns the recipient or secrets to the browser. No customer email is sent by the tests.

```sh
node --test tests/enquiry-api.cjs
node tests/enquiry-browser.cjs
node tests/customer-journeys.cjs
```
