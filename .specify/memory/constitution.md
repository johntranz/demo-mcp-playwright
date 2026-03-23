<!--
SYNC IMPACT REPORT
==================
Version Change:    N/A (template) → 1.0.0
Type:              MAJOR (first ratification; all principles defined from scratch)

Modified Principles:
  - (none — first ratification)

Added Sections:
  - Core Principles: I. Architecture Boundaries
  - Core Principles: II. Code Structure & Modularity
  - Core Principles: III. State Management
  - Core Principles: IV. API Design
  - Core Principles: V. Data Consistency & Schema Evolution
  - Core Principles: VI. Logging & Observability
  - Core Principles: VII. Testing & CI/CD Enforcement
  - Core Principles: VIII. Security & Access Control
  - Engineering Standards (tech stack, extensibility, performance)
  - Development Workflow (spec-driven, git, review, dependencies)
  - Governance (amendment procedure, versioning policy, compliance)

Removed Sections:
  - (none)

Templates Requiring Updates:
  ✅ .specify/templates/plan-template.md   — Constitution Check gates updated with concrete P-I–P-VIII checklist
  ✅ .specify/templates/spec-template.md   — Security & Access Control section added to Requirements
  ✅ .specify/templates/tasks-template.md  — Observability + security task categories confirmed aligned
  N/A .specify/templates/checklist-template.md — no active constitution references found; no change needed

Deferred TODOs:
  - None. All fields resolved.
-->

# Techvify Dashboard Constitution

## Core Principles

### I. Architecture Boundaries

**REQUIRED**:
- All application code MUST follow the Next.js 14+ App Router structure under `app/`.
- Feature UI MUST live under `app/[feature]/`; shared UI components under `components/`.
- Business logic MUST be extracted into `lib/` services or `hooks/`; never inlined in page
  or layout files.
- Cross-feature data sharing MUST use shared service modules in `lib/`; direct cross-module
  component imports are FORBIDDEN.

**FORBIDDEN**:
- Using the Pages Router (`pages/`) alongside the App Router.
- Circular dependencies between `app/`, `components/`, `lib/`, and `hooks/`.
- Placing business logic directly in React Server Components or layout files.
- Adding a new architectural layer without a constitution amendment.

**Enforcement**:
- ESLint `import/no-cycle` rule enforced in CI.
- Directory structure validated in CI via custom lint script.
- Violations block PR merge.

**Rationale**: Architectural drift is the primary cause of long-term unmaintainability in
Next.js monoliths. Hard directory boundaries prevent feature creep from spreading across layers.

**Violation Consequence**: PR rejected. Architect review REQUIRED before resubmission.

---

### II. Code Structure & Modularity

**REQUIRED**:
- One component per file. File name MUST match the exported component name (PascalCase).
- All reusable UI primitives MUST live in `components/ui/`.
- Feature-specific components MUST live in `components/` with a descriptive domain prefix.
- Hooks MUST live in `hooks/` and be prefixed with `use`.
- Utility functions MUST live in `lib/` and be pure, side-effect-free functions.
- Every new module MUST be independently importable without loading the entire application.

**FORBIDDEN**:
- Files exceeding 300 lines (excluding generated code and test files).
- Barrel `index.ts` files that re-export everything from a folder (use explicit named imports).
- Mixing server and client logic in the same file; `"use client"` boundary MUST be explicit.
- Inline styles — Tailwind CSS utility classes are the ONLY permitted styling mechanism.
  Example allowed: `<div className="flex items-center gap-4">`.
  Example forbidden: `<div style={{ display: "flex" }}>`.

**Enforcement**:
- ESLint `max-lines` rule set to 300.
- Code review gate: reviewers MUST flag oversized or misplaced files.
- CI lint step fails on style violations.

**Violation Consequence**: File flagged in automated lint report; blocked from merge until
resolved.

---

### III. State Management

