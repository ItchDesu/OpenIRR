import mongoose from 'mongoose';
import { baseOptions } from './common.js';

const RouteSchema = new mongoose.Schema(
  {
    route: { type: String, required: true, unique: true },
    origin: { type: String, required: true, uppercase: true },
    descr: String,
    mnt_by: { type: String, required: true }
  },
  baseOptions
);

export default mongoose.model('Route', RouteSchema);