import { Router } from 'express';
import Mntner from '../models/Mntner.js';
import { verifyMntnerPassword } from '../middleware/auth.js';

const router = Router();

router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/objects');
  res.render('login', { error: null });
});

router.post('/login', async (req, res) => {
  const { mntner, password } = req.body;
  const m = await Mntner.findOne({ mntner });
  if (!m || !(await verifyMntnerPassword(m, password))) {
    return res.status(401).render('login', { error: 'Credenciales inválidas' });
  }
  req.session.user = { mntner: m.mntner };
  res.redirect('/objects');
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

export default router;