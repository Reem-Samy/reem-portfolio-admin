const PATHS = {
  overview: 'M4 4h7v9H4Z M13 4h7v5h-7Z M13 11h7v9h-7Z M4 15h7v5H4Z',
  projects: 'M3 6h6l2 2.5h10V19H3Z',
  categories: 'M4 4h7v7H4Z M13 4h7v7h-7Z M4 13h7v7H4Z M16.5 13v7 M13 16.5h7',
  messages: 'M3 6h18v12H3Z M3 7l9 6.5L21 7',
  media: 'M4 5h16v14H4Z M4 16l4.500-4.500 3.500 3.500 3-3 5 5 M9 9.200a1 1 0 1 0 .1 0Z',
  cases: 'M5 3h10l4 4v14H5Z M14 3v5h5 M8.5 12h7 M8.5 16h5',
  tools: 'M14.500 4.500a4.500 4.500 0 0 0-4.200 6.200L4 17l3 3 6.300-6.300a4.500 4.500 0 0 0 6-5.500l-3 3-3-.800-.800-3Z',
  skills: 'M12 3l2.600 5.600 6 .700-4.500 4.200 1.200 6L12 16.500 6.700 19.500l1.200-6L3.400 9.300l6-.700Z',
  services: 'M12 3l9 5-9 5-9-5Z M3 12.500l9 5 9-5 M3 16.500l9 5 9-5',
  workflow: 'M4 4h6v5H4Z M14 15h6v5h-6Z M7 9v4.500h10V15',
  profile: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8 M4.500 20a7.500 6.500 0 0 1 15 0',
  certifications: 'M12 3a6 6 0 1 0 0 12a6 6 0 1 0 0-12 M8.500 13.800 7 21l5-2.500 5 2.500-1.500-7.200',
  faq: 'M4 5h16v11h-8l-5 4v-4H4Z M10 9a2 2 0 1 1 2.800 1.800c-.600.300-.800.700-.8 1.200 M12 13.600v.100',
  social: 'M17 3.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5 M7 9.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5 M17 15.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5 M9.200 10.800l5.600-3.500 M9.200 13.200l5.600 3.500',
  content: 'M4 5h16 M4 10h16 M4 15h10 M4 20h7',
  settings: 'M4 7h10 M18 7h2 M16 5a2 2 0 1 0 0 4a2 2 0 1 0 0-4 M4 17h2 M10 17h10 M8 15a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
  plus: 'M12 5v14 M5 12h14',
  search: 'M10.500 4a6.500 6.500 0 1 0 0 13a6.500 6.500 0 1 0 0-13 M15.200 15.200 20 20',
  edit: 'M4 20h4L19 9l-4-4L4 16Z M13.500 6.500l4 4',
  trash: 'M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13 M10.500 11v5 M13.500 11v5',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z M12 9.200a2.800 2.800 0 1 0 0 5.600a2.800 2.800 0 1 0 0-5.600',
  eyeOff: 'M4 4l16 16 M9.500 5.800a9 9 0 0 1 2.500-.300c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-2.600 3.400 M6.200 7.500A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 3.500-.700',
  external: 'M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6',
  upload: 'M12 16V4 M7 9l5-5 5 5 M4 15v5h16v-5',
  download: 'M12 4v12 M7 11l5 5 5-5 M4 20h16',
  close: 'M6 6l12 12 M18 6 6 18',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  collapse: 'M4 4h16v16H4Z M9.500 4v16 M16 9l-3 3 3 3',
  chevronDown: 'M6 9.500l6 6 6-6',
  chevronLeft: 'M14.500 6l-6 6 6 6',
  chevronRight: 'M9.500 6l6 6-6 6',
  up: 'M12 19V5 M6 11l6-6 6 6',
  down: 'M12 5v14 M6 13l6 6 6-6',
  grid: 'M4 4h7v7H4Z M13 4h7v7h-7Z M4 13h7v7H4Z M13 13h7v7h-7Z',
  rows: 'M4 5h16v4H4Z M4 11h16v4H4Z M4 17h16v2H4Z',
  check: 'M5 12.500l4.500 4.500L19 7',
  alert: 'M12 3.500 22 20H2Z M12 10v4.500 M12 17.200v.100',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 11v5.500 M12 7.800v.100',
  archive: 'M3 5h18v4H3Z M5 9v11h14V9 M10 13h4',
  reply: 'M10 6 4 12l6 6 M4 12h10a6 6 0 0 1 6 6v1',
  logout: 'M14 4H5v16h9 M10 12h11 M17 8l4 4-4 4',
  star: 'M12 4l2.300 5 5.500.600-4.100 3.700 1.100 5.400L12 16l-4.800 2.700 1.100-5.400L4.200 9.600 9.700 9Z',
  link: 'M9.500 14.500l5-5 M8 11l-3 3a3.500 3.500 0 0 0 5 5l3-3 M16 13l3-3a3.500 3.500 0 0 0-5-5l-3 3',
  copy: 'M8 8h12v12H8Z M16 8V4H4v12h4',
  refresh: 'M19.500 9a8 8 0 0 0-14.300-1 M4.500 4v4.500H9 M4.500 15a8 8 0 0 0 14.300 1 M19.500 20v-4.500H15',
  lock: 'M5.500 11h13v9h-13Z M8.500 11V8a3.500 3.500 0 0 1 7 0v3',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  )
}
