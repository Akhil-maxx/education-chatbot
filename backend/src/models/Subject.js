import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    grade: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

// Subject combination must be unique per grade
subjectSchema.index({ name: 1, grade: 1 }, { unique: true });

const Subject = mongoose.model('Subject', subjectSchema);
export default Subject;
