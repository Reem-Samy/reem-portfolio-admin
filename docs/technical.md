# Technical documentation

Related files: [ERD](erd.pdf) ([PNG](erd.png), [editable SVG](erd.svg), [Mermaid source](erd.mmd)) · [data dictionary](data-dictionary.md) · [CRUD matrix](crud-matrix.md) · [testing](testing.md) · [deployment](deployment.md)

## Architecture

```mermaid
flowchart LR
  V[Visitor] --> P[Portfolio<br/>reem-samy.com]
  A[Administrator] --> D[Admin dashboard<br/>admin.reem-samy.com]
  P -- publishable key --> S[(Supabase<br/>Postgres · Auth · Storage)]
  D -- publishable key + signed-in session --> S
```

Both sites are static React applications. Neither has a server of its own: they talk to the same Supabase project, and the database decides what each request may do. There is one database and no duplicated tables. The VR museum is a separate project and is not connected to the dashboard.

## Relationships and cardinalities

| Relationship | Cardinality | Implemented by | On delete |
|---|---|---|---|
| Auth user – administrator profile | 1 : 0..1 | `admin_profiles.id` is both PK and FK | profile removed with the user |
| Administrator – managed projects | 0..1 : N | `projects.managed_by` | set to null |
| Administrator – last updated projects | 0..1 : N | `projects.updated_by` | set to null |
| Administrator – activity | 0..1 : N | `admin_activity.admin_id` | set to null |
| Category – projects | 0..1 : N | `projects.category_id` | blocked while projects exist |
| Project – gallery images | 1 : N | `project_images.project_id` | images removed |
| Project – case study | 1 : 0..1 | unique `project_case_studies.project_id` | case study removed |
| Projects – tools | M : N | `project_tools` | links removed with the project; deleting a used tool is blocked unless unlinked |
| Skills – tools | M : N | `skill_tools` | links removed |
| Service – contact messages | 0..1 : N | `contact_messages.service_id` | set to null |
| FAQ topic – questions | 1 : N | `faqs.category_id` | questions removed |
| Profile – social links | 1 : N | `social_links.profile_id` | links removed |

`certifications`, `timeline_entries`, `process_steps` and `site_content` stand alone.

### Administrators and the projects they manage

`projects.managed_by` references the administrator responsible for a project. The `set_project_owner` trigger fills it when an administrator creates a project and records `updated_by` on every save, so the browser cannot forget it. The existing projects were assigned to the administrator account that had signed in most recently. At the time of writing one administrator manages all 15 projects and the second manages none. Project lists and the project page show the manager.

```sql
select a.full_name, count(p.id) as managed_projects
from admin_profiles a
left join projects p on p.managed_by = a.id
group by a.id, a.full_name;
```

## Dashboard architecture

| Folder | Responsibility |
|---|---|
| `src/app` | routes and navigation |
| `src/auth` | session, administrator check, route guard |
| `src/layout` | sidebar, top bar, profile menu, sign-in frame |
| `src/pages` | one file per screen, loaded on demand |
| `src/features` | project form, gallery editor, generic list with editor drawer, deletion dialog |
| `src/ui` | buttons, fields, dialogs, charts, notifications, icons |
| `src/lib` | Supabase client, data access, storage, error messages |
| `src/styles` | design tokens taken from the portfolio and component styles |

React 19, TypeScript, Vite and React Router, with `@supabase/supabase-js`. Overview figures are counted from the database; there are no visitor analytics, because the portfolio collects none.

## Authentication and authorisation

1. Sign-in uses Supabase Auth with email and password. The session is stored by the Supabase client and refreshed automatically.
2. After sign-in the dashboard reads the user’s own `admin_profiles` row. Without one, only a “Not authorised” screen is shown.
3. The route guard keeps every dashboard page behind that check.
4. Password reset sends an email link back to `/reset-password`.
5. **The database enforces access independently of the interface.** Every table has Row Level Security; write policies require `is_admin()`. The functions used for multi-table changes call `assert_admin()` and run with the caller’s rights. Storage writes to `portfolio-media` require `is_admin()` as well.

Only the publishable key is shipped to the browser. It is public by design and grants nothing that the policies do not allow.

## Supabase integration

