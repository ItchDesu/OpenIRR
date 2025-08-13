import mongoose from 'mongoose';
import { baseOptions } from './common.js';

const AsBlockSchema = new mongoose.Schema(
  {
    // Ej: "AS214000 - AS214999"
    as_block: { type: String, required: true, unique: true, uppercase: true, trim: true },

    // límites numéricos para búsquedas
    from: { type: Number, required: true, index: true },
    to:   { type: Number, required: true, index: true },

    // Atributos útiles comunes de RPSL
    descr:   String,
    org:     String,
    mnt_by:  String,
    mnt_lower: String,
    admin_c: String,
    tech_c:  String,
    remarks: [String],

    // Guarda todo lo adicional tal cual llegue (UTF-8)
    extra:   { type: Object, default: {} }
  },
  baseOptions
);

export default mongoose.model('AsBlock', AsBlockSchema);