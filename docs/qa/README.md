# QA
The automated test suite covers the guest analysis workflow and server-side account/brief ownership using an isolated test repository. The frontend production build validates TypeScript and asset bundling.

For a browser smoke test, start local backend and frontend, install playwright-core in your test environment and set CHROMIUM_PATH to a working Chromium binary. Run browser-smoke.mjs. It enters as a guest and exercises the existing analyze/edit/reconcile/export workflow. The updated browser smoke script was not executed in the upgrade workspace because its Chromium executable was unavailable.

For authenticated acceptance, configure a test Atlas database, use a separate browser profile for each of two test accounts, save and restore briefs, verify they cannot see one another, verify logout and session expiry, test mobile and keyboard navigation, and enable reduced-motion to confirm that the decorative trail stops.
