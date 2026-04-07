import { query } from '../config/database.js'

export async function getContacts(workspaceId, filters = {}) {
  let sql = 'SELECT * FROM contacts WHERE workspace_id = $1'
  const params = [workspaceId]
  let i = 2

  if (filters.listId) { sql += ` AND list_id = $${i++}`; params.push(filters.listId) }
  if (filters.search) { sql += ` AND name ILIKE $${i++}`; params.push(`%${filters.search}%`) }
  if (filters.status) { sql += ` AND status = $${i++}`; params.push(filters.status) }

  sql += ' ORDER BY created_at DESC'
  const result = await query(sql, params)
  return result.rows
}

export async function addContact(workspaceId, contact) {
  const result = await query(
    `INSERT INTO contacts (workspace_id, name, phone, company, list_id, tag, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'active') RETURNING *`,
    [workspaceId, contact.name, contact.phone.replace(/\D/g, ''), contact.company || null, contact.listId || null, contact.tag || null]
  )
  return result.rows[0]
}

export async function importContacts(workspaceId, rows) {
  const valid = rows
    .map(r => ({
      name: r.nome || r.name || '',
      phone: (r.telefone || r.phone || '').replace(/\D/g, ''),
      company: r.empresa || r.company || null,
      list_id: r.lista || r.list_id || null,
      tag: r.tag || null
    }))
    .filter(c => c.phone.length >= 10)

  if (valid.length === 0) throw new Error('Nenhum contato válido encontrado')

  let imported = 0
  for (const c of valid) {
    await query(
      `INSERT INTO contacts (workspace_id, name, phone, company, list_id, tag, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'active') ON CONFLICT DO NOTHING`,
      [workspaceId, c.name, c.phone, c.company, c.list_id, c.tag]
    )
    imported++
  }

  return { imported, skipped: rows.length - imported }
}

export async function deleteContact(workspaceId, contactId) {
  await query('DELETE FROM contacts WHERE id = $1 AND workspace_id = $2', [contactId, workspaceId])
  return true
}

export async function getContactLists(workspaceId) {
  const result = await query(
    `SELECT cl.*, COUNT(c.id) as contact_count
     FROM contact_lists cl
     LEFT JOIN contacts c ON c.list_id = cl.id
     WHERE cl.workspace_id = $1
     GROUP BY cl.id ORDER BY cl.created_at DESC`,
    [workspaceId]
  )
  return result.rows
}

export async function createContactList(workspaceId, name) {
  const result = await query(
    'INSERT INTO contact_lists (workspace_id, name) VALUES ($1, $2) RETURNING *',
    [workspaceId, name]
  )
  return result.rows[0]
}
