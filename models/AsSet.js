import mongoose from 'mongoose';
import { baseOptions, ASSET_REGEX } from './common.js';

const AsSetSchema = new mongoose.Schema(
  {
    as_set: { type: String, required: true, unique: true, uppercase: true, match: ASSET_REGEX },
    members: [String],
    mbrs_by_ref: [String],
    mnt_by: { type: String, required: true }
  },
  baseOptions
);

export default mongoose.model('AsSet', AsSetSchema);