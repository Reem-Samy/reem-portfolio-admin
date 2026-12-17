import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const dist = resolve('dist')
const release = resolve('release')
const zip = join(release, 'reem-portfolio-admin.zip')

const stop = (message) => {
  console.error(message)
  process.exit(1)
}

if (!existsSync(join(dist, 'index.html')) || !existsSync(join(dist, '.htaccess'))) stop('dist/ is incomplete. Run the build first.')

const scripts = readdirSync(join(dist, 'assets'))
  .filter((name) => name.endsWith('.js'))
  .map((name) => readFileSync(join(dist, 'assets', name), 'utf8'))
  .join('\n')

if (!/https:\/\/[a-z0-9]+\.supabase\.co/.test(scripts)) stop('The build has no Supabase project address. Fill in .env.local and build again.')

const secretKey = /sb_secret_[A-Za-z0-9_-]{8,}/.test(scripts)
const serviceToken = [...scripts.matchAll(/eyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)].some((match) =>
  Buffer.from(match[1], 'base64url').toString().includes('"service_role"'),
)
if (secretKey || serviceToken) stop('A secret Supabase key was found in the build. Nothing was packaged.')

mkdirSync(release, { recursive: true })
rmSync(zip, { force: true })
execFileSync('zip', ['-r', '-q', '-X', zip, '.', '-x', '*.DS_Store'], { cwd: dist })
console.log(`Created ${zip} (${(statSync(zip).size / 1024 / 1024).toFixed(1)} MB)`)
