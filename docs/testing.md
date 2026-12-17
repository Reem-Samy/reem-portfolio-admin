# Testing

## Method

Destructive and write tests ran in the browser against a local stand-in for Supabase filled with a copy of the public data and made-up messages. No real project or message was changed by them. The database migration was tested separately against the real database.

The stand-in does not enforce Row Level Security or constraints, so those were tested in the database itself.

## Database

| Check | Result |
|---|---|
| Restore rehearsal of the backup (19 tables, row by row) | Pass, no differences |
| Migration dry run inside a rolled-back transaction, with permission tests for visitor, signed-in non-administrator and administrator | Pass |
| Live data compared with the baseline after the migration | Identical |
| Supabase advisors | Two warnings: `is_admin()` is callable by signed-in users (expected); leaked password protection is off (existed before) |

## Dashboard

| Area | Checked | Result |
|---|---|---|
| Sign-in | validation, wrong password, password visibility, return to the requested page | Pass |
| Protection | signed-out redirect, non-administrator screen, sign-out clears the session | Pass |
| Password | forgot-password request, expired link screen, setting a new password, change in Settings with weak and mismatched values | Pass |
| Projects | table and grid, create, edit, save as draft, delete with image and file clean-up | Pass |
| Categories | validation, create, delete, reassignment | Pass |
| FAQ and topics, social links, tools, skills, services, workflow, certifications, timeline | required fields, create, edit, delete; reorder on all but FAQ questions | Pass |
| Profile, website content, settings name, case study | save | Pass |
| Messages | open, unread, archive, filters, delete with confirmation | Pass |
| Media | upload, replace, delete, usage labels | Pass |
| Database unreachable | 15 screens show an error with a retry button | Pass |
| Mobile 375 px | no horizontal overflow on 21 routes | Pass |
| Lint, type check, production build | `npm run check` | Pass |

## Portfolio integration

| Check | Result |
|---|---|
| Lint, type check | Pass |
| 16 pages compared between the committed and updated code on real data | Same text and image counts, except the differences listed below |
| Edited case study fields appear; a study is generated for a project without a designed one | Pass |
| Database unreachable | Built-in content is shown |
| Mobile 375 px on Services and footer | No overflow |

Visible differences, all coming from the database: footer service names, punctuation in the About text, order of one question on the Contact page, and the order of two tools on the Skills page.

## Not yet verified

- Creating, editing and deleting records through the dashboard against the real database with a signed-in administrator.
- Delivery of the password reset email.
- The dashboard on the Hostinger subdomain.
