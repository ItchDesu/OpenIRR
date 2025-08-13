import mongoose from 'mongoose';
import { baseOptions, ASN_REGEX } from './common.js';

const AutNumSchema = new mongoose.Schema(
  {
    aut_num: { type: String, required: true, unique: true, uppercase: true, match: ASN_REGEX },
    as_name: { type: String, required: true },
    import: [String],
    export: [String],
    remarks: String,
    admin_c: String,
    tech_c: String,
    mnt_by: { type: String, required: true }
  },
  baseOptions
);

export default mongoose.model('AutNum', AutNumSchema);