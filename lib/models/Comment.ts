import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IComment extends Document {
  keyId: string;
  body: string;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
}

const CommentSchema = new Schema<IComment>(
  {
    keyId: { type: String, required: true },
    body: { type: String, required: true },
    authorId: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

CommentSchema.index({ keyId: 1 });

export const Comment: Model<IComment> = mongoose.models.Comment || mongoose.model<IComment>('Comment', CommentSchema);