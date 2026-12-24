---
name: open-shop
description: Turn the sample shop into a real one the owner can edit. Connects database and storage, copies the sample products, detail pages, photos, stock, banners and home sections into them, prepares the admin and switches the site to live data. Use when the user asks to connect a database or storage, edit products in the admin, start selling, take real orders or logins, or asks why the admin is empty or an order was not received.
---

# Open the shop

The tables, migrations and admin already exist; only the database and storage are
not connected. What visitors see now is a sample from `src/lib/sample-shop`, and
their cart and orders stay in their own browser. This skill moves the same shop
into the database, so the screens stay as they are and the owner edits them.

Run it from start to finish. "DB 연동해줘" or "스토리지 연동해줘" alone also means all of it:
copying the sample needs both, so say in one sentence that you will connect both.

## Check what is already done

Run only the missing steps. Never print environment values.

| Step | Done when |
| --- | --- |
| Database, storage | `list_cloud_resources` shows both `ready`, and `.env` has `DATABASE_URL` and `COMWIT_STORAGE_PUBLIC_BASE_URL` |
| Tables and sample | `pnpm seed:catalog` succeeds with 0 new products (safe to rerun) |
| Live | `list_envs` has `NEXT_PUBLIC_SHOP_MODE=live` and the last deployment is newer |

## Steps

1. **Say what will happen.** A database and a public photo storage will be created, the
   sample shop copied in, and the site switched to the real shop at the end. When the
   user asked for the connection, that request is the approval for steps 2 to 8,
   migration included: start without asking again. When you are the one suggesting it,
   wait for a yes. Ask for the admin login (step 6) and shop details (step 7) in one
   message now, and keep working while they answer.
2. **Connect.** Follow `docs/shop-resources.md`: `setup_database`, then
   `setup_storage` with `"public": true`, and run every returned `nextSteps`. Keep
   the existing schema and storage client; do not install a generic scaffold.
3. **Create the tables.** Summarize `migrations/`, then run `pnpm drizzle-kit migrate`.
   If the database already holds other tables, stop and ask.
4. **Copy the shop.** Run `pnpm seed:catalog`. It uploads the photos and registers the
   categories, products with their detail pages, options and stock, banners and home
   sections. It never overwrites a product the owner edited or a saved home.
5. **Settings.** Put these in the local `.env` and in `upsert_envs`:
   `NEXT_PUBLIC_SHOP_MODE=live`, `APP_URL` and `SITE_URL` (the deployed address in
   `upsert_envs`, see Deploy step 1 in `AGENTS.md`; the local one in `.env`, without
   `SITE_URL`), `SHOP_NAME`, and
   different long random values for `APP_AUTH_SECRET` and `ADMIN_AUTH_SECRET` if
   missing. Keep existing secrets, since changing them signs everyone out. Set the admin
   path with `pnpm admin:path` and register `NEXT_PUBLIC_ADMIN_BASE_PATH` too.
6. **Admin account.** The owner chooses the login ID and password. Follow
   `src/services/admin/.ai.md`; never invent or show them.
7. **Shop details.** Ask for the real business details in `src/lib/shop-info.ts`. Until
   they are given, keep the placeholders and say so.
8. **Check, then publish.** Locally compare the home, one product and the admin product
   list with the sample. Run `pnpm run validate`, commit, push, publish and open the
   live site.

## If something fails

| Problem | Do |
| --- | --- |
| `seed:catalog` stops | Check that both resources are `ready` and the migration ran, then run it again. It continues where it stopped and skips uploaded photos. |
| Photos point to an old storage | Remove `.agents/state/seed-photos.json` and run it again before any product is registered. |
| The shop is empty after switching | Step 4 did not finish. Take `NEXT_PUBLIC_SHOP_MODE` out, publish, finish step 4, then switch again. |
| The home or a product did not change on a rerun | Intended: saved homes and existing products are never overwritten. Edit them in the admin. |

## Tell the user

- The shop looks the same. Give the full admin address and say where things are:
  상품과 SKU → 수정 for photos, options, prices and 상세페이지; 상품과 SKU → 카테고리 관리 for
  category names and photos; 재고 for stock; 연결 설정 for banners and home sections.
- Products, prices, facts and stock are examples. They must be replaced before selling,
  along with the business details. Each detail page says so at the bottom until the
  owner clears "맨 아래 안내".
- Orders open only after payment is set up. Until then checkout says payment is being
  prepared. When asked, continue with "Payment continuation" in `AGENTS.md`.

## Do not

- Do not switch to live before step 4 succeeds: an empty database shows an empty shop.
- Do not edit `src/lib/sample-shop` to change a live shop. Use the admin.
- Do not delete `src/lib/sample-shop` or `public/sample`: stories and tests use them.