**REQUIRED**:
- React Server Components (RSC) are the DEFAULT for all data-fetching logic.
- Client state MUST be scoped to the minimum necessary component subtree.
- UI-only state (e.g., modal open/close, active tab, theme selection) MUST use React's
  `useState` or Context; never a global store.
- Server-derivable state (e.g., current user, project list, team members) MUST NOT be
  duplicated in client state.
- When a global client store is genuinely needed, it MUST be declared in a dedicated
  `lib/store/` module with a written rationale in the PR.

**FORBIDDEN**:
- Introducing Redux, MobX, or Zustand without a constitution amendment.
- Prop drilling beyond 2 component levels — elevate to Context or colocate data fetching.
- `useEffect` for data fetching that can be performed in RSC or a Server Action.
- Optimistic updates without rollback logic.

**Enforcement**:
- ESLint `no-restricted-imports` for unapproved state libraries.
- Code review checklist item: "Is client state minimal and scoped?".

**Violation Consequence**: PR blocked; state design reviewed and revised before merge.

---

### IV. API Design

**REQUIRED**:
- All API routes MUST use Next.js Route Handlers under `app/api/v1/[resource]/route.ts`.
- Every request and response payload MUST be typed via a shared TypeScript interface in
  `lib/types/`.
- All external API calls MUST be wrapped in a service function in `lib/services/`;
  components MUST NOT call `fetch` directly.
- Route handlers MUST return a standardized response envelope:
  ```json
  { "data": "<payload>", "error": null, "meta": { "timestamp": "...", "version": "1" } }
  ```
- API routes MUST be versioned under `/api/v1/`. Bumping to `/api/v2/` is REQUIRED for
  breaking changes.

**FORBIDDEN**:
- Raw `fetch` calls inside React components or hooks.
- Returning untyped `any` from API service functions.
- Mutating server data from GET requests.
- Undocumented breaking changes to existing API contracts.

**Enforcement**:
- TypeScript `strict: true` enabled in `tsconfig.json`; `any` causes TS compile error in CI.
- OpenAPI contract file maintained per feature; diff reviewed in PRs.
- CI fails if `any` is detected in the service layer via ESLint `@typescript-eslint/no-explicit-any`.

**Violation Consequence**: PR blocked. API contract review REQUIRED.

---

### V. Data Consistency & Schema Evolution

**REQUIRED**:
- All inbound data (API requests, form submissions, external payloads) MUST be validated
  with Zod schemas defined in `lib/schemas/`.
- Schema changes MUST be accompanied by a migration plan documented in the feature spec.
- Additive changes (new optional fields) are ALLOWED in a MINOR release.
- Removing or renaming fields REQUIRES a MAJOR version bump and a deprecation notice
  in the prior release cycle.
- Data models MUST be versioned and stored under `lib/types/v[N]/`.
- Extensible tracking metrics MUST be defined as typed schema extensions in
  `lib/schemas/metrics/`; no ad-hoc metric keys in components or route handlers.

**FORBIDDEN**:
- Deploying breaking schema changes without a corresponding migration or backward-compat shim.
- Accepting unvalidated external input at any application boundary.
- Using `as unknown as T` type casting to bypass Zod validation.
- Reusing a metric key name for a different semantic meaning across schema versions.

**Enforcement**:
- Zod parse failures surface as 400 responses and are logged automatically.
- PR checklist: "Does this change include a Zod schema update and migration note?".

**Violation Consequence**: Deployment blocked. Schema review gate activated.

---

### VI. Logging & Observability

**REQUIRED**:
- All log output MUST be structured JSON:
  `{ "level", "timestamp", "context", "message", "meta" }`.
- Every API route handler MUST log: method, path, HTTP status, duration (ms), and actor
  (user ID or team ID — never raw email/name).
- All unhandled errors MUST be captured with a full stack trace and request context.
- Client-side errors MUST be reported to an error boundary and surfaced via the
  notification system (Sonner toast or equivalent).
