import { list } from './api'
import type { AdminProfile, Category, Project, ProjectImage, ProjectTool, Tool } from './types'

export async function fetchCatalog() {
  const [projects, categories, tools, projectTools, images, admins] = await Promise.all([
    list<Project>('projects', ['sort_order', 'id']),
    list<Category>('categories', ['sort_order', 'category_id']),
    list<Tool>('tools', ['sort_order', 'tool_id']),
    list<ProjectTool>('project_tools', ['project_id', 'tool_id']),
    list<ProjectImage>('project_images', ['sort_order', 'image_id']),
    list<AdminProfile>('admin_profiles', ['created_at']),
  ])
  return { projects, categories, tools, projectTools, images, admins }
}

export type Catalog = Awaited<ReturnType<typeof fetchCatalog>>
