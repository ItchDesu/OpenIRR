import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Mntner from '../models/Mntner.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mini_irr';
await mongoose.connect(MONGO_URI);

const name = process.env.SEED_MNTNER || 'MNT-ADMIN';
const pass = process.env.SEED_PASSWORD || 'admin123';
const hash = await bcrypt.hash(pass, 10);
const auth = `BCRYPT ${hash}`;

await Mntner.deleteOne({ mntner: name });
await Mntner.create({ mntner: name, auth, descr: 'bootstrap mntner', email: 'noc@example.net' });
console.log(`Creado mntner ${name} con password "${pass}"`);
process.exit(0);