- Reads page through results 1,000 rows at a time.
- Changes that touch several tables run inside one database function, so a failure leaves nothing half saved.
- Database error codes are translated into plain messages (duplicate value, record in use, missing permission, expired session, no connection).
- Files are uploaded to `portfolio-media/{folder}/{timestamp}-{name}` with a progress indicator. Files uploaded for a form that is not saved are removed again.

## Forms and entities

| Form | Tables |
|---|---|
| Add or edit project | `projects`, `project_tools`, `project_images` |
| Case study editor | `project_case_studies` |
| Category | `categories` |
| Tool | `tools`, `project_tools` |
| Skill | `skills`, `skill_tools` |
| Service, workflow step, certification, social link | the table of the same name |
| Profile; timeline entry | `site_profile`; `timeline_entries` |
| FAQ topic; question | `faq_categories`; `faqs` |
| Website content | `site_content` |
| Settings name | `admin_profiles` |

## Visitor messages

The portfolio’s contact form inserts one row into `contact_messages` with the name, email, project type and message. Company, phone, budget and timeline are appended to the message text. The policy only accepts `Unread` rows, and check constraints limit the lengths. A trigger links the message to a service with the same title as the project type. Visitors cannot read messages. In the dashboard, opening a message marks it read; it can be marked unread, archived, restored, deleted, or answered with an email draft. File attachments chosen on the portfolio are not uploaded; the message only notes the file name.

## Project images and tools

The cover (`thumbnail_url`) and preview (`image`) are columns of the project. The gallery is `project_images`, ordered by `sort_order`, each with its own description. Tools are chosen from the `tools` table and stored as rows in `project_tools`, so a tool is described once however many projects use it. A duplicate slug is rejected by the unique constraint and reported on the field.

Artwork that is part of the portfolio’s source code, such as designed project galleries, is listed in the Media library under “Built into website” and can be viewed there but not replaced or deleted.

## Deleting a project

The confirmation dialog states how many gallery images, tool links and case studies will go with the project. The database removes those rows by cascade; tools and categories stay. Uploaded files used by nothing else can be deleted at the same time. Files used elsewhere, and artwork built into the website, are kept. Setting a project to Draft or Archived hides it without deleting anything.

## Deleting or reassigning a category

A category with no projects is deleted directly. A category with projects cannot be deleted until another category is chosen; `delete_category` moves the projects and deletes the category in one transaction. A category can also be hidden instead.

## How changes reach the public site

The portfolio reads content when a page is loaded, so a visitor sees a saved change on their next load or reload. **What it reads depends on which portfolio version is deployed.**

| Change made in the dashboard | Current deployed code | After deploying the updated portfolio |
|---|---|---|
| Create, edit and publish projects, their images and tools | Yes | Yes |
| Draft, archive or delete a project | Yes, except the four projects also written into the code (CyberShield, Robo-Ra, Smart Watch, Low Poly Car), which reappear | Yes |
| Category name, description, creation, deletion | Yes | Yes |
| Category visibility and order | No | Yes |
| Services on the Services and Contact pages | Yes | Yes, also in the footer |
| Social links, email, phone, location, CV file | Yes | Yes |
| Résumé name, title, biography, numbers, tool names | Yes | Yes |
| About text and portrait, skills, tool descriptions and logos | No | Yes |
| Workflow, timeline, certifications, FAQ | No | Yes |
| Page headings, introductions, browser tab titles | No | Yes |
| Case study text | No | Yes |

“Current deployed code” means the version committed in the portfolio repository. The integration is implemented in the portfolio’s source but **has not been committed or deployed**.

Behaviour to know about after that deployment:

- Designed case studies and project layouts stay as they are. Only fields edited in the dashboard replace the designed text.
- Clearing a field on a project that also has built-in copy shows the built-in copy again. An emptied list, such as FAQs, shows the built-in list.
- If the database cannot be reached within a few seconds, built-in content is shown.
- Changing a project’s slug detaches the artwork built into the website for that project.
- The home page artwork wall, the About values, and the introductions on the Services hero, Contact hero and Skills pages are not editable from the dashboard.

## Data safety

The schema change only added columns, tables, functions and policies, apart from tightening the social links read policy to hide links marked invisible. Before it ran, the content tables were copied into the `backup_20261217` schema and a restore was rehearsed. That backup covers table data, not Auth accounts or stored files. The statements are in [`supabase/migrations`](../supabase/migrations).
