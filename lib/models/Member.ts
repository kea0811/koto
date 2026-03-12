import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IMember extends Document {
  projectId: string;
  userId: string;
  email: string;
  role: 'owner' | 'manager' | 'translator' | 'reviewer' | 'viewer';
  addedAt: Date;
  addedBy?: string;
}

const MemberSchema = new Schema<IMember>(
  {
    projectId: { type: String, required: true },
    userId: { type: String, required: true },
    email: { type: String, required: true },
    role: { 
      type: String, 
      required: true, 
      enum: ['owner', 'manager', 'translator', 'reviewer', 'viewer'] 
    },
    addedAt: { type: Date, default: Date.now },
    addedBy: { type: String },
  }
);

MemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });

export const Member: Model<IMember> = mongoose.models.Member || mongoose.model<IMember>('Member', MemberSchema);