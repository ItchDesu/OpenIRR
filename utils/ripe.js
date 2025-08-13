// utils/ripe.js

function getAttr(obj, name) {
  const found = (obj?.attributes?.attribute || [])
    .filter(a => a.name.toLowerCase() === name.toLowerCase());
  if (!found.length) return undefined;
  const vals = found.map(a => a.value).filter(Boolean);
  return vals.length > 1 ? vals : vals[0];
}

export async function ripeSearch(query, {
  source = 'ripe',
  types = ['aut-num','route','route6','person','role','mntner','as-set','inetnum','inet6num','as-block'],
  flags = ['no-referenced']
} = {}) {
  const url = new URL('https://rest.db.ripe.net/search');
  url.searchParams.set('query-string', query);
  url.searchParams.set('source', source.toUpperCase());
  if (types?.length) url.searchParams.set('types', types.join(','));
  if (flags?.length) url.searchParams.set('flags', flags.join(','));

  const resp = await fetch(url.href, { headers: { 'Accept': 'application/json; charset=utf-8' } });
  if (!resp.ok) throw new Error(`RIPE REST ${resp.status}`);
  const data = await resp.json();
  const objs = data?.objects?.object || [];

  const out = [];
  for (const o of objs) {
    const cls = (o.type || '').toLowerCase();
    const r = {};

    switch (cls) {
      case 'aut-num':
        r['aut-num'] = getAttr(o, 'aut-num');
        r['as-name'] = getAttr(o, 'as-name');
        {
          const imps = getAttr(o, 'import');
          const exps = getAttr(o, 'export');
          if (imps) r['import'] = Array.isArray(imps) ? imps : [imps];
          if (exps) r['export'] = Array.isArray(exps) ? exps : [exps];
        }
        break;

      case 'route':
        r['route']  = getAttr(o, 'route');
        r['origin'] = getAttr(o, 'origin');
        break;

      case 'route6':
        r['route6'] = getAttr(o, 'route6');
        r['origin'] = getAttr(o, 'origin');
        break;

      case 'person':
      case 'role':
        r['person']  = getAttr(o, 'person') || getAttr(o, 'role');
        r['nic-hdl'] = getAttr(o, 'nic-hdl');
        r['address'] = Array.isArray(getAttr(o, 'address')) ? getAttr(o, 'address').join('\n') : getAttr(o, 'address');
        r['phone']   = getAttr(o, 'phone');
        r['e-mail']  = getAttr(o, 'e-mail');
        break;

      case 'mntner':
        r['mntner']  = getAttr(o, 'mntner');
        r['descr']   = getAttr(o, 'descr');
        r['admin-c'] = getAttr(o, 'admin-c');
        r['tech-c']  = getAttr(o, 'tech-c');
        r['upd-to']  = getAttr(o, 'upd-to');
        r['mnt-nfy'] = getAttr(o, 'mnt-nfy');
        r['auth']    = getAttr(o, 'auth');
        break;

      case 'as-set':
        r['as-set'] = getAttr(o, 'as-set');
        r['members'] = Array.isArray(getAttr(o, 'members')) ? getAttr(o, 'members') : (getAttr(o, 'members') ? [getAttr(o, 'members')] : []);
        break;

      case 'inetnum':
        r['inetnum'] = getAttr(o, 'inetnum');
        break;

      case 'inet6num':
        r['inet6num'] = getAttr(o, 'inet6num');
        break;
    
      case 'as-block':
        // RIPE envía "AS214000 - AS214999"
        r['as-block'] = (o.attributes?.attribute || [])
          .find(a => a.name.toLowerCase() === 'as-block')?.value;
        r['descr']     = getAttr(o, 'descr');
        r['org']       = getAttr(o, 'org');
        r['mnt-by']    = getAttr(o, 'mnt-by');
        r['mnt-lower'] = getAttr(o, 'mnt-lower');
        r['admin-c']   = getAttr(o, 'admin-c');
        r['tech-c']    = getAttr(o, 'tech-c');
        r['remarks']   = getAttr(o, 'remarks');
        break;
    }

    // Añadir cualquier otro atributo textual que no esté ya
    const existingKeys = new Set(Object.keys(r).map(k => k.toLowerCase()));
    for (const a of (o.attributes?.attribute || [])) {
      const key = a.name.toLowerCase();
      if (!existingKeys.has(key)) {
        if (r[key]) {
          if (!Array.isArray(r[key])) r[key] = [r[key]];
          r[key].push(a.value);
        } else {
          r[key] = a.value;
        }
        existingKeys.add(key);
      }
    }

    out.push({ class: cls, rpsl: r });
  }
  return out;
}