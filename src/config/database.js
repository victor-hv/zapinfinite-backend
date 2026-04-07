import pkg from 'pg'
import dotenv from 'dotenv'
dotenv.config()

const { Pool } = pkg

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
})

pool.on('connect', () => {
  console.log('✅ Banco de dados conectado!')
})

pool.on('error', (err) => {
  console.error('❌ Erro no banco de dados:', err.message)
})

export const query = (text, params) => pool.query(text, params)
export default pool
