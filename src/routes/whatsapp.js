import { Router } from 'express'
import { createSession, getQR, getStatus, sendTextMessage, disconnectSession } from '../services/whatsapp.js'

const router = Router()

router.get('/status', (req, res) => {
  res.json({ status: getStatus(req.user.workspaceId) })
})

router.get('/qr', (req, res) => {
  const qr = getQR(req.user.workspaceId)
  res.json({ qr, status: getStatus(req.user.workspaceId) })
})

router.post('/connect', async (req, res) => {
  try {
    await createSession(req.user.workspaceId, () => {}, () => {}, () => {})
    res.json({ message: 'Sessão iniciada. Busque o QR em /qr' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/disconnect', (req, res) => {
  disconnectSession(req.user.workspaceId)
  res.json({ message: 'Desconectado com sucesso' })
})

router.post('/send', async (req, res) => {
  const { phone, message } = req.body
  if (!phone || !message) return res.status(400).json({ error: 'phone e message são obrigatórios' })
  try {
    await sendTextMessage(req.user.workspaceId, phone, message)
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