- Key user actions MUST emit audit log events: project created/deleted, member
  added/removed, task status changed, theme changed.

**FORBIDDEN**:
- `console.log` / `console.error` in production code; use the structured logger from
  `lib/logger.ts`.
- Logging PII (names, emails, tokens, IP addresses) — use anonymized identifiers only.
- Silent error swallowing: every `catch` block MUST log the error or re-throw.

**Enforcement**:
- ESLint `no-console` rule enforced in CI.
- CI check validates all new route handlers contain at least one structured log call.
- Log schema validated in integration tests.

**Violation Consequence**: PR flagged with `observability-violation` label; blocked until
resolved.

---

### VII. Testing & CI/CD Enforcement

**REQUIRED**:
- Unit tests MUST cover all functions in `lib/` and all custom hooks in `hooks/`.
- Integration tests MUST cover every API route handler (happy path and primary error path).
- E2E tests (Playwright) MUST cover every critical user flow defined in the feature spec.
- All tests MUST pass before any PR is merged to `main`.
- Test coverage MUST NOT drop below **80%** on `lib/` and `hooks/` directories.
- Every Playwright test MUST call `await page.close()` at the end of the test body to
  release browser resources explicitly.
- CI pipeline order: lint → type-check → unit tests → integration tests → E2E tests.

**FORBIDDEN**:
- Merging to `main` without CI green status.
- Disabling or skipping tests without a documented reason and a linked follow-up issue.
- Using `test.only` or `describe.only` in committed test files.
- Mocking the module under test in its own unit tests.

**Enforcement**:
- GitHub Actions CI runs on every PR with all stages as required status checks.
- Branch protection: `main` requires passing checks and ≥1 approved review.
- Coverage report published as a PR comment on every run.

**Violation Consequence**: CI failure blocks merge. No exceptions without Tech Lead approval.

---

### VIII. Security & Access Control

**REQUIRED**:
- Every API route MUST enforce authentication before processing the request.
- RBAC MUST be applied at the route handler level with defined roles:
  `admin`, `member`, `viewer`.
- All user input MUST be sanitized before use in database queries, HTML rendering, or
  external service calls.
- HTTPS MUST be enforced in staging and production; HTTP is FORBIDDEN in production.
- Secrets MUST be stored in environment variables and MUST NOT be committed to source
  control under any circumstances.
- Dependencies MUST be audited weekly via `pnpm audit`; HIGH/CRITICAL vulnerabilities
  MUST be patched within **72 hours** of discovery.

**FORBIDDEN**:
- Exposing internal error details (stack traces, DB errors, query details) in API responses.
- Storing plaintext credentials or tokens anywhere in the codebase or logs.
- Trusting client-supplied user/role data without server-side verification.
- Using `dangerouslySetInnerHTML` without explicit sanitization (e.g., DOMPurify).
- Mutation routes without CSRF token validation.

**Enforcement**:
- `pnpm audit` runs in CI; HIGH/CRITICAL findings fail the build immediately.
- ESLint `no-secrets` and `plugin:security/recommended` rules enabled.
- Security review REQUIRED for all auth/RBAC changes.
- OWASP Top 10 checklist item in PR template for security-sensitive changes.

**Violation Consequence**: Immediate PR block. Escalated to Tech Lead. No deployment until
resolved.

## Engineering Standards

### Technology Stack (Non-Negotiable)

- **Framework**: Next.js 14+ (App Router) — no downgrade, no alternative framework without
  amendment.
- **Language**: TypeScript with `strict: true` — no `.js` source files permitted.
- **UI Library**: Shadcn/ui + Tailwind CSS — no alternative component libraries without
  amendment.
- **Validation**: Zod — single validation library; no Yup, Joi, or custom validators.
- **Testing**: Vitest (unit/integration) + Playwright (E2E).
- **Package Manager**: pnpm — no npm or yarn in this repository.
- **Node Version**: LTS (≥20) — pinned in `.nvmrc` and `package.json#engines`.

### Extensibility Rules

- **New tracking metrics**: MUST be defined as typed schema extensions in
  `lib/schemas/metrics/`. No ad-hoc metric keys in components or route handlers.
- **New modules**: MUST follow the established folder convention and be registered in the
  module registry (`lib/modules/registry.ts`). Existing modules MUST NOT be modified to
  accommodate a new module — extend, don't modify.
- **New team/project types**: MUST extend existing TypeScript discriminated unions; parallel
  type trees are FORBIDDEN.
- **Scaling**: Route handlers MUST be stateless; horizontal scaling MUST be achievable
  without code changes.

### Performance Standards

- **Core Web Vitals**: LCP < 2.5s, FID < 100ms, CLS < 0.1 (measured via Vercel Analytics
  or equivalent in production).
- **API response time**: p95 < 300ms for read operations; p95 < 1000ms for write operations.
- **Bundle size**: Client JavaScript bundle MUST NOT increase by > 10 KB (compressed) per
  feature PR. Measured by `next build` output.
- **Image optimization**: All images MUST use Next.js `<Image>` with explicit `width` and
  `height`.

## Development Workflow

### Spec-Driven Development (NON-NEGOTIABLE)

Every feature MUST follow this sequence without exception:

1. `spec.md` created and approved (via `/speckit.specify`)
2. `plan.md` created (via `/speckit.plan`)
3. `tasks.md` generated (via `/speckit.tasks`)
4. Implementation begins

No implementation work begins before `spec.md` is approved. No exceptions.

### Git & Branch Strategy

- Feature branches: `[issue-number]-[short-description]` (e.g., `42-project-log-tracking`).
- Direct commits to `main` are FORBIDDEN.
- All PRs MUST reference a spec (`spec.md`) and at least one task ID from `tasks.md`.
- Commit messages MUST follow Conventional Commits: `type(scope): description`.

### Code Review Requirements

- Every PR MUST receive ≥1 approval from a team member who did not author the PR.
- Reviewers MUST verify the Constitution Check in `plan.md` is fully checked off.
- PRs exceeding 400 lines of change MUST be split unless they are generated/migration code.

### Dependency Management

- New runtime dependencies MUST be evaluated for: bundle size impact, maintenance activity,
  license compatibility (MIT or Apache-2.0 only), and security posture.
- Evaluation MUST be documented in the PR description before merging.

## Governance

This constitution is the supreme authority for all engineering decisions on the Techvify
Dashboard project. It supersedes all prior informal agreements, preferences, or conventions.

### Amendment Procedure

1. Author opens a PR with proposed changes to this file and a written rationale.
2. All active team members MUST review; ≥2 approvals required.
3. Version MUST be bumped per the versioning policy and reflected in the Sync Impact Report.
4. All dependent templates (`.specify/templates/`) MUST be updated in the same PR or a
   linked follow-up PR merged within 48 hours.
5. The amended constitution takes effect upon merge to `main`.

### Versioning Policy

- **MAJOR (X.0.0)**: Removal or redefinition of an existing principle; breaking governance change.
- **MINOR (x.Y.0)**: New principle or section added; materially expanded guidance on an
  existing principle.
- **PATCH (x.y.Z)**: Clarifications, wording improvements, typo fixes; no semantic change.

### Compliance Review

- Constitution compliance MUST be verified at every PR review via the Constitution Check
  in `plan.md`.
- A full compliance audit MUST be conducted at the start of each quarter.
- Repeated violations by the same contributor trigger a mandatory architecture review
  session with the Tech Lead.

### Precedence

- Constitution > ADRs > Team conventions > Individual preference.
- If a situation is not covered by this constitution, the most restrictive reasonable
  interpretation applies until an amendment clarifies it.

**Version**: 1.0.0 | **Ratified**: 2026-03-23 | **Last Amended**: 2026-03-23
