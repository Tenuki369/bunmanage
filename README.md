# BunManage

BunManage is building AI agents that help operations and finance teams spot delays, recommend fixes, and prepare actions. Freight is the first pilot focus. This early-access site provides rule-based simulations with fictional data, shareable planning drafts, and nonbinding estimates. It does not issue invoices, move money, accept document uploads or claim live integrations.

Production: https://www.bunmanage.com

## Redesign verification

```sh
node --test tests/enquiry-api.cjs tests/packet-demo.cjs
BUN_DEPS=/path/to/node_modules BUN_BROWSER=/path/to/chromium node tests/clear-journey.cjs
```

The browser suite checks the nine-route release identity, six widths, keyboard focus, all three fictional workflows, sample exports, estimate-to-brief state and non-sending preview. It runs automated accessibility checks at mobile and desktop widths and blocks real enquiry sends. The previous customer journey scripts cover historical markup; use the clear journey suite for this release.

Before production: run a blind test with people who don’t know BunManage. Ask what it does, who it is for, what it shows, what they would do first and whether it moves money. Do not explain the product before they answer. Keep real enquiry delivery disabled until separately authorized and verified.
