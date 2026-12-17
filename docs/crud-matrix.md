# CRUD matrix

**C** create · **R** read · **U** update · **D** delete · **—** not allowed. The administrator column describes what the dashboard does; the visitor column describes what Row Level Security allows with the public key.

| Entity | Administrator | Visitor | Dashboard page | How it is written |
|---|---|---|---|---|
| `projects` | C R U D | R (Published only) | Projects, Project form | `save_project` function; delete by id |
| `project_images` | C R U D | R (of Published projects) | Project form, Media library | `save_project`; gallery add and remove in Media library |
| `project_tools` | C R D | R (of Published projects) | Project form, Tools | `save_project`, `set_tool_projects` |
| `project_case_studies` | C R U (deleted with its project) | R (of Published projects) | Case studies | insert or update |
| `categories` | C R U D | R | Categories | insert, update, `delete_category`, `reorder_rows` |
| `tools` | C R U D | R | Tools | insert, update, `delete_tool`, `reorder_rows` |
| `skills` | C R U D | R | Skills | `save_skill`, delete, `reorder_rows` |
| `skill_tools` | C R U D | R | Skills | `save_skill` |
| `services` | C R U D | R | Services | insert, update, delete, `reorder_rows` |
| `process_steps` | C R U D | R | Workflow | insert, update, delete, `reorder_rows` |
| `timeline_entries` | C R U D | R | Profile & About | insert, update, delete, `reorder_rows` |
| `certifications` | C R U D | R | Certifications | insert, update, delete, `reorder_rows` |
| `faq_categories` | C R U D | R | FAQ | insert, update, delete, `reorder_rows` |
| `faqs` | C R U D | R (published only) | FAQ | insert, update, delete, `reorder_rows` |
| `social_links` | C R U D | R (visible only) | Social links | insert, update, delete, `reorder_rows` |
| `site_profile` | R U | R | Profile & About | update |
| `site_content` | R U | R | Website content | update |
| `contact_messages` | R U D (status only is changed) | C | Messages | update status, delete |
| `admin_profiles` | R, U (own name) | — | Settings | update |
| `admin_activity` | R | — | Overview | written by triggers |
| Storage `portfolio-media` | C R U D | R (public file address) | Media library, upload fields | Storage API |

Row Level Security permits administrators to run all four operations on the content tables. Where the dashboard offers fewer, for example no second profile row, that is a choice in the interface.
