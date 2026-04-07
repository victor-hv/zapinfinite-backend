import { Router } from 'express'
import { createCampaign, startCampaign, pauseCampaign, getCampaigns, getCampaignStats } from '../services/campaign.js'

const router = Router()

router.get('/', async (req, res) => {
  try { res.json(await getCampaigns(req.user.workspaceId)) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/', async (req, res) => {
  try { res.status(201).json(await createCampaign(req.user.workspaceId, req.body)) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/:id/start', async (req, res) => {
  try { res.json(await startCampaign(req.user.workspaceId, req.params.id)) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/:id/pause', async (req, res) => {
  try { await pauseCampaign(req.params.id); res.json({ message: 'Campanha pausada' }) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/:id/stats', async (req, res) => {
  try { res.json(await getCampaignStats(req.params.id)) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

export default router
