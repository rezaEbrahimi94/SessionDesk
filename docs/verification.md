# Verification guide

## Coverage

| Feature | Implementation | Proof |
|---|---|---|
| Next.js App Router, TypeScript, Supabase (`supabase-js`, `@supabase/ssr`, PostgreSQL) | Next.js 16.4.6, TypeScript 5.9 in strict mode, both Supabase libraries | `npm run check` |
| Login, logout, sign up | `app/api/auth/login`, `signup` and `logout`, `features/auth/server/auth-repository.ts`, `features/auth/components/auth-form.tsx` | `tests/auth.spec.ts`, `tests/confirmation.spec.ts` |
| Dashboard lists the student's consultations | `app/dashboard/page.tsx`, `features/consultations/server/consultation-repository.ts` | `tests/bookings.spec.ts` (browser journey, paging) |
| Mark complete or incomplete | `PATCH /api/consultations/:id` with `completed` | browser journey, version tests |
| Booking form: first name, last name, reason, date and time | `features/consultations/components/booking-form.tsx`, `POST /api/consultations` | browser journey, limits and Unicode test, three time zone tests |
| Reschedule | `PATCH /api/consultations/:id` with `scheduled_at` | browser journey, two-tab race |
| Cancel | `DELETE /api/consultations/:id` | browser journey, version tests |
| Admin view of all consultations, and how roles are defined | `app/admin/page.tsx`, `public.admin_memberships`, RLS policy `list_consultations` | `supabase/tests/access.test.sql`, API ownership test |
| APIs preferred over Server Actions | Route Handlers only. The project contains no `"use server"` | `app/api/` |
| README: setup, justifications and assumptions, summary | `README.md` quick start, walkthrough, assumptions and code layout | local setup instructions |
| Database migrations and schema | `supabase/migrations/` | `npm run db:start`, `npm run test:upgrade` |

## Regression coverage

The cancellation regression books, cancels, waits until the original time has passed and resends the identical POST. It expects 409 and an empty list. SQL tests check trigger precedence. Type checking rejects the operator client at both repository constructors, and a config test rejects privileged and legacy keys.


The browser suite now retries a committed booking after whitespace edits and checks for a 200 replay and a single saved row. A dashboard regression ages a full page of bookings into history, checks both sort orders and paging, then reschedules a past booking back into Upcoming. Origin tests cover omitted and explicit default ports and the email-confirmation tests exercise both local hostnames.
