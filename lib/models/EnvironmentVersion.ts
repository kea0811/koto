import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IEnvironmentVersion extends Document {
  projectId: string;
  environmentId: string;
  version: string;
  previousVersion?: string;
  changelog?: string;
  promotedFrom?: string;
  promotedTo?: string;
  promotedAt?: Date;
  promotedBy?: string;
  translationsSnapshot?: any;
  keysSnapshot?: any;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const EnvironmentVersionSchema = new Schema<IEnvironmentVersion>(
  {
    projectId: { type: String, required: true, index: true },
    environmentId: { type: String, required: true, index: true },
    version: { type: String, required: true },
    previousVersion: { type: String },
    changelog: { type: String },
    promotedFrom: { type: String },
    promotedTo: { type: String },
    promotedAt: { type: Date },
    promotedBy: { type: String },
    translationsSnapshot: { type: Schema.Types.Mixed },
    keysSnapshot: { type: Schema.Types.Mixed },
    createdBy: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

EnvironmentVersionSchema.index({ projectId: 1, environmentId: 1, version: 1 }, { unique: true });

export const EnvironmentVersion: Model<IEnvironmentVersion> =
  mongoose.models.EnvironmentVersion || mongoose.model<IEnvironmentVersion>('EnvironmentVersion', EnvironmentVersionSchema);