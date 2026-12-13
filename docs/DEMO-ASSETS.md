# Demo Assets

Updated 2026-12-12. The current product flow is a portable packet with agent claim/submission, human version-specific review, and receipt export. Newly captured public screens below show the implemented landing page and synthetic sample; the older images still predate that workflow.

## Existing assets and status

| Asset | Observed dimensions/format | Status |
| --- | --- | --- |
| `outputs/ui-screenshots/home.png` | 1440 × 1000 PNG | Landing-page screenshot; predates portable work packets. |
| `outputs/ui-screenshots/home-mobile.png` | 390 × 844 PNG | Landing-page screenshot; predates portable work packets. |
| `outputs/ui-screenshots/login.png` | 1440 × 1000 PNG | Login screenshot; does not show the handoff workflow. |
| `outputs/ui-screenshots/dashboard.png` | 1440 × 913 JPEG data with `.png` extension | Stale/broken: sidebar renders but the main view is blank. Do not use. |
| Historical internal before/after capture (`outputs/ui-screenshots/`) | 1920 × 953 JPEG data with `.png` extension | Not a current product screen. |
| `outputs/ui-screenshots/proofticket-before-after-thumbnail.png` | 1672 × 941 PNG | Historical hackathon packaging visual; not a current lifecycle screenshot. |
| `outputs/ui-screenshots/proofticket-home-desktop.jpg` | 1440 × 1802 JPEG | Current local production landing page, synthetic packet hero. |
| `outputs/ui-screenshots/proofticket-home-mobile.jpg` | 390 × 2806 JPEG | Current local production landing page at phone width. |
| `outputs/ui-screenshots/proofticket-demo-review-desktop.jpg` | 1424 × 1285 JPEG | Current no-login synthetic demo at the review stage. |

These screenshots show the public experience only; they do not show signed-in account content or a real reviewer. The review-stage demo is fixed synthetic data and must not be represented as real execution or customer proof. Signed-in recipient selection and review controls were typechecked and production-built but could not be exercised in a browser session because local OAuth credentials are not configured.

## Next useful captures

- Signed-in packet detail showing authorized bridge transfer and owner review after a local OAuth test account is available.
- Exported portable receipt from a real local SQLite run, with synthetic actor IDs.

## Capture checklist

1. Use a fresh local SQLite database with synthetic demo data.
2. Follow [the five-minute workflow](../examples/five-minute-demo/README.md) and capture only screens from the actual current build.
3. Inspect every capture for private browser chrome, names, email addresses, keys, local paths, and non-demo data.
4. Verify dimensions and actual image format; do not trust filename extensions.
5. Update this inventory and rerun `npm run demo:readiness`.
6. Do not publish account exports, real evidence, or tester screenshots without explicit approval.
