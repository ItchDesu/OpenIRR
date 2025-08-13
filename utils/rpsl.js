export function parseRpsl(text) {
  const blocks = [];
  const lines = text.replace(/\r/g, '').split('\n');
  let cur = null;

  const pushCur = () => {
    if (cur && Object.keys(cur).length) blocks.push(cur);
    cur = null;
  };

  for (let raw of lines) {
    const line = raw.trimRight();
    if (line === '') {
      pushCur();
      continue;
    }
    if (/^\s/.test(raw) && cur && cur.__lastKey) {
      cur[cur.__lastKey] += '\n' + raw.trim();
      continue;
    }
    const m = line.match(/^([A-Za-z0-9-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    if (!cur) cur = {};
    const key = m[1].toLowerCase();
    const val = m[2];
    if (cur[key]) {
      if (!Array.isArray(cur[key])) cur[key] = [cur[key]];
      cur[key].push(val);
    } else {
      cur[key] = val;
    }
    cur.__lastKey = key;
  }
  pushCur();
  blocks.forEach(b => delete b.__lastKey);
  return blocks;
}

export function serializeRpsl(obj) {
  const order = Object.keys(obj).filter(k => !k.startsWith('__'));
  const out = [];
  for (const k of order) {
    const v = obj[k];
    const ks = k.toLowerCase();
    const emit = (val) => {
      const chunks = String(val).split('\n');
      out.push(`${ks}: ${chunks[0]}`);
      for (let i = 1; i < chunks.length; i++) {
        out.push(` ${chunks[i]}`);
      }
    };
    if (Array.isArray(v)) v.forEach(emit); else emit(v);
  }
  return out.join('\n') + '\n';
}