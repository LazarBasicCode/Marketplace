// Jalankan dari folder project: node start.mjs
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(dirname(fileURLToPath(import.meta.url)))

const fail = (msg) => { console.error(`\n[gagal] ${msg}`); process.exit(1) }
const run = (label, cmd, cwd = '.') => {
  console.log(`\n> ${label}: ${cmd}`)
  if (spawnSync(cmd, { cwd, shell: true, stdio: 'inherit' }).status !== 0) fail(label)
}

const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 20 || (major === 20 && minor < 19)) fail('Butuh Node.js 20.19 ke atas.')
for (const tool of ['php', 'composer', 'npm']) {
  if (spawnSync(`${tool} --version`, { shell: true, stdio: 'ignore' }).status !== 0) {
    fail(`"${tool}" tidak ditemukan. Install dulu dan pastikan ada di PATH.`)
  }
}

// Instalasi, dilewati kalau sudah ada
if (!existsSync('vendor/autoload.php')) run('Paket PHP', 'composer install')
if (!existsSync('node_modules/.package-lock.json')) run('Paket website', 'npm install')
if (!existsSync('wa-service/node_modules/.package-lock.json')) run('Paket sender', 'npm install', 'wa-service')

// Konfigurasi
if (!existsSync('.env')) copyFileSync('.env.example', '.env')
let env = readFileSync('.env', 'utf8')
if (!/^APP_KEY=\S+/m.test(env)) {
  run('Kunci aplikasi', 'php artisan key:generate')
  env = readFileSync('.env', 'utf8')
}
const token = env.match(/^WA_SERVICE_TOKEN=(.*)$/m)?.[1].trim().replace(/^["']|["']$/g, '') ?? ''
if (token.length < 24) {
  const line = `WA_SERVICE_TOKEN=${randomBytes(24).toString('hex')}`
  env = /^WA_SERVICE_TOKEN=.*$/m.test(env) ? env.replace(/^WA_SERVICE_TOKEN=.*$/m, line) : `${env}\n${line}\n`
  writeFileSync('.env', env)
  console.log('\n> Token sender dibuat di .env')
}
if (/^DB_CONNECTION=sqlite/m.test(env) && !/^DB_DATABASE=/m.test(env) && !existsSync('database/database.sqlite')) {
  writeFileSync('database/database.sqlite', '')
}
run('Database', 'php artisan migrate')

// Jalankan semua server
const servers = [
  ['Laravel', 'php artisan serve', '.'],
  ['Vite', 'npm run dev', '.'],
  ['Sender WA', 'npm start', 'wa-service'],
]
const win = process.platform === 'win32'
let stopping = false
const children = []
let restarts = 0
function launch([label, cmd, cwd]) {
  const child = spawn(cmd, { cwd, shell: true, stdio: 'inherit', detached: !win })
  children.push(child)
  child.on('exit', (code) => {
    if (stopping) return
    // Sender boleh crash tanpa mematikan website: nyalakan lagi (maksimal 5 kali).
    if (label === 'Sender WA' && restarts++ < 5) {
      console.error(`\n[${label}] berhenti (kode ${code}), dinyalakan lagi...`)
      children.splice(children.indexOf(child), 1)
      return setTimeout(() => !stopping && launch([label, cmd, cwd]), 3000)
    }
    console.error(`\n[${label}] berhenti (kode ${code}), semua dimatikan.`)
    stop(1)
  })
}
servers.forEach(launch)

function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const c of children) {
    try {
      if (win) spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore' })
      else process.kill(-c.pid, 'SIGTERM')
    } catch {}
  }
  process.exit(code)
}
process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())

console.log('\nWebsite: http://localhost:8000  (Ctrl+C untuk berhenti)\n')
