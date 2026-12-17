const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '') ?? ''
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''

export const env = {
  supabaseUrl: url,
  supabaseKey: key,
  portfolioUrl: (import.meta.env.VITE_PORTFOLIO_URL ?? 'https://reem-samy.com').replace(/\/$/, ''),
  configured: Boolean(url && key),
}
