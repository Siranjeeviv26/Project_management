import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IActivity extends Document {
  user: mongoose.Types.ObjectId;
  project?: mongoose.Types.ObjectId;
  task?: mongoose.Types.ObjectId;
  team?: mongoose.Types.ObjectId;
  action: string;
  details?: string;
  createdAt: Date;
}

const ActivitySchema = new Schema<IActivity>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
    },
    task: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
    },
    team: {
      type: Schema.Types.ObjectId,
      ref: 'Team',
    },
    action: {
      type: String,
      required: true,
    },
    details: String,
  },
  {
    timestamps: true,
  }
);

const Activity: Model<IActivity> = mongoose.models.Activity || mongoose.model<IActivity>('Activity', ActivitySchema);

export default Activity;
