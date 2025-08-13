import mongoose from 'mongoose';

export const baseOptions = {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
};

export function reqString(match, msg) {
  return { type: String, required: true, match: match || undefined };
}

export const ASN_REGEX = /^AS[1-9]\d{0,9}$/i;
export const ASSET_REGEX = /^AS-[A-Z0-9_-]+$/;