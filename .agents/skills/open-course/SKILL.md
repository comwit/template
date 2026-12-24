---
name: open-course
description: Turn the sample course platform into a real one the owner can edit. Connects database and storage, copies the sample categories, instructors, courses with their curriculum, bundles, banners and notices into them, prepares the admin and switches the site to live data. Use when the user asks to connect a database or storage, edit courses in the admin, start selling, take real enrolments or logins, or asks why the admin is empty or an enrolment was not received.
---

# Open the course platform

The tables, migrations and admin already exist; only the database and storage are
not connected. What visitors see now is a sample from `src/lib/sample-course`, and
their enrolments and progress stay in their own browser. This skill moves the same
platform into the database, so the screens stay as they are and the owner edits them.

Run it from start to finish. "DB 연동해줘" or "스토리지 연동해줘" alone also means all of it:
copying the sample needs both, so say in one sentence that you will connect both.

## Check what is already done

Run only the missing steps. Never print environment values.

| Step | Done when |
| --- | --- |
| Database, storage | `list_cloud_resources` shows both `ready`, and `.env` has `DATABASE_URL` and `COMWIT_STORAGE_PUBLIC_BASE_URL` |
| Tables and sample | `pnpm seed:catalog` succeeds with 0 new courses (safe to rerun) |
| Live | `list_envs` has `NEXT_PUBLIC_COURSE_MODE=live` and the last deployment is newer |

## Steps

1. **Say what will happen.** A database and a public image storage will be created, the
   sample platform copied in, and the site switched to the real platform at the end.
   When the user asked for the connection, that request is the approval for steps 2 to
   8, migration included: start without asking again. When you are the one suggesting
   it, wait for a yes. Ask for the admin login (step 6) and operator details (step 7) in
   one message now, and keep working while they answer.
2. **Connect.** Follow `docs/course-resources.md`: `setup_database`, then
   `setup_storage` with `"public": true`, and run every returned `nextSteps`. Keep
   the existing schema and storage client; do not install a generic scaffold.
3. **Create the tables.** Summarize `migrations/`, then run `pnpm drizzle-kit migrate`.
   If the database already holds other tables, stop and ask.
4. **Copy the platform.** Run `pnpm seed:catalog`. It uploads the pictures and registers
   the categories, instructors, courses with sections and lessons, bundles, banners and
   notices. It never overwrites a course the owner edited, and leaves banners and
   notices alone once any exist.
5. **Settings.** Put these in the local `.env` and in `upsert_envs`:
   `NEXT_PUBLIC_COURSE_MODE=live`, `APP_URL` and `SITE_URL` (the deployed address in
   `upsert_envs`, see Deploy step 1 in `AGENTS.md`; the local one in `.env`, without
   `SITE_URL`), `PLATFORM_NAME`, and
   different long random values for `APP_AUTH_SECRET` and `ADMIN_AUTH_SECRET` if
   missing. Keep existing secrets, since changing them signs everyone out. Set the admin
   path with `pnpm admin:path` and register `NEXT_PUBLIC_ADMIN_BASE_PATH` too.
6. **Admin account.** The owner chooses the login ID and password. Follow
   `src/services/admin/.ai.md`; never invent or show them.
7. **Operator details.** Ask for the real business details in `src/lib/site-info.ts`.
   Until they are given, keep the placeholders and say so.
8. **Check, then publish.** Locally compare the home, one course with its curriculum and
   the admin course list with the sample. Run `pnpm run validate`, commit, push,
   publish and open the live site.

## If something fails

| Problem | Do |
| --- | --- |
| `seed:catalog` stops | Check that both resources are `ready` and the migration ran, then run it again. It continues where it stopped and skips uploaded pictures. |
| Pictures point to an old storage | Remove `.agents/state/seed-photos.json` and run it again before any course is registered. |
| The platform is empty after switching | Step 4 did not finish. Take `NEXT_PUBLIC_COURSE_MODE` out, publish, finish step 4, then switch again. |
| A course, banner or notice did not change on a rerun | Intended: existing ones are never overwritten. Edit them in the admin. |

## Tell the user

- The platform looks the same. Give the full admin address and say where things are:
  강의 → 수정 for the description, price, sections, lessons and video addresses; 강의 →
  강사 for instructor profiles; 디지털 상품 for bundles and files; 배너 for the home
  banners and their text; 공지 for notices.
- Sample lessons have no video. Each lesson takes an unlisted YouTube address or a
  video file address; videos are never uploaded to project storage.
- Courses, prices and instructors are examples and must be replaced before selling,
  along with the operator details. Enrolments made on the sample stayed in visitors'
  browsers and are not carried over.
- Paid enrolment opens only after payment is set up. Free courses work at once. When
  asked, continue with "Payment continuation" in `AGENTS.md`.

## Do not

- Do not switch to live before step 4 succeeds: an empty database shows an empty site.
- Do not edit `src/lib/sample-course` to change a live platform. Use the admin.
- Do not delete `src/lib/sample-course` or `public/sample`: stories and tests use them.
