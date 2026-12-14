# Public customer journey QA

Baseline: production commit `2ebba4b9`, December 14, 2026. Six public pages were exercised in Chromium. The updated version was verified at widths 320, 390, 768, 1024, 1101, and 1440 px. The two representative mobile/desktop widths also ran axe WCAG 2.0/2.1 A and AA checks on each public page. Automated checks are not a full accessibility certification.

| Journey | Baseline finding | Change |
| --- | --- | --- |
| Arrive and navigate | Primary navigation vanished on narrow screens; “Sign in” led to the access intake and did not sign anyone in. | Added a keyboard-operable mobile menu to every public page and removed the misleading sign-in label. |
| Compare product families | Four rail buttons per demo did nothing; selecting a sample record on mobile did not show its details. | Labeled data as a demo, removed the nonfunctional controls from keyboard navigation, and surfaced record details at mobile widths. |
| Configure pricing | Homepage controls lost their values when opening full pricing; tier descriptions implied both triggers were required rather than either one. | Carry the estimate across homepage, full pricing, and intake. Align tier copy to the existing rules; prices unchanged. |
| Configure intake | Changing the first product could leave a different product selected; a two-family estimate could not be reduced to one without choosing a second. | Keep the starting product included and offer a clear one-family option. |
| Request access | Empty and malformed work emails could open the mail client; there was no webmail fallback or explicit draft-only state. | Validate before generating a draft, provide open/copy/manual fallback paths, and invalidate drafts after changes. No new collection endpoint or recipient. |
| Recover and read | Unknown URLs returned a 200 homepage; several text/label checks failed. | Keep unknown routes as 404, improve contrast, visible focus and labels, and make slider values easier for assistive technology to read. |

Tests cover all three product routes into intake directly and via pricing, seven pricing thresholds, invalid URLs, keyboard navigation, incomplete and malformed email, email draft recipient and payload, copy success and denied-permission fallback, and linked public assets. The displayed email remains a draft and must be sent by the customer; no test lead was sent, no inbox delivery was verified, and no gated product was exercised. The screenshot and interaction tests ran in Chromium, not Safari or Firefox.

To rerun, install Playwright and axe-core and a Chromium browser, then run `node tests/customer-journeys.cjs` or pass a deployed base URL. The existing `tests/pricing-handoff.cjs` remains a separate regression check.
