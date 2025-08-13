// whois.js
import net from 'net';
import AutNum from './models/AutNum.js';
import AsSet from './models/AsSet.js';
import Route from './models/Route.js';
import Route6 from './models/Route6.js';
import AsBlock from './models/AsBlock.js';
import { serializeRpsl } from './utils/rpsl.js';

function normalizeQuery(raw) {
  // Limpia flags típicas de whois: "-r -T route6 AS214819", etc.
  // Coge el último token que no empiece por '-' y no sea vacío.
  const tokens = String(raw || '').replace(/\r/g, '').split('\n')[0].trim().split(/\s+/);
  let q = '';
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (!tokens[i].startsWith('-')) { q = tokens[i]; break; }
  }
  return q.trim();
}

function parseAsBlockRange(asBlockStr) {
  // "AS214000 - AS214999" -> {from:214000, to:214999}
  const m = String(asBlockStr || '').toUpperCase().match(/^AS(\d+)\s*-\s*AS(\d+)$/);
  if (!m) return null;
  const from = parseInt(m[1], 10);
  const to   = parseInt(m[2], 10);
  if (!Number.isFinite(from) || !Number.isFinite(to) || from > to) return null;
  return { from, to };
}

export function startWhoisServer(port = 4343) {
  const server = net.createServer((socket) => {
    socket.setNoDelay(true);
    socket.setEncoding('utf8');
    socket.write('% mini-irr whois server ready\r\n');

    socket.on('data', async (data) => {
      const q0 = data.toString();
      const q = normalizeQuery(q0);
      if (!q) { socket.end(); return; }

      try {
        let txt = '';

        // 1) AS range "ASx - ASy"
        if (/^AS\d+\s*-\s*AS\d+$/i.test(q)) {
          const norm = q.toUpperCase().replace(/\s+/g, ' ').trim();
          const doc = await AsBlock.findOne({ as_block: norm });
          if (doc) {
            const lines = [
              `as-block: ${doc.as_block}`,
              ...(doc.descr ? [].concat(doc.descr).map(v => `descr: ${v}`) : []),
              ...(doc.org ? [`org: ${doc.org}`] : []),
              ...(doc.admin_c ? [`admin-c: ${doc.admin_c}`] : []),
              ...(doc.tech_c ? [`tech-c: ${doc.tech_c}`] : []),
              ...(doc.remarks || []).map(v => `remarks: ${v}`),
              ...(doc.mnt_by ? [`mnt-by: ${doc.mnt_by}`] : []),
              ...(doc.mnt_lower ? [`mnt-lower: ${doc.mnt_lower}`] : []),
              'source: MINI-IRR'
            ];
            txt = lines.join('\n') + '\n';
          }
        }

        // 2) ASxxxxx exacto
        else if (/^AS\d+$/i.test(q)) {
          const asn = q.toUpperCase();
          const doc = await AutNum.findOne({ aut_num: asn });
          if (doc) {
            txt = serializeRpsl({
              'aut-num': doc.aut_num,
              'as-name': doc.as_name,
              'import': doc.import || [],
              'export': doc.export || [],
              'mnt-by': doc.mnt_by
            });
          } else {
            // Si no hay aut-num, intenta devolver el as-block que lo contiene
            const n = parseInt(asn.replace(/^AS/i, ''), 10);
            const blk = await AsBlock.findOne({ from: { $lte: n }, to: { $gte: n } }).sort({ from: 1 });
            if (blk) {
              txt = [
                `as-block: ${blk.as_block}`,
                ...(blk.descr ? [].concat(blk.descr).map(v => `descr: ${v}`) : []),
                ...(blk.org ? [`org: ${blk.org}`] : []),
                ...(blk.mnt_by ? [`mnt-by: ${blk.mnt_by}`] : []),
                'source: MINI-IRR'
              ].join('\n') + '\n';
            }
          }
        }

        // 3) AS-SET
        else if (/^AS-[A-Z0-9._-]+$/i.test(q)) {
          const doc = await AsSet.findOne({ as_set: q.toUpperCase() });
          if (doc) {
            txt = serializeRpsl({
              'as-set': doc.as_set,
              'members': doc.members || [],
              'mnt-by': doc.mnt_by
            });
          }
        }

        // 4) Prefijo IPv6
        else if (q.includes(':')) {
          const doc = await Route6.findOne({ route6: q });
          if (doc) {
            txt = serializeRpsl({
              'route6': doc.route6,
              'origin': doc.origin,
              'descr': doc.descr || '',
              'mnt-by': doc.mnt_by
            });
          }
        }

        // 5) Prefijo IPv4
        else if (q.includes('/')) {
          const doc = await Route.findOne({ route: q });
          if (doc) {
            txt = serializeRpsl({
              'route': doc.route,
              'origin': doc.origin,
              'descr': doc.descr || '',
              'mnt-by': doc.mnt_by
            });
          }
        }

        if (!txt) {
          txt = `% No entries found for query "${q}"\n`;
        }

        // WHOIS suele ser ASCII; si quieres UTF-8 literal, no cambies nada aquí.
        socket.write(txt.endsWith('\n') ? txt : txt + '\n');
      } catch (e) {
        socket.write(`% ERROR: ${e.message}\r\n`);
      } finally {
        // La mayoría de clientes esperan cierre tras la respuesta
        socket.end();
      }
    });
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`WHOIS TCP escuchando en 0.0.0.0:${port}`);
  });
}