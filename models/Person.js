import mongoose from 'mongoose';
import { baseOptions } from './common.js';

const PersonSchema = new mongoose.Schema(
  {
    person: { type: String, required: true, unique: true },
    address: String,
    phone: String,
    email: String,
    nic_hdl: { type: String, required: true, unique: true },
    mnt_by: { type: String, required: true }
  },
  baseOptions
);

export default mongoose.model('Person', PersonSchema);