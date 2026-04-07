import { Router } from 'express'
import { getContacts, addContact, importContacts, deleteContact, getContactLists, createContactList } from '../services/contact.js'

const router = Router()

router.get('/', async (req, res) => {
  try { res.json(await getContacts(req.user.workspaceId, req.query)) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/', async (req, res) => {
  try { res.status(201).json(await addContact(req.user.workspaceId, req.body)) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/import', async (req, res) => {
  try { res.json(await importContacts(req.user.workspaceId, req.body.contacts)) }
  catch (err) { res.status(400).json({ error: err.message }) }
})

router.delete('/:id', async (req, res) => {
  try { await deleteContact(req.user.workspaceId, req.params.id); res.json({ message: 'Contato removido' }) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

router.get('/lists', async (req, res) => {
  try { res.json(await getContactLists(req.user.workspaceId)) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/lists', async (req, res) => {
  try { res.status(201).json(await createContactList(req.user.workspaceId, req.body.name)) }
  catch (err) { res.status(500).json({ error: err.message }) }
})

export default router
