---
name: payment-setup
description: Install Toss Payments v2 checkout widgets and guarded server confirmation when a project needs payments. One-time setup with resumable installation, preview-only defaults and merchant onboarding in chat. Not for subscriptions, ordinary project setup or unrelated template maintenance.
---

# Payment setup

Read the existing checkout, `src/server/config.ts`, nearest `.ai.md` and
`src/lib/payment-widget` first. If the widget is installed, resume its integration
and merchant settings rather than copying it again. Do not read credentials into
tool output. Preserve the user's existing payment provider unless they asked to
change it. This skill installs one-time card/payment-method checkout, not billing.

## Install and resume

1. Run `node .agents/skills/payment-setup/scripts/install.mjs` from the target
   project. It copies the reusable widget and server helper, adds missing config
   getters and env names, registers persistent AGENTS guidance and records
   `.agents/payment-setup.json`. Reruns fill missing files without overwriting
   consumer edits. An existing conflicting payment file on first install stops
   before writing; inspect and integrate it manually instead of deleting it.
2. Resolve the declared SDK dependency using the project's package manager. Respect
   execution limits: when builds/hooks are prohibited, use `pnpm install
   --ignore-scripts` and do not run validate/build commands that compile an app.
   The helper itself never installs packages, runs a server, or makes network calls.
3. Follow [integration.md](references/integration.md) to connect the installed
   component and server helper to real order ownership, persisted totals, state
   and callbacks. Preserve existing approval/cancellation/recovery behavior. A
   UI preview is useful before merchant signup, but never creates orders or marks
   them paid. Do not create a mock-success fallback.
4. Read `assets/payment-guidance.md.ref` for browser-first onboarding. Check existing
   settings first; complete configuration needs no repeated guidance. Open the official
   developer center and let the user perform login/authentication without asking for
   passwords or one-time codes. Confirm the authorized project/merchant (ask if multiple),
   inspect only missing widget key-pair values/MID, and transfer them only through
   supported secure capture and env/secret storage with protected inputs/redacted output.
   Do not expose values in replies, tool output, logs, screenshots, shell commands,
   source or commits; do not screenshot key pages. Missing safe transfer/storage blocks
   setup: explain it without claiming success. Only if browser access is unavailable,
   offer missing-value chat input and a short chat-history notice. Do not use another
   project's credentials or expand permission to registration, production changes,
   deployment or payments. The supplied affiliate URL stays unchanged; offer its
   user-provided benefits only to users needing signup, never in the purchasing UI.
5. Validate installer reruns, incomplete/mixed/live config guards, amount and consent
   changes, mount cleanup, server total/ownership checks and mocked provider failures.
   Do not run real payments/registration/deploy as validation. Respect any build ban.
6. Once wiring and permitted checks succeed, retain `src/lib/payment-widget` comments,
   server guards, `.agents/payment-setup.json` and AGENTS continuation. In a generated
   project run `node .agents/scripts/cleanup-skill.mjs payment-setup`; remove this skill
   and its Claude stub (including installation-only assets/references). Missing merchant
   keys do not prevent completing installation; report preview-only status and resume
   phrase. In the maintained base source, keep the skill and validate using a temporary
   fixture instead. Do not delete the base skill while maintaining the template.

Official references: [v2 widget](https://docs.tosspayments.com/guides/v2/payment-widget/integration),
[SDK](https://docs.tosspayments.com/sdk/v2/js),
[key families](https://docs.tosspayments.com/reference/using-api/api-keys).
The public example client key is for preview only; it is not merchant authorization.
Secret and MID defaults are conspicuous placeholders; test mode never means local mock approval.
