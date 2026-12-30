> Historical Round 2 baseline. The professional edition supersedes anonymous token storage with account authentication; see the root README.

# Round 2 feature and plan traceability

| Round 1 / Round 2 capability | Delivered status |
|---|---|
| Paste request and preserve exact original | Implemented |
| Privacy pattern mask and preview | Implemented; recognised patterns only |
| Gemini semantic extraction + Zod | Implemented adapter; configure key; live unverified |
| Exact evidence span and rejection | Implemented; UTF-16 offsets, repeated-match handling |
| Ambiguity / vague / conditional / negation | Implemented curated patterns + AI suggestions |
| Conflict detection | Implemented limited contradiction rules; not general semantic reasoning |
| Confirmed / Unclear / Missing / Rejected | Implemented |
| Seven-dimension applicability and questions | Implemented rule templates, AI candidate clarification questions |
| Priority weighting | Implemented 40/25/20/15 formula |
| Advisory risks | Implemented, updated with review decisions |
| Editable requirements, copy, checklist and editable draft | Implemented |
| Client reply review | Implemented related-record suggestions, conflict flags, gap-resolution proposals and human approval |
| Optional MongoDB | Implemented private token access; requires Atlas configuration |
| External integrations | Excluded per MVP |
| GitHub CI / Render / Vercel / Docker | Configuration included; public deployment pending user accounts |
| Annotation dataset, AI comparison, k6 load tests | Deferred; no invented results |

## Actual architecture changes
- Native TypeScript backend on Node 22.18+; no compilation step needed for the backend.
- Rule-based degraded mode remains usable without Gemini; explicitly labeled, never claimed as successful AI processing.
- Private anonymous capability tokens replace login for optional saves. The required judge workflow does not need saves or a login.
- Tailwind and Vitest replaced by custom responsive CSS and Node's built-in test runner. Supertest API integration tests included.
- Curated templates and targeted matching for the MVP; semantic entailment, deeper AI gap suggestions and comprehensive reconciliation remain future work.

## Submission checklist
- [ ] Configure real Gemini and Atlas values in Render.
- [ ] Deploy public Vercel frontend and backend; test /api/health.
- [ ] Verify the whole workflow in incognito without login.
- [ ] Paste final public Vercel and GitHub URLs in Round 2 form.
- [ ] Include Round 2 update PDF, completed features, technology, changes and three meaningful Round 3 improvements.

## Verification results
- 21/21 Node domain and Supertest API tests passed.
- Frontend TypeScript check and Vite production build passed.
- Headless Chromium end-to-end flow passed: no-login sample analysis, exact source highlight, requirement edit, deliverable checklist, client question decision, approved client reply and gap resolution, custom draft edit, clipboard copy, and responsive viewport width.
- Live Gemini/Atlas connections and public hosted links were not tested without account configuration.
