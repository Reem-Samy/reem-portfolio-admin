import { createBrowserRouter } from 'react-router'
import { Guard, PublicOnly } from '../auth/Guard'
import { Shell } from '../layout/Shell'
import { ForgotPasswordPage } from '../pages/ForgotPassword'
import { LoginPage } from '../pages/Login'
import { NotFoundPage } from '../pages/NotFound'
import { ResetPasswordPage } from '../pages/ResetPassword'
import { RouteError } from '../pages/RouteError'

export const router = createBrowserRouter([
  {
    ErrorBoundary: RouteError,
    HydrateFallback: () => null,
    children: [
      { element: <PublicOnly />, children: [{ path: 'login', Component: LoginPage }, { path: 'forgot-password', Component: ForgotPasswordPage }] },
      { path: 'reset-password', Component: ResetPasswordPage },
      {
        element: <Guard />,
        children: [
          {
            Component: Shell,
            children: [
              {
                ErrorBoundary: RouteError,
                children: [
                  { index: true, lazy: async () => ({ Component: (await import('../pages/Overview')).OverviewPage }) },
                  { path: 'projects', lazy: async () => ({ Component: (await import('../pages/Projects')).ProjectsPage }) },
                  { path: 'projects/new', lazy: async () => ({ Component: (await import('../pages/ProjectForm')).ProjectFormPage }) },
                  { path: 'projects/:id', lazy: async () => ({ Component: (await import('../pages/ProjectPreview')).ProjectPreviewPage }) },
                  { path: 'projects/:id/edit', lazy: async () => ({ Component: (await import('../pages/ProjectForm')).ProjectFormPage }) },
                  { path: 'categories', lazy: async () => ({ Component: (await import('../pages/Categories')).CategoriesPage }) },
                  { path: 'messages', lazy: async () => ({ Component: (await import('../pages/Messages')).MessagesPage }) },
                  { path: 'media', lazy: async () => ({ Component: (await import('../pages/Media')).MediaPage }) },
                  { path: 'case-studies', lazy: async () => ({ Component: (await import('../pages/CaseStudies')).CaseStudiesPage }) },
                  { path: 'case-studies/:projectId', lazy: async () => ({ Component: (await import('../pages/CaseStudyEditor')).CaseStudyEditorPage }) },
                  { path: 'tools', lazy: async () => ({ Component: (await import('../pages/Tools')).ToolsPage }) },
                  { path: 'skills', lazy: async () => ({ Component: (await import('../pages/Skills')).SkillsPage }) },
                  { path: 'services', lazy: async () => ({ Component: (await import('../pages/Services')).ServicesPage }) },
                  { path: 'workflow', lazy: async () => ({ Component: (await import('../pages/Workflow')).WorkflowPage }) },
                  { path: 'profile', lazy: async () => ({ Component: (await import('../pages/Profile')).ProfilePage }) },
                  { path: 'certifications', lazy: async () => ({ Component: (await import('../pages/Certifications')).CertificationsPage }) },
                  { path: 'faq', lazy: async () => ({ Component: (await import('../pages/Faq')).FaqPage }) },
                  { path: 'social', lazy: async () => ({ Component: (await import('../pages/Social')).SocialPage }) },
                  { path: 'content', lazy: async () => ({ Component: (await import('../pages/Content')).ContentPage }) },
                  { path: 'settings', lazy: async () => ({ Component: (await import('../pages/Settings')).SettingsPage }) },
                  { path: '*', Component: NotFoundPage },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
])
