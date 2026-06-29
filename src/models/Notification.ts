import mongoose, { Schema, Document, Model } from 'mongoose';

export interface INotification extends Document {
  recipient: mongoose.Types.ObjectId;
  type: 'task_assignment' | 'task_update' | 'comment' | 'due_date' | 'invitation' | 'mention';
  title: string;
  message: string;
  link?: string;
  read: boolean;
  relatedTask?: mongoose.Types.ObjectId;
  relatedProject?: mongoose.Types.ObjectId;
  relatedComment?: mongoose.Types.ObjectId;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['task_assignment', 'task_update', 'comment', 'due_date', 'invitation', 'mention'],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    link: String,
    read: {
      type: Boolean,
      default: false,
    },
    relatedTask: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
    },
    relatedProject: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
    },
    relatedComment: {
      type: Schema.Types.ObjectId,
      ref: 'Comment',
    },
  },
  {
    timestamps: true,
  }
);

const Notification: Model<INotification> = mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);

export default Notification;
