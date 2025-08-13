import { Router } from 'express';
import { requireLogin } from '../middleware/auth.js';
import AutNum from '../models/AutNum.js';
import AsSet from '../models/AsSet.js';
import Route from '../models/Route.js';
import Route6 from '../models/Route6.js';
import Person from '../models/Person.js';
import Mntner from '../models/Mntner.js';
import AsBlock from '../models/AsBlock.js';
import { parseRpsl, serializeRpsl } from '../utils/rpsl.js';

const router = Router();
router.use(requireLogin);

router.get('/', async (req, res) => {
  const [asns, assets, v4s, v6s, asblocks] = await Promise.all([
    AutNum.find().sort('aut_num'),
    AsSet.find().sort('as_set'),
    Route.find().sort('route'),
    Route6.find().sort('route6'),
    AsBlock.find().sort('from')
  ]);
  res.render('dashboard', { asns, assets, v4s, v6s, asblocks });
});

// Formularios básicos
router.get('/aut-num/new', (req, res) => res.render('objects/autnum_form', { doc: null }));
router.post('/aut-num', async (req, res) => {
  const body = req.body;
  body.mnt_by = req.session.user.mntner;
  const doc = new AutNum(body);
  await doc.save();
  res.redirect('/objects');
});

router.get('/route/new', (req, res) => res.render('objects/route_form', { doc: null, kind: 'v4' }));
router.post('/route', async (req, res) => {
  const body = req.body;
  body.mnt_by = req.session.user.mntner;
  const doc = new Route(body);
  await doc.save();
  res.redirect('/objects');
});

router.get('/route6/new', (req, res) => res.render('objects/route_form', { doc: null, kind: 'v6' }));
router.post('/route6', async (req, res) => {
  const body = req.body;
  body.mnt_by = req.session.user.mntner;
  const doc = new Route6(body);
  await doc.save();
  res.redirect('/objects');
});

router.get('/as-set/new', (req, res) => res.render('objects/asset_form', { doc: null }));
router.post('/as-set', async (req, res) => {
  const body = req.body;
  body.mnt_by = req.session.user.mntner;
  const doc = new AsSet(body);
  await doc.save();
  res.redirect('/objects');
});

// Importar RPSL (textarea)
router.get('/import', (req, res) => res.render('objects/import', { result: null }));
router.post('/import', async (req, res) => {
  const blocks = parseRpsl(req.body.rpsl || '');
  const results = [];
  for (const b of blocks) {
    const cls = (b['aut-num'] && 'aut-num') || (b['as-set'] && 'as-set') ||
                (b['route'] && 'route') || (b['route6'] && 'route6') ||
                (b['mntner'] && 'mntner') || (b['person'] && 'person');
    try {
      if (cls === 'aut-num') {
        const doc = await AutNum.create({
          aut_num: b['aut-num'],
          as_name: b['as-name'] || b['as_name'] || 'UNKNOWN',
          import: [].concat(b['import'] || []),
          export: [].concat(b['export'] || []),
          mnt_by: req.session.user.mntner
        });
        results.push(`OK aut-num ${doc.aut_num}`);
      } else if (cls === 'route') {
        const doc = await Route.create({
          route: b['route'],
          origin: (b['origin'] || '').toUpperCase(),
          descr: b['descr'],
          mnt_by: req.session.user.mntner
        });
        results.push(`OK route ${doc.route}`);
      } else if (cls === 'route6') {
        const doc = await Route6.create({
          route6: b['route6'],
          origin: (b['origin'] || '').toUpperCase(),
          descr: b['descr'],
          mnt_by: req.session.user.mntner
        });
        results.push(`OK route6 ${doc.route6}`);
      } else if (cls === 'as-set') {
        const doc = await AsSet.create({
          as_set: (b['as-set'] || '').toUpperCase(),
          members: [].concat(b['members'] || []),
          mnt_by: req.session.user.mntner
        });
        results.push(`OK as-set ${doc.as_set}`);
      } else if (cls === 'mntner') {
        const doc = await Mntner.create({
          mntner: b['mntner'],
          auth: b['auth'],
          descr: b['descr'],
          email: b['e-mail'] || b['email']
        });
        results.push(`OK mntner ${doc.mntner}`);
      } else if (cls === 'person') {
        const doc = await Person.create({
          person: b['person'],
          address: b['address'],
          phone: b['phone'],
          email: b['e-mail'] || b['email'],
          nic_hdl: b['nic-hdl'] || b['nic_hdl'],
          mnt_by: req.session.user.mntner
        });
        results.push(`OK person ${doc.person}`);
      } else {
        results.push('IGNORADO bloque sin clase reconocida');
      }
    } catch (e) {
      results.push(`ERROR ${cls || 'unknown'}: ${e.message}`);
    }
  }
  res.render('objects/import', { result: results.join('\n') });
});

// Exportar RPSL de todo
router.get('/export', async (req, res) => {
  const [asns, assets, v4s, v6s] = await Promise.all([
    AutNum.find(), AsSet.find(), Route.find(), Route6.find()
  ]);
  const lines = [];
  for (const a of asns) {
    lines.push(serializeRpsl({
      'aut-num': a.aut_num,
      'as-name': a.as_name,
      'import': a.import || [],
      'export': a.export || [],
      'mnt-by': a.mnt_by
    }));
  }
  for (const s of assets) {
    lines.push(serializeRpsl({
      'as-set': s.as_set,
      'members': s.members || [],
      'mnt-by': s.mnt_by
    }));
  }
  for (const r of v4s) {
    lines.push(serializeRpsl({
      'route': r.route,
      'origin': r.origin,
      'descr': r.descr || '',
      'mnt-by': r.mnt_by
    }));
  }
  for (const r of v6s) {
    lines.push(serializeRpsl({
      'route6': r.route6,
      'origin': r.origin,
      'descr': r.descr || '',
      'mnt-by': r.mnt_by
    }));
  }
  res.type('text/plain').send(lines.join('\n'));
});

export default router;