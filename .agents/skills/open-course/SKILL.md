---
name: open-course
description: Turn the sample course platform into the owner's own. Fits the name, colors, copy, courses, curriculum, instructors, prices and contact details to the business, connects database and storage, copies the categories, instructors, courses with their curriculum, bundles, banners and notices into them, prepares the admin and switches the site to live data. Use when the user sends the setup message with their business details, asks to fit the site to their courses, connect a database or storage, edit courses in the admin, start selling, take real enrolments or logins, or asks why the admin is empty or an enrolment was not received.
---

# Open the course platform

The tables, migrations and admin already exist; only the database and storage are
not connected. What visitors see now is a sample from `src/lib/sample-course`, and
their enrolments and progress stay in their own browser. This skill makes that sample
the owner's platform, then moves it into the database so the owner edits it in the admin.

Run it from start to finish.

- The setup message with business details, or "우리 강의에 맞게 바꿔 줘": fit the platform
  first (steps 1 to 3), then connect.
- "DB 연동해줘" or "스토리지 연동해줘" alone: start at step 4 with the sample as it is.
  Copying needs both resources, so say in one sentence that you will connect both.

## Check what is already done

Run only the missing steps. Never print environment values.

| Step | Done when |
| --- | --- |
| Fitted to the business | `src/lib/site-info.ts` and `src/lib/sample-course/items.ts` hold the owner's details and courses |
| Database, storage | `list_cloud_resources` shows both `ready`, and `.env` has `DATABASE_URL` and `COMWIT_STORAGE_PUBLIC_BASE_URL` |
| Tables and sample | `pnpm seed:catalog` succeeds with 0 new courses (safe to rerun) |
| Live | `list_envs` has `NEXT_PUBLIC_COURSE_MODE=live` and the last deployment is newer |

## Steps

1. **Check what was given.** Read the message, any attached files and
   `src/lib/site-info.ts`. Note what is filled in, what is blank and what is still a
   placeholder. If the platform is already live, change it in the admin instead of the
   sample files and skip to what is missing.
2. **Ask for the blanks once.** One message with everything you still need: the blank
   lines, legal details for the footer (대표, 사업자등록번호, 통신판매업 번호), a logo,
   course pictures and instructor photos if they have any, and the admin login ID and
   password (step 9). Do not ask again for what was given. If the owner says to decide or
   leaves something open, keep the sample there and list it at the end. Keep working on
   what is already known.
3. **Fit the platform to the business.** Change every place in the table below, then open
   the home, the course list, one course with its curriculum, the classroom and the
   enrolment sheet at 1440px and 390px. No sample name, course or placeholder may remain
   where the owner gave a real one. While `course-setup` is still installed and the owner
   asked for a look, shape the screens with that skill first and return here.
4. **Say what will happen.** A database and a public image storage will be created, the
   platform copied in, and the site switched to the real platform at the end. The setup
   message or a request to connect is the approval for the remaining steps, migration
   included: go on without asking again. When you are the one suggesting it, wait for a yes.
5. **Connect.** Follow `docs/course-resources.md`: `setup_database`, then
   `setup_storage` with `"public": true`, and run every returned `nextSteps`. Keep
   the existing schema and storage client; do not install a generic scaffold.
6. **Create the tables.** Summarize `migrations/`, then run `pnpm drizzle-kit migrate`.
   If the database already holds other tables, stop and ask.
7. **Copy the platform.** Run `pnpm seed:catalog`. It uploads the pictures and registers
   the categories, instructors, courses with sections and lessons, bundles, banners and
   notices. It never overwrites a course the owner edited, and leaves banners and
   notices alone once any exist, so fitting the platform (step 3) comes before this step.
8. **Settings.** Put these in the local `.env` and in `upsert_envs`:
   `NEXT_PUBLIC_COURSE_MODE=live`, `APP_URL` and `SITE_URL` (the deployed address in
   `upsert_envs`, see Deploy step 1 in `AGENTS.md`; the local one in `.env`, without
   `SITE_URL`), `PLATFORM_NAME`, and
   different long random values for `APP_AUTH_SECRET` and `ADMIN_AUTH_SECRET` if
   missing. Add `REFUND_WINDOW_DAYS` or `REFUND_FULL_PROGRESS` only when the owner wants a
   more generous refund. Keep existing secrets, since changing them signs everyone out. Set the admin
   path with `pnpm admin:path` and register `NEXT_PUBLIC_ADMIN_BASE_PATH` too.
9. **Admin account.** The owner chooses the login ID and password. Follow
   `src/services/admin/.ai.md`; never invent or show them.
10. **Check, then publish.** Locally compare the home, one course with its curriculum and
    the admin course list with what you checked in step 3 (or the sample). Run
    `pnpm run validate` and `pnpm test`, commit, push, publish and open the live site.

## What to change for the business

Use only what the owner gave. Never invent careers, student numbers, reviews, awards or
certifications; leave out what is unknown and list it at the end.

| What | Where |
| --- | --- |
| Name, one-line intro, contact, address, contact hours, business numbers | `src/lib/site-info.ts`. Header, footer, app name and tab titles follow it. |
| Categories, instructors, courses, sections and lessons, prices, bundles, banners, notices | `src/lib/sample-course/items.ts`. Replace the sample courses; do not mix them with real ones. Empty `bundles` when nothing is sold as a set. A banner's `color` matches the edge of its picture. |
| Lesson videos | `video` of each lesson: an unlisted YouTube address or a video file address. Without one the lesson shows its text only. |
| Refund rule | "Refunds" in `AGENTS.md`. Blank means the default: only opened lessons are deducted. If the owner gives a more generous rule, set the two settings in step 8. Do not build a stricter one. |
| Page titles and words such as 강의 | `courseText` in `src/lib/ui-text.ts` |
| Bottom tabs on phones | `src/services/app/page/layout/app-tabs.ts`. Without materials to sell, take the 자료 tab out as described in `src/app/.ai.md`. |
| Colors | The project theme `:root` at the top of `src/app/globals.css` (`--brand`, `--brand-strong`), `themeColor` in `src/lib/pwa/config.ts`. Keep text contrast at 4.5:1 or more. |
| Pictures | `public/sample/`. Use the owner's pictures and set the size of any that is not 16:9 in `pictureSizes`. Without pictures, keep the sample ones that still fit and give the owner the list of what to replace. |
| Favicon and app icons | `pnpm brand:icons <square picture>`, 1024px or larger |
| Share image, sitemap, search listing | The `seo-optimize` skill |

Tests and stories read the sample, so they follow these changes. If one fails after the
change, the sample broke a rule (a banner or bundle pointing to a missing course, a
missing picture, a course without lessons); fix the sample, not the test.

## If something fails

| Problem | Do |
| --- | --- |
| `seed:catalog` stops | Check that both resources are `ready` and the migration ran, then run it again. It continues where it stopped and skips uploaded pictures. |
| Pictures point to an old storage | Remove `.agents/state/seed-photos.json` and run it again before any course is registered. |
| The platform is empty after switching | Step 7 did not finish. Take `NEXT_PUBLIC_COURSE_MODE` out, publish, finish step 7, then switch again. |
| A course, banner or notice did not change on a rerun | Intended: existing ones are never overwritten. Edit them in the admin. |

## Tell the user

- What still uses the sample: pictures, texts and details the owner did not give.
- The live platform looks like the one just checked. Give the full admin address and say
  where things are: 강의 → 수정 for the description, price, sections, lessons and video
  addresses; 강의 → 강사 for instructor profiles; 디지털 상품 for bundles and files; 배너
  for the home banners and their text; 공지 for notices.
- Lessons without a video address show text only. Each lesson takes an unlisted YouTube
  address or a video file address; videos are never uploaded to project storage.
- Whatever is still a sample (courses, prices, instructors, operator details) must be
  replaced before selling. Enrolments made on the sample stayed in visitors' browsers
  and are not carried over.
- Refunds: learners see the amount before asking, and 환불 신청 in the admin approves it. It is
  not legal advice: the owner should read 환불 in `README.md` (판매자가 확인할 것) before selling
  and confirm it fits their courses.
- Paid enrolment opens only after payment is set up. Free courses work at once. When
  asked, continue with "Payment continuation" in `AGENTS.md`.

## Do not

- Do not switch to live before step 7 succeeds: an empty database shows an empty site.
- Do not edit `src/lib/sample-course` to change a live platform. Use the admin.
- Do not delete `src/lib/sample-course` or `public/sample`: stories and tests use them.
