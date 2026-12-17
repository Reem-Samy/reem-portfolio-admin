# Data dictionary

Database: the portfolio’s existing Supabase project (PostgreSQL 17), schema `public`. Every table has Row Level Security enabled.

Key: **PK** primary key, **FK** foreign key, **UQ** unique. “Required” means the column is `NOT NULL`.

## Tables

| Table | Purpose |
|---|---|
| [`admin_profiles`](#admin_profiles) | Administrators of the portfolio. One row per Supabase Auth user who may use the dashboard. |
| [`admin_activity`](#admin_activity) | Audit trail of what administrators created, updated or deleted. Written only by database triggers. |
| [`categories`](#categories) | Project categories shown on the portfolio. |
| [`projects`](#projects) | Portfolio projects, their publishing state and the administrator who manages them. |
| [`project_images`](#project_images) | Gallery images of a project, in display order. |
| [`project_case_studies`](#project_case_studies) | Case study text of a project. At most one per project. |
| [`project_tools`](#project_tools) | Junction table between projects and tools. |
| [`tools`](#tools) | Design and development tools. |
| [`skill_tools`](#skill_tools) | Junction table between skills and tools. |
| [`skills`](#skills) | Core and soft skills shown on the About and Skills & Tools pages. |
| [`services`](#services) | Services offered. |
| [`contact_messages`](#contact_messages) | Messages sent by visitors through the contact form. |
| [`faq_categories`](#faq_categories) | Topics that group frequently asked questions. |
| [`faqs`](#faqs) | Frequently asked questions. |
| [`site_profile`](#site_profile) | The owner profile: name, biography, contact details, portrait and CV. |
| [`social_links`](#social_links) | Social media links of the profile. |
| [`site_content`](#site_content) | Editable headings, introductions and browser tab titles, addressed by page and section. |
| [`certifications`](#certifications) | Certificates shown on the resume. |
| [`timeline_entries`](#timeline_entries) | Education, experience and milestones for the About journey and the resume. |
| [`process_steps`](#process_steps) | Workflow steps. |

## admin_profiles

Administrators of the portfolio. One row per Supabase Auth user who may use the dashboard.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | uuid | PK; FK → `auth.users.id`, on delete CASCADE | Yes |  |  |
| `full_name` | varchar(150) |  | Yes |  |  |
| `role` | varchar(20) |  | Yes | `'admin'` | check (((role) = 'admin')) |
| `created_at` | timestamptz |  | Yes | `now()` |  |

## admin_activity

Audit trail of what administrators created, updated or deleted. Written only by database triggers.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `admin_id` | uuid | FK → `admin_profiles.id`, on delete SET NULL | No |  |  |
| `action` | text |  | Yes |  | one of 'created', 'updated', 'deleted' |
| `entity` | text |  | Yes |  |  |
| `entity_id` | text |  | No |  |  |
| `label` | text |  | No |  |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |

## categories

Project categories shown on the portfolio.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `category_id` | bigint | PK | Yes | identity |  |
| `name` | varchar(100) | UQ | Yes |  |  |
| `slug` | varchar(120) | UQ | Yes |  |  |
| `description` | text |  | No |  |  |
| `image_url` | text |  | No |  |  |
| `icon_code` | varchar(30) |  | No |  |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `is_visible` | boolean |  | Yes | `true` | Hidden categories are not listed on the portfolio |
| `sort_order` | integer |  | Yes | `0` |  |

## projects

Portfolio projects, their publishing state and the administrator who manages them.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `title` | text |  | Yes |  |  |
| `image` | text |  | No |  | Preview image address |
| `category_id` | bigint | FK → `categories.category_id`, on delete RESTRICT | No |  |  |
| `slug` | text | UQ | Yes |  | Public address /projects/{slug}; check ((slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')) |
| `short_description` | text |  | No |  |  |
| `description` | text |  | No |  |  |
| `project_type` | text |  | No |  |  |
| `objectives` | text |  | No |  |  |
| `target_audience` | text |  | No |  |  |
| `project_role` | text |  | No |  |  |
| `contributions` | text |  | No |  |  |
| `outcomes` | text |  | No |  |  |
| `deliverables` | text |  | No |  |  |
| `project_date` | date |  | No |  |  |
| `duration` | text |  | No |  |  |
| `thumbnail_url` | text |  | No |  | Cover image address |
| `live_url` | text |  | No |  |  |
| `behance_url` | text |  | No |  |  |
| `github_url` | text |  | No |  |  |
| `status` | text |  | Yes | `'Draft'` | Only Published projects are visible to visitors; one of 'Draft', 'Published', 'Archived' |
| `is_featured` | boolean |  | Yes | `false` | Shown in featured areas when Published |
| `updated_at` | timestamptz |  | Yes | `now()` |  |
| `sort_order` | integer |  | Yes | `0` | check ((sort_order >= 0)) |
| `managed_by` | uuid | FK → `admin_profiles.id`, on delete SET NULL | No |  | Administrator responsible for the project; set on insert by trigger |
| `updated_by` | uuid | FK → `admin_profiles.id`, on delete SET NULL | No |  | Last administrator who saved it; set by trigger |

## project_images

Gallery images of a project, in display order.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `image_id` | bigint | PK | Yes | identity |  |
| `project_id` | bigint | FK → `projects.id`, on delete CASCADE | Yes |  |  |
| `image_url` | text |  | Yes |  |  |
| `alt_text` | varchar(255) |  | No |  |  |
| `sort_order` | integer |  | Yes | `0` | check ((sort_order >= 0)) |
| `created_at` | timestamptz |  | Yes | `now()` |  |

## project_case_studies

Case study text of a project. At most one per project.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `project_id` | bigint | FK → `projects.id`, on delete CASCADE; UQ | Yes |  |  |
| `problem` | text |  | No |  |  |
| `research` | text |  | No |  |  |
| `goals` | text |  | No |  |  |
| `personas` | jsonb |  | No |  |  |
| `user_flow` | text |  | No |  |  |
| `wireframes` | text |  | No |  |  |
| `visual_identity` | text |  | No |  |  |
| `final_design` | text |  | No |  |  |
| `learnings` | text |  | No |  |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `updated_at` | timestamptz |  | Yes | `now()` |  |
| `edited_fields` | text[] |  | Yes | `'{}'` | Fields changed after creation; only these override the designed case study |

## project_tools

Junction table between projects and tools.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `project_id` | bigint | PK; FK → `projects.id`, on delete CASCADE | Yes |  |  |
| `tool_id` | bigint | PK; FK → `tools.tool_id`, on delete RESTRICT | Yes |  |  |

## tools

Design and development tools.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `tool_id` | bigint | PK | Yes | identity |  |
| `name` | varchar(100) | UQ | Yes |  |  |
| `tool_type` | varchar(50) |  | Yes |  |  |
| `icon_code` | varchar(30) |  | No |  |  |
| `icon_url` | text |  | No |  |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `sort_order` | integer |  | Yes | `0` |  |
| `description` | text |  | No |  |  |

## skill_tools

Junction table between skills and tools.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `skill_id` | bigint | PK; FK → `skills.id`, on delete CASCADE | Yes |  |  |
| `tool_id` | bigint | PK; FK → `tools.tool_id`, on delete CASCADE | Yes |  |  |
| `is_primary` | boolean |  | Yes | `true` | Primary or supporting tool of the skill |

## skills

Core and soft skills shown on the About and Skills & Tools pages.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `name` | varchar(100) | UQ | Yes |  |  |
| `description` | text |  | No |  |  |
| `proficiency` | integer |  | No |  | check (((proficiency >= 0) AND (proficiency <= 100))) |
| `icon_url` | text |  | No |  |  |
| `sort_order` | integer |  | Yes | `0` |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `section` | text |  | Yes | `'core'` | one of 'core', 'soft' |
| `page_title` | text |  | No |  |  |
| `summary` | text |  | No |  |  |
| `art_key` | text |  | No |  |  |
| `page_items` | jsonb |  | No |  |  |
| `show_on_about` | boolean |  | Yes | `true` |  |
| `show_on_page` | boolean |  | Yes | `false` |  |
| `page_order` | integer |  | Yes | `0` |  |

## services

Services offered.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `title` | varchar(150) |  | Yes |  |  |
| `description` | text |  | No |  |  |
| `icon_url` | text |  | No |  |  |
| `deliverables` | jsonb |  | No |  |  |
| `sort_order` | integer |  | Yes | `0` |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `updated_at` | timestamptz |  | Yes | `now()` |  |

## contact_messages

Messages sent by visitors through the contact form.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `message_id` | bigint | PK | Yes | identity |  |
| `sender_name` | varchar(100) |  | Yes |  | check (((char_length(btrim((sender_name))) >= 1) AND (char_length(btrim((sender_name))) <= 100))) |
| `sender_email` | varchar(255) |  | Yes |  | check (((char_length((sender_email)) <= 255) AND (POSITION(('@') IN (sender_email)) > 1))) |
| `project_type` | varchar(100) |  | Yes |  |  |
| `message` | text |  | Yes |  | check (((char_length(btrim(message)) >= 1) AND (char_length(btrim(message)) <= 10000))) |
| `status` | varchar(20) |  | Yes | `'Unread'` | one of 'Unread', 'Read', 'Archived' |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `service_id` | bigint | FK → `services.id`, on delete SET NULL | No |  | Set by trigger when project_type matches a service title |

## faq_categories

Topics that group frequently asked questions.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `slug` | varchar(60) | UQ | Yes |  |  |
| `title` | varchar(120) |  | Yes |  |  |
| `icon` | text |  | No |  |  |
| `sort_order` | integer |  | Yes | `0` | check ((sort_order >= 0)) |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `updated_at` | timestamptz |  | Yes | `now()` |  |

## faqs

Frequently asked questions.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `category_id` | bigint | FK → `faq_categories.id`, on delete CASCADE | Yes |  | unique together (category_id, question) |
| `question` | text |  | Yes |  | unique together (category_id, question); check ((char_length(btrim(question)) > 0)) |
| `answer` | text |  | Yes |  | check ((char_length(btrim(answer)) > 0)) |
| `sort_order` | integer |  | Yes | `0` | check ((sort_order >= 0)) |
| `is_published` | boolean |  | Yes | `true` |  |
| `show_on_contact` | boolean |  | Yes | `false` | Also listed on the Contact page |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `updated_at` | timestamptz |  | Yes | `now()` |  |

## site_profile

The owner profile: name, biography, contact details, portrait and CV.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `full_name` | varchar(150) |  | Yes |  |  |
| `professional_title` | varchar(200) |  | No |  |  |
| `short_bio` | text |  | No |  |  |
| `bio` | text |  | No |  |  |
| `profile_image_url` | text |  | No |  |  |
| `logo_url` | text |  | No |  |  |
| `cv_url` | text |  | No |  |  |
| `email` | varchar(255) |  | No |  |  |
| `phone` | varchar(30) |  | No |  |  |
| `location` | varchar(150) |  | No |  |  |
| `years_experience` | integer |  | No |  |  |
| `projects_completed` | integer |  | No |  |  |
| `happy_clients` | integer |  | No |  |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `updated_at` | timestamptz |  | Yes | `now()` |  |

## social_links

Social media links of the profile.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `profile_id` | bigint | FK → `site_profile.id`, on delete CASCADE | Yes |  | unique together (profile_id, platform) |
| `platform` | varchar(50) |  | Yes |  | unique together (profile_id, platform) |
| `url` | text |  | Yes |  |  |
| `icon_code` | varchar(50) |  | No |  |  |
| `sort_order` | integer |  | Yes | `0` |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `is_visible` | boolean |  | Yes | `true` | Hidden links are not readable by visitors |

## site_content

Editable headings, introductions and browser tab titles, addressed by page and section.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `page_key` | varchar(100) |  | Yes |  | unique together (page_key, section_key) |
| `section_key` | varchar(100) |  | Yes |  | unique together (page_key, section_key) |
| `title` | text |  | No |  |  |
| `body` | text |  | No |  |  |
| `media_url` | text |  | No |  |  |
| `sort_order` | integer |  | Yes | `0` |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `updated_at` | timestamptz |  | Yes | `now()` |  |

## certifications

Certificates shown on the resume.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `title` | varchar(200) |  | Yes |  |  |
| `issuer` | varchar(150) |  | Yes |  |  |
| `description` | text |  | No |  |  |
| `issue_date` | date |  | No |  |  |
| `certificate_url` | text |  | No |  |  |
| `image_url` | text |  | No |  |  |
| `sort_order` | integer |  | Yes | `0` |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `logo_key` | text |  | No |  |  |

## timeline_entries

Education, experience and milestones for the About journey and the resume.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `entry_type` | varchar(30) |  | Yes |  | one of 'Education', 'Experience', 'Milestone' |
| `title` | varchar(200) |  | Yes |  |  |
| `organization` | varchar(150) |  | No |  |  |
| `description` | text |  | No |  |  |
| `start_date` | date |  | No |  |  |
| `end_date` | date |  | No |  | check (((end_date IS NULL) OR (start_date IS NULL) OR (end_date >= start_date))) |
| `is_current` | boolean |  | Yes | `false` |  |
| `icon_url` | text |  | No |  |  |
| `sort_order` | integer |  | Yes | `0` |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `show_on_about` | boolean |  | Yes | `true` |  |
| `show_on_resume` | boolean |  | Yes | `false` |  |
| `period_label` | text |  | No |  |  |
| `marker` | text |  | No |  |  |
| `resume_title` | text |  | No |  |  |
| `resume_organization` | text |  | No |  |  |
| `resume_period_label` | text |  | No |  |  |

## process_steps

Workflow steps.

| Column | Type | Key | Required | Default | Constraints and notes |
|---|---|---|---|---|---|
| `id` | bigint | PK | Yes | identity |  |
| `title` | varchar(150) |  | Yes |  |  |
| `description` | text |  | No |  |  |
| `step_number` | integer | UQ | Yes |  | check ((step_number > 0)) |
| `icon_url` | text |  | No |  |  |
| `image_url` | text |  | No |  |  |
| `created_at` | timestamptz |  | Yes | `now()` |  |
| `section` | text |  | Yes | `'overview'` | services = the workflow on the Services page; one of 'overview', 'services' |
| `tags` | jsonb |  | Yes | `'[]'` |  |
| `icon_path` | text |  | No |  |  |

## Database functions

| Function | Used for |
|---|---|
| `is_admin()` | True when the signed-in user has an `admin_profiles` row. Every administrator policy uses it. |
| `assert_admin()` | Stops the functions below for anyone who is not an administrator. |
| `save_project(...)` | Saves a project with its tools and gallery in one transaction. |
| `delete_category(id, reassign_to)` | Refuses to delete a category with projects unless they are moved first. |
| `delete_tool(id, unlink)` | Deletes a tool, optionally removing its project links. |
| `set_tool_projects(tool_id, project_ids)` | Replaces the projects that use a tool. |
| `save_skill(...)` | Saves a skill with its primary and supporting tools. |
| `reorder_rows(table, ids)` | Stores a new display order. |

## Triggers

| Trigger function | Tables | Effect |
|---|---|---|
| `set_project_owner` | `projects` | Sets `managed_by` on insert and `updated_by` on every save. |
| `set_updated_at` | tables with `updated_at` | Refreshes `updated_at`. |
| `log_admin_activity` | content tables | Records administrator changes in `admin_activity`. |
| `track_case_study_edits` | `project_case_studies` | Records which case study fields were edited. |
| `link_contact_message_service` | `contact_messages` | Links a new message to the matching service. |

## Storage

Bucket `portfolio-media` (public read). Uploading, listing, replacing and deleting require an administrator. The bucket itself has no size or type limit; the dashboard limits uploads to 25 MB and to images, MP4/WebM video, PDF and GLB files.
