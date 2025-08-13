// routes/import_ripe.js
import { Router } from 'express';
import { requireLogin } from '../middleware/auth.js';
import { ripeSearch } from '../utils/ripe.js';
import AutNum from '../models/AutNum.js';
import Route from '../models/Route.js';
import Route6 from '../models/Route6.js';
import Person from '../models/Person.js';

const router = Router();
router.use(requireLogin);

// Form sencillo
router.get('/objects/import-ripe', (req, res) => {
  res.render('objects/import_ripe', { result: null });
});

router.get('/api/ripe', requireLogin, async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'missing q' });
  try {
    const r = await ripeSearch(q);
    res.json(r); // <- UTF-8 directo
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

// Hace la llamada a RIPE REST y guarda en Mongo **en UTF-8**
router.post('/objects/import-ripe', async (req, res) => {
  const q = (req.body.query || '').trim();
  if (!q) return res.status(400).render('objects/import_ripe', { result: 'Falta query' });

  try {
    const found = await ripeSearch(q, {
      types: ['aut-num','route','route6','person','role'],
      flags: ['no-referenced']
    });

    const results = [];
    for (const it of found) {
      const cls = it.class;
      const b = it.rpsl;
      try {
        if (cls === 'aut-num' && b['aut-num']) {
          const doc = await AutNum.findOneAndUpdate(
            { aut_num: String(b['aut-num']).toUpperCase() },
            {
              aut_num: String(b['aut-num']).toUpperCase(),
              as_name: b['as-name'] || 'UNKNOWN',
              import: Array.isArray(b['import']) ? b['import'] : (b['import'] ? [b['import']] : []),
              export: Array.isArray(b['export']) ? b['export'] : (b['export'] ? [b['export']] : []),
              mnt_by: req.session.user.mntner
            },
            { upsert: true, new: true }
          );
          results.push(`OK aut-num ${doc.aut_num}`);
        } else if (cls === 'route' && b['route'] && b['origin']) {
          const doc = await Route.findOneAndUpdate(
            { route: b['route'] },
            { route: b['route'], origin: String(b['origin']).toUpperCase(), descr: b['descr'] || '', mnt_by: req.session.user.mntner },
            { upsert: true, new: true }
          );
          results.push(`OK route ${doc.route}`);
        } else if (cls === 'route6' && b['route6'] && b['origin']) {
          const doc = await Route6.findOneAndUpdate(
            { route6: b['route6'] },
            { route6: b['route6'], origin: String(b['origin']).toUpperCase(), descr: b['descr'] || '', mnt_by: req.session.user.mntner },
            { upsert: true, new: true }
          );
          results.push(`OK route6 ${doc.route6}`);
        } else if ((cls === 'person' || cls === 'role') && b['person']) {
          const doc = await Person.findOneAndUpdate(
            { nic_hdl: b['nic-hdl'] || b['person'] },
            {
              person: b['person'],                             // <- aquí llega con ñ/acentos en UTF-8
              address: b['address'] || '',
              phone: b['phone'] || '',
              email: b['e-mail'] || '',
              nic_hdl: b['nic-hdl'] || b['person'],
              mnt_by: req.session.user.mntner
            },
            { upsert: true, new: true }
          );
          results.push(`OK person ${doc.person}`);
        } else {
          results.push(`SKIP ${cls} (incompleto o no soportado)`);
        }
      } catch (e) {
        results.push(`ERROR ${cls}: ${e.message}`);
      }
    }

    if (!found.length) results.push('No se encontraron objetos en RIPE para esa query');
    res.render('objects/import_ripe', { result: results.join('\n') });
  } catch (e) {
    res.status(502).render('objects/import_ripe', { result: `Fallo consultando RIPE: ${e.message}` });
  }
});

export default router;