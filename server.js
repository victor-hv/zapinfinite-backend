import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { query } from './src/config/database.js'

import authRoutes from './src/routes/auth.js'
import whatsappRoutes from './src/routes/whatsapp.js'
import campaignRoutes from './src/routes/campaigns.js'
import contactRoutes from './src/routes/contacts.js'
import { authMiddleware } from './src/middlewares/auth.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
}))
app.use(express.json({ limit: '10mb' }))

// Rotas públicas
app.use('/api/auth', authRoutes)

// Rotas protegidas
app.use('/api/whatsapp', authMiddleware, whatsappRoutes)
app.use('/api/campaigns', authMiddleware, campaignRoutes)
app.use('/api/contacts', authMiddleware, contactRoutes)

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: '2.0.0', timestamp: new Date().toISOString() })
})

// 404
app.use((req, res) => res.status(404).json({ error: 'Rota não encontrada' }))

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ error: 'Erro interno no servidor' })
})

// Inicia servidor
app.listen(PORT, async () => {
  console.log(`\n🚀 Zap Infinite backend rodando na porta ${PORT}`)
  console.log(`   Health: http://localhost:${PORT}/health\n`)

  // Testa conexão com banco
  try {
    await query('SELECT NOW()')
    console.log('✅ Banco de dados conectado com sucesso!\n')
  } catch (err) {
    console.error('❌ Erro ao conectar no banco:', err.message)
    console.error('   Verifique a variável DATABASE_URL no .env\n')
  }
})
