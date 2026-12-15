---
name: app-setup
description: One-time mobile app setup with bottom tabs, fullscreen details, app bars with history-aware back/fallback, SSGOI page-boundary transitions that keep Back state under Cache Components, viewport and PWA installation/banner. Leaves .ai.md guidance and removes itself. Use for requests to build a mobile app, add bottom navigation, or create tab screens before the first app screen; not ordinary websites or template maintenance.
---

# app-setup

Use once, before the first app screen, when the user asks for a mobile app, bottom navigation or tab screens.
Read https://library.comwit.io/ui/llms/mobile.txt completely and follow it; its "Comwit Template projects" section runs this skill's installer and cleanup.

## Shop branch

This branch already installs the shell, route groups, PWA and boundary test.
Read `docs/shop-design.md` before altering them. Extend existing tabs and pages;
do not run first-time setup or cleanup in the maintained template. Keep only
working shopping destinations and reuse the existing `isMobile` decisions.
For generated shops, remove this skill through its dedicated
`node .agents/skills/app-setup/scripts/complete-shop.mjs` only after verifying the
existing setup. Shop setup cleanup remains a separate operation.
