// Service sender WhatsApp. Hanya dipanggil oleh Laravel (127.0.0.1 + token).
import http from 'node:http'
import { rm } from 'node:fs/promises'
import { timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode'
import pino from 'pino'
import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestWaWebVersion,
  prepareWAMessageMedia, generateWAMessageFromContent } from '@rexxhayanasi/elaina-baileys'

const TOKEN = process.env.WA_SERVICE_TOKEN || ''
if (TOKEN.length < 24) throw new Error('WA_SERVICE_TOKEN di .env minimal 24 karakter')

const SESSION = fileURLToPath(new URL('./session/', import.meta.url))
let sock, qr = null, status = 'connecting', number = null

const LARAVEL = process.env.WA_LARAVEL_URL || 'http://127.0.0.1:8000'
const startedAt = Date.now()
const stats = { masuk: 0, keluar: 0, gagal: 0 }
const logs = [] // hanya di memori, nomor disamarkan
const lastReply = new Map()

const log = (text) => {
  logs.unshift({ at: Date.now(), text })
  logs.length = Math.min(logs.length, 20)
}
const mask = (n) => `${n.slice(0, 5)}***${n.slice(-3)}`
const uptime = () => {
  const m = Math.floor((Date.now() - startedAt) / 60000)
  return m < 60 ? `${m} menit` : `${Math.floor(m / 60)} jam ${m % 60} menit`
}

// Pakai node:http, bukan fetch: fetch (undici) bisa crash saat php artisan serve menutup koneksi.
function laravel(body) {
  const data = JSON.stringify(body)
  return new Promise((resolve, reject) => {
    const req = http.request(new URL('/wa/inbound', LARAVEL), {
      method: 'POST',
      agent: false,
      timeout: 15000,
      headers: {
        'content-type': 'application/json', 'content-length': Buffer.byteLength(data),
        accept: 'application/json', 'x-token': TOKEN,
      },
    }, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('error', reject)
      res.on('end', () => {
        if (res.statusCode !== 200) return reject(new Error(`Laravel ${res.statusCode}`))
        try { resolve(JSON.parse(Buffer.concat(chunks).toString())) } catch (e) { reject(e) }
      })
    })
    req.on('timeout', () => req.destroy(new Error('Laravel tidak menjawab')))
    req.on('error', reject)
    req.end(data)
  })
}

// Teks dari chat biasa maupun dari tombol/daftar yang dipilih.
function textOf(msg) {
  const m = msg.message?.ephemeralMessage?.message ?? msg.message
  const params = m?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
  if (params) {
    try { return String(JSON.parse(params).id || '') } catch { return '' }
  }
  return (m?.conversation || m?.extendedTextMessage?.text || '').trim()
}

// Susunan pesan sama seperti menu di bot: gambar header, footer, tombol daftar, saluran.
async function sendRich(jid, quoted, reply, body) {
  const media = reply.image
    ? await prepareWAMessageMedia({ image: Buffer.from(reply.image, 'base64') }, { upload: sock.waUploadToServer })
    : null
  const sections = reply.sections // dibuat otomatis dari plugin di app/Bot/plugins
  const buttons = [
    { name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'Menu', sections, icon: 'DEFAULT' }) },
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Menu utama', id: '.menu' }) },
  ]
  if (reply.url) {
    buttons.push({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: 'Buka website', url: reply.url, merchant_url: reply.url }) })
  }
  if (reply.beli) {
    buttons.unshift({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: 'Chat admin untuk beli', url: reply.beli, merchant_url: reply.beli }) })
  }
  const channel = process.env.WA_CHANNEL_JID
  const msg = generateWAMessageFromContent(jid, {
    interactiveMessage: {
      header: { hasMediaAttachment: !!media, ...(media && { imageMessage: media.imageMessage }) },
      body: { text: body },
      footer: { text: reply.footer || reply.name },
      nativeFlowMessage: {
        buttons,
        messageParamsJson: JSON.stringify({
          limited_time_offer: { text: reply.name, url: reply.url, copy_code: reply.name },
        }),
      },
      contextInfo: {
        forwardingScore: 1,
        isForwarded: true,
        ...(channel && { forwardedNewsletterMessageInfo: {
          newsletterJid: channel, newsletterName: process.env.WA_CHANNEL_NAME || reply.name, serverMessageId: 127,
        } }),
      },
    },
  }, { quoted, userJid: sock.user.id })
  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id })
}

// Nomor asli pengirim. LID tidak pernah dipaksa jadi nomor HP.
async function phoneOf(jid, alt) {
  let pn = [alt, jid].find((j) => j?.endsWith('@s.whatsapp.net'))
  if (!pn && jid?.endsWith('@lid')) pn = await sock.signalRepository?.lidMapping?.getPNForLID(jid)
  return pn ? pn.split(/[:@]/)[0] : null
}

async function onMessage(msg) {
  const jid = msg.key.remoteJid
  // Hanya chat pribadi; grup, status, dan channel diabaikan.
  if (msg.key.fromMe || !/@(s\.whatsapp\.net|lid)$/.test(jid || '')) return
  const text = textOf(msg)
  if (!text.startsWith('.') || Date.now() - (lastReply.get(jid) || 0) < 1500) return
  lastReply.set(jid, Date.now())

  const t0 = Date.now()
  const from = await phoneOf(jid, msg.key.remoteJidAlt)
  if (!from) return log('Perintah diabaikan: nomor pengirim tidak diketahui')
  const reply = await laravel({ number: from, text })
  if (!reply.text) return

  stats.masuk++
  await sock.readMessages([msg.key])
  await sock.sendPresenceUpdate('composing', jid)
  await new Promise((ok) => setTimeout(ok, 800))
  const jam = new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })
  const caption = `──── 「 ${reply.name} 」 ────\n⏱ ${uptime()} · ${jam} WIB · ⌁ ${Date.now() - t0}ms\n\n${reply.text}`
  try {
    await sendRich(jid, msg, reply, caption)
  } catch (e) {
    log(`Tombol gagal, dikirim polos: ${e.message}`)
    const full = reply.footer ? `${caption}\n\n_${reply.footer}_` : caption
    await sock.sendMessage(jid, reply.image ? { image: Buffer.from(reply.image, 'base64'), caption: full } : { text: full }, { quoted: msg })
  }
  stats.keluar++
  log(`${text.split(/\s/)[0]} dari ${mask(from)}`)
}

async function onCall(call) {
  if (call.status !== 'offer') return
  const r = await laravel({ type: 'call' })
  if (!r.reject) return
  await sock.rejectCall(call.id, call.from)
  await sock.sendMessage(call.from, { text: r.text })
  log('Telepon ditolak')
}

const fail = (e) => { stats.gagal++; log(`Gagal: ${e.message}`); console.error(e.message) }

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION)
  // Versi WA Web terbaru; kalau gagal diambil, pakai bawaan library.
  const latest = await fetchLatestWaWebVersion().catch(() => null)
  const version = latest?.isLatest ? latest.version : undefined
  console.log('Menyambung ke WhatsApp, versi:', version?.join('.') ?? 'bawaan')
  sock = makeWASocket({ auth: state, logger: pino({ level: 'warn' }), ...(version && { version }) })
  sock.ev.on('creds.update', saveCreds)
  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return
    for (const msg of messages) onMessage(msg).catch(fail)
  })
  sock.ev.on('call', (calls) => {
    for (const call of calls) onCall(call).catch(fail)
  })
  sock.ev.on('connection.update', async (u) => {
    if (u.qr) { qr = await QRCode.toDataURL(u.qr); status = 'waiting' }
    if (u.connection === 'open') {
      qr = null; status = 'open'
      number = sock.user?.id?.split(/[:@]/)[0] ?? null
    }
    if (u.connection === 'close') {
      qr = null; number = null; status = 'connecting'
      const err = u.lastDisconnect?.error
      console.log('Koneksi tertutup:', err?.output?.statusCode ?? '-', err?.message ?? '', err?.data ?? '')
      if (u.lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut) {
        await rm(SESSION, { recursive: true, force: true })
      }
      setTimeout(() => start().catch(console.error), 3000)
    }
  })
}

const authorized = (req) => {
  const a = Buffer.from(String(req.headers['x-token'] || ''))
  const b = Buffer.from(TOKEN)
  return a.length === b.length && timingSafeEqual(a, b)
}

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const c of req) {
    size += c.length
    if (size > 16 * 1024 * 1024) throw new Error('payload terlalu besar')
    chunks.push(c)
  }
  return JSON.parse(Buffer.concat(chunks).toString() || '{}')
}

async function send({ number: to, text, image, audio, audioMime }) {
  const digits = String(to || '').replace(/\D/g, '')
  if (digits.length < 8 || !text) throw new Error('nomor atau teks kosong')
  const [found] = await sock.onWhatsApp(digits)
  if (!found?.exists) throw new Error('nomor tidak terdaftar di WhatsApp')
  if (image) await sock.sendMessage(found.jid, { image: Buffer.from(image, 'base64'), caption: text })
  else await sock.sendMessage(found.jid, { text })
  if (audio) {
    await sock.sendMessage(found.jid, { audio: Buffer.from(audio, 'base64'), mimetype: audioMime || 'audio/mpeg' })
  }
}

http.createServer(async (req, res) => {
  const reply = (code, data) => {
    res.writeHead(code, { 'content-type': 'application/json' })
    res.end(JSON.stringify(data))
  }
  if (!authorized(req)) return reply(401, { error: 'token salah' })
  try {
    if (req.method === 'GET' && req.url === '/status') return reply(200, { status, qr, number, uptime: uptime(), stats, logs })
    if (req.method !== 'POST') return reply(404, {})
    const body = await readJson(req)
    if (req.url === '/pair') {
      if (status !== 'waiting') return reply(409, { error: 'belum siap atau sudah tertaut' })
      return reply(200, { code: await sock.requestPairingCode(String(body.number).replace(/\D/g, '')) })
    }
    if (req.url === '/logout') {
      if (status !== 'open') return reply(409, { error: 'belum tertaut' })
      await sock.logout()
      return reply(200, {})
    }
    if (req.url === '/send') {
      if (status !== 'open') return reply(409, { error: 'sender belum tertaut' })
      try { await send(body) } catch (e) { fail(e); throw e }
      stats.keluar++
      log(`Notifikasi ke ${mask(String(body.number))}`)
      return reply(200, {})
    }
    reply(404, {})
  } catch (e) {
    console.error(e.message)
    reply(500, { error: e.message })
  }
}).listen(Number(process.env.WA_SERVICE_PORT) || 3001, '127.0.0.1')

start().catch(console.error)
