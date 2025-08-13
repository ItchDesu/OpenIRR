import mongoose from 'mongoose';
import { baseOptions } from './common.js';

const MntnerSchema = new mongoose.Schema(
  {
    mntner: { type: String, required: true, unique: true },
    auth: { type: String, required: true },
    descr: String,
    email: String
  },
  baseOptions
);

export default mongoose.model('Mntner', MntnerSchema);