import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys'
import { Boom } from '@hapi/boom'
import qrcode from 'qrcode'
import pino from 'pino'
import path from 'path'
import fs from 'fs'
import { query } from '../config/database.js'

const logger = pino({ level: 'silent' })
const sessions = {}
const qrCodes = {}
const connectionStatus = {}

function getSessionPath(workspaceId) {
  const dir = path.resolve(`./sessions/${workspaceId}`)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

export async function createSession(workspaceId, onQR, onConnected, onDisconnected) {
  const sessionPath = getSessionPath(workspaceId)
  const { state, saveCreds } = await useMultiFileAuthState(sessionPath)
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version, logger, auth: state,
    printQRInTerminal: false,
    browser: ['Zap Infinite', 'Chrome', '1.0.0'],
  })

  sessions[workspaceId] = sock
  connectionStatus[workspaceId] = 'connecting'

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      const qrBase64 = await qrcode.toDataURL(qr)
      qrCodes[workspaceId] = qrBase64
      connectionStatus[workspaceId] = 'waiting_qr'
      if (onQR) onQR(qrBase64)
    }

    if (connection === 'open') {
      connectionStatus[workspaceId] = 'connected'
      qrCodes[workspaceId] = null
      const phone = sock.user?.id?.split(':')[0] || 'desconhecido'

      // Salva no banco
      await query(
        `INSERT INTO whatsapp_sessions (workspace_id, phone, status, connected_at)
         VALUES ($1, $2, 'connected', NOW())
         ON CONFLICT (workspace_id) DO UPDATE SET phone = $2, status = 'connected', connected_at = NOW()`,
        [workspaceId, phone]
      ).catch(() => {})

      if (onConnected) onConnected(phone)
    }

    if (connection === 'close') {
      const reason = new Boom(lastDisconnect?.error)?.output?.statusCode
      connectionStatus[workspaceId] = 'disconnected'

      await query(
        `UPDATE whatsapp_sessions SET status = 'disconnected' WHERE workspace_id = $1`,
        [workspaceId]
      ).catch(() => {})

      if (reason === DisconnectReason.loggedOut) {
        fs.rmSync(getSessionPath(workspaceId), { recursive: true, force: true })
        delete sessions[workspaceId]
        if (onDisconnected) onDisconnected('loggedOut')
      } else {
        setTimeout(() => createSession(workspaceId, onQR, onConnected, onDisconnected), 5000)
      }
    }
  })

  return sock
}

export const getQR = (workspaceId) => qrCodes[workspaceId] || null
export const getStatus = (workspaceId) => connectionStatus[workspaceId] || 'disconnected'
export const getSession = (workspaceId) => sessions[workspaceId] || null

export async function sendTextMessage(workspaceId, phone, message) {
  const sock = sessions[workspaceId]
  if (!sock) throw new Error('Número não conectado. Conecte via QR Code primeiro.')

  const cleaned = phone.replace(/\D/g, '')
  const jid = `${cleaned}@s.whatsapp.net`
  await sock.sendMessage(jid, { text: message })
  return true
}

export function disconnectSession(workspaceId) {
  const sock = sessions[workspaceId]
  if (sock) {
    sock.logout()
    delete sessions[workspaceId]
    delete qrCodes[workspaceId]
    connectionStatus[workspaceId] = 'disconnected'
  }
}
