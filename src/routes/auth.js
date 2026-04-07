import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { query } from '../config/database.js'
import dotenv from 'dotenv'
dotenv.config()

const router = Router()

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password, workspaceName } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Preencha todos os campos obrigatórios' })
  }

  try {
    // Verifica se email já existe
    const exists = await query('SELECT id FROM users WHERE email = $1', [email])
    if (exists.rows.length > 0) {
      return res.status(400).json({ error: 'Email já cadastrado' })
    }

    // Cria workspace
    const wsResult = await query(
      'INSERT INTO workspaces (name) VALUES ($1) RETURNING *',
      [workspaceName || `Workspace de ${name}`]
    )
    const workspace = wsResult.rows[0]

    // Hash da senha
    const passwordHash = await bcrypt.hash(password, 10)

    // Cria usuário
    const userResult = await query(
      'INSERT INTO users (workspace_id, name, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, name, email, workspace_id',
      [workspace.id, name, email, passwordHash]
    )
    const user = userResult.rows[0]

    // Gera token JWT
    const token = jwt.sign(
      { userId: user.id, workspaceId: workspace.id, email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    res.status(201).json({ token, user: { id: user.id, name, email }, workspace })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao criar conta' })
  }
})

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ error: 'Email e senha obrigatórios' })
  }

  try {
    const result = await query(
      'SELECT u.*, w.name as workspace_name, w.plan FROM users u JOIN workspaces w ON u.workspace_id = w.id WHERE u.email = $1',
      [email]
    )

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Email ou senha incorretos' })
    }

    const user = result.rows[0]
    const validPassword = await bcrypt.compare(password, user.password_hash)

    if (!validPassword) {
      return res.status(401).json({ error: 'Email ou senha incorretos' })
    }

    const token = jwt.sign(
      { userId: user.id, workspaceId: user.workspace_id, email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
      workspace: { id: user.workspace_id, name: user.workspace_name, plan: user.plan }
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao fazer login' })
  }
})

// GET /api/auth/me
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization
  if (!authHeader) return res.status(401).json({ error: 'Não autenticado' })

  try {
    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    const result = await query(
      'SELECT u.id, u.name, u.email, u.workspace_id, w.name as workspace_name, w.plan FROM users u JOIN workspaces w ON u.workspace_id = w.id WHERE u.id = $1',
      [decoded.userId]
    )

    if (result.rows.length === 0) return res.status(404).json({ error: 'Usuário não encontrado' })

    res.json(result.rows[0])
  } catch {
    res.status(401).json({ error: 'Token inválido' })
  }
})

export default router
