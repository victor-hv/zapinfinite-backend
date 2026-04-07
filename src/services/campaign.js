import { query } from '../config/database.js'
import { sendTextMessage } from './whatsapp.js'

const queue = {}

export async function createCampaign(workspaceId, data) {
  const result = await query(
    `INSERT INTO campaigns (workspace_id, name, message, contact_list_id, delay_ms, media_type, status, scheduled_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'draft', $7) RETURNING *`,
    [workspaceId, data.name, data.message, data.contactListId, data.delayMs || 10000, data.mediaType || 'text', data.scheduledAt || null]
  )
  return result.rows[0]
}

export async function startCampaign(workspaceId, campaignId) {
  const campResult = await query(
    'SELECT * FROM campaigns WHERE id = $1 AND workspace_id = $2',
    [campaignId, workspaceId]
  )
  if (campResult.rows.length === 0) throw new Error('Campanha não encontrada')
  const campaign = campResult.rows[0]

  const contactsResult = await query(
    'SELECT * FROM contacts WHERE workspace_id = $1 AND list_id = $2 AND status = $3',
    [workspaceId, campaign.contact_list_id, 'active']
  )
  const contacts = contactsResult.rows
  if (contacts.length === 0) throw new Error('Nenhum contato ativo na lista')

  await query(
    `UPDATE campaigns SET status = 'sending', started_at = NOW(), total = $1 WHERE id = $2`,
    [contacts.length, campaignId]
  )

  queue[campaignId] = true
  runDispatch(workspaceId, campaignId, campaign, contacts)

  return { campaignId, total: contacts.length, status: 'sending' }
}

async function runDispatch(workspaceId, campaignId, campaign, contacts) {
  let sent = 0
  let failed = 0

  for (const contact of contacts) {
    if (!queue[campaignId]) break

    try {
      const msg = campaign.message
        .replace(/{{nome}}/gi, contact.name || '')
        .replace(/{{empresa}}/gi, contact.company || '')
        .replace(/{{link}}/gi, contact.link || '')
        .replace(/{{valor}}/gi, contact.value || '')

      await sendTextMessage(workspaceId, contact.phone, msg)
      sent++

      await query(
        `INSERT INTO message_logs (campaign_id, workspace_id, contact_id, phone, status, sent_at)
         VALUES ($1, $2, $3, $4, 'sent', NOW())`,
        [campaignId, workspaceId, contact.id, contact.phone]
      )
    } catch (err) {
      failed++
      await query(
        `INSERT INTO message_logs (campaign_id, workspace_id, contact_id, phone, status, error)
         VALUES ($1, $2, $3, $4, 'failed', $5)`,
        [campaignId, workspaceId, contact.id, contact.phone, err.message]
      )
    }

    if ((sent + failed) % 10 === 0) {
      await query('UPDATE campaigns SET sent = $1, failed = $2 WHERE id = $3', [sent, failed, campaignId])
    }

    await new Promise(r => setTimeout(r, campaign.delay_ms))
  }

  await query(
    `UPDATE campaigns SET status = 'done', sent = $1, failed = $2, finished_at = NOW() WHERE id = $3`,
    [sent, failed, campaignId]
  )
  delete queue[campaignId]
}

export async function pauseCampaign(campaignId) {
  queue[campaignId] = false
  await query(`UPDATE campaigns SET status = 'paused' WHERE id = $1`, [campaignId])
}

export async function getCampaigns(workspaceId) {
  const result = await query(
    'SELECT * FROM campaigns WHERE workspace_id = $1 ORDER BY created_at DESC',
    [workspaceId]
  )
  return result.rows
}

export async function getCampaignStats(campaignId) {
  const result = await query(
    `SELECT status, COUNT(*) as count FROM message_logs WHERE campaign_id = $1 GROUP BY status`,
    [campaignId]
  )
  const stats = { sent: 0, failed: 0, total: 0 }
  result.rows.forEach(r => {
    stats[r.status] = parseInt(r.count)
    stats.total += parseInt(r.count)
  })
  return stats
}
