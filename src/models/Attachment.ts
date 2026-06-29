import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAttachment extends Document {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  task?: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId;
  uploadedBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const AttachmentSchema = new Schema<IAttachment>(
  {
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    url: {
      type: String,
      required: true,
    },
    task: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Attachment: Model<IAttachment> = mongoose.models.Attachment || mongoose.model<IAttachment>('Attachment', AttachmentSchema);

export default Attachment;
