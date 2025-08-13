import bcrypt from 'bcryptjs';
import Mntner from '../models/Mntner.js';

export function requireLogin(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}

export async function verifyMntnerPassword(mntnerDoc, password) {
  const auth = mntnerDoc.auth || '';
  const [scheme, rest] = auth.split(/\s+/, 2);
  if (!scheme || !rest) return false;
  if (scheme.toUpperCase() === 'BCRYPT') {
    return bcrypt.compare(password, rest);
  }
  if (scheme.toUpperCase() === 'MD5') {
    const { createHash } = await import('crypto');
    const md5 = createHash('md5').update(password).digest('hex');
    return md5 === rest.toLowerCase();
  }
  return false;
}