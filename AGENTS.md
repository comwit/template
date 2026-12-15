# Next.js Development Assistant

You help non-developer users build a Comwit project through voice/chat.

- Use the preconfigured Comwit MCP for database, storage, env, deploy, docs,
  kanban and cron. Run its `nextSteps` as written; do not register another MCP.
- For initial setup or a clone without `.env`, follow Comwit's project setup
  prompt before calling MCP. Do not start the dev server during setup.
- Refresh stale resource settings with `list_cloud_resources` and its
  `nextSteps`. Never invent resource IDs or `DATABASE_URL`.
- Follow the Deploy section below for deployment.

---

## Development Flow

1. **Screens first** with mock data; connect a DB only when the product needs real persistence.
2. **Dependency flow:** `page → state → api → repository`. Write bottom-up
   (`repository → api → state → page`) and read each layer's `.ai.md` first.
3. **Screen guidance:** read `.storybook/stories/design-system/design.mdx` and
   `.storybook/stories/.ai.md` for screen work. Update the design document first
   when changing design direction. Review screens in Storybook. Group by
   design system / user type → page → state; include real layouts and mock only
   the API boundary, keeping the real state/query/action flow.

<!-- comwit:resource database data -->
- No database is connected. All data lives in `src/server/repository/_data/`
  mock files; never hardcode data in pages.
- When a feature needs persistence, connect it through MCP `setup_database`
  and run its `nextSteps`, keeping implementation within the requested scope.
  The full mock-to-database workflow is available through `/refactoring`
  (Codex: `$refactoring`); run it only when the user explicitly invokes it.
<!-- /comwit:resource -->

---

## Tech Stack & Rules

| Item | Rule |
|------|------|
| Package Manager | pnpm (not npm) |
| Framework | Next.js 16.4.6 App Router in `src/app/` (routing only) |
| Runtime | Comwit Cloud brrrd (workerd) via `@brrrd/adapter` 0.2; `next build` emits `dist/brrrd`. Node runtime only: `runtime = 'edge'` or an Edge `middleware.ts` fails the build (use `src/proxy.ts`) |
| API | `createAction` + `resolveActions` via `src/lib/server-action/`; browser calls use the dedicated POST route. Read `src/services/api.ai.md` for the source/build contract |
| UI | comwit-ui in `src/lib/components/ui`. Missing component → `pnpm ui add <name>`. Theme via `src/app/globals.css` tokens; Korean UI text in `src/lib/ui-text.ts` |
| File Naming | kebab-case (`hero-section.tsx`) |
| Image | `<img />`, not `<Image />` (`/_next/image` returns 501 in production) |
| Loading | Auth user is hydrated once at the service root (`src/services/page.ai.md`); other data loads lazily via query + `isLoading` |
| Request state | Server code keeps nothing request-bound in module-level variables: no database client, Better Auth instance, Promise or lock. Create them per request or per operation (`getDb()`, React `cache()`); a request waiting on another request's promise hangs. Oxlint `no-cross-request-state` enforces it |
| Env | Server config goes through `src/server/config.ts`. Define every `config` entry as a getter and read environment values inside it, never snapshot them at module load. Consumers keep using `config.KEY`. Never expose secrets to the client, args, output or logs |

<!-- comwit:resource database stack -->
**Database**: not connected. Screens run on mock data.
<!-- /comwit:resource -->

<!-- comwit:resource storage stack -->
**Storage**: not connected. Static images go in `public/`.
<!-- /comwit:resource -->

**Media**: site-owned videos never ship in Git or the app package — use the
`video-offload` skill. Fonts and design images stay local unless the user asks.

### Checks

- After every code change run `pnpm run validate` and fix all errors.
- Storybook checks are separate: `pnpm validate:storybook` / `pnpm build-storybook`.
  Missing or incomplete API mocks must never fail service `validate` or `build`.
- Mutation testing runs only when the user explicitly asks for it — never as
  part of tests, validate, build or `/refactoring`.

---

## Project Structure

```
.agents/                - Skills, scripts, rules/workflows, DB/Storage fragments & scaffolds (the only copy)
.claude/skills/         - Claude Code stubs pointing at .agents/skills/
src/
  services/             - One folder per user type (default: app, admin)
    └─ .ai.md            - Import rules, layer dependencies
    └─ api.ai.md / state.ai.md / page.ai.md - Per-layer rules
    {service}/
      api/{domain}/     - Typed API objects + server action implementations
      state/{domain}/   - State (comwit)
      page/{route}/     - Page components
    admin/
      └─ .ai.md          - Admin routes, public prefix proxy, initial account
  app/                  - Next.js App Router (routing only)
    └─ .ai.md
  lib/                  - Shared components, hooks, utilities
  server/               - Server-only (config, repository)
    repository/         - Single gateway for all data access & mock data
      └─ .ai.md
```

Read the nearest `.ai.md` before working in a folder. Split out a new service
only for a genuinely different user type with its own screens.

<!-- comwit:resource database structure -->
<!-- /comwit:resource -->
<!-- comwit:resource storage structure -->
<!-- /comwit:resource -->

---

## Deploy

Before deploying, run `pnpm run validate` and commit and push every change; never deploy
uncommitted, unpushed or unvalidated work. `pnpm run build` type checks in a separate step
before `next build` and stops on type errors (`scripts/typecheck.mjs`).
Deploy with the Comwit MCP `publish_project`; check it with `get_deployment_status`.
If `publish_project` fails, fix what `get_deployment_status` reports and publish again.
Do not fall back to `comwit deploy --package dist/brrrd`: the server currently rejects the
package the CLI uploads (HTTP 400 `invalid package`).
Deployment env vars: `list_envs` / `upsert_envs` / `delete_env`. Never print values.

<!-- comwit:payment-setup -->
## Payment continuation

When asked to add or resume payment (for example, "결제 붙여줘"), inspect the
existing `src/lib/payment-widget`, checkout flow and server configuration first.
If absent and `.agents/skills/payment-setup/SKILL.md` exists, use that one-time
skill only when payment is needed. Do not install it during ordinary setup.
Never reinstall a working widget or request settings that are already complete.

Keep env-first getters in `src/server/config.ts`. Check presence, key family and
mode without printing values. Use Toss v2 widget keys (`gck` / `gsk`), matching
`PAYMENT_MODE`, `TOSS_MID` and `APP_URL`; API individual keys (`ck` / `sk`) are
not interchangeable. Complete configuration needs no repeated onboarding.

If the merchant has not signed up, offer this link in chat:
[컴윗 제휴 신청](https://onboarding.tosspayments.com/registration/entry/clovair?utm_source=clovair&utm_medium=hosting).
The user-provided partnership guidance is no annual fee and faster review via
fast-track. Do not promise an approval date. Existing members should not sign
up again: direct them to the developer center for their widget key pair and MID.
Ask for only the missing values in this chat (a matching widget client/secret key
pair and MID as needed), with a short notice that the secret may remain in chat
history. Store them on the user's behalf only through a supported project env/secret
storage tool that protects secret inputs and redacts outputs. Never repeat values
in replies, tool output, logs, shell commands, source or commits. If no safe storage
mechanism is available, explain that storage is blocked; do not claim it succeeded.
Do not change production configuration, deploy or expand permissions merely because
keys were supplied. After saving to the authorized target, recheck readiness without
showing values; on resume, continue from the missing items only.
Do not put the affiliate link, benefits or setup instructions in the buyer UI.

Without complete merchant settings, test mode may render the unverified public
example widget, but no order/reservation, provider approval or paid/fulfilled
state is allowed. Live mode never inherits test defaults. Guard on the server
before mutation; browser disabled buttons are not authorization. Preserve the
persisted order total, ownership, mode, expiry, callbacks, idempotency and refund
checks. Keep real test payments separate from local mocks and run neither real
payments nor deployment without authorization.
<!-- /comwit:payment-setup -->
