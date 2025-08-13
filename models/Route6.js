import mongoose from 'mongoose';
import { baseOptions } from './common.js';

const Route6Schema = new mongoose.Schema(
  {
    route6: { type: String, required: true, unique: true },
    origin: { type: String, required: true, uppercase: true },
    descr: String,
    mnt_by: { type: String, required: true }
  },
  baseOptions
);

export default mongoose.model('Route6', Route6Schema);