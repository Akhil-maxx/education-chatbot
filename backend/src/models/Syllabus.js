import mongoose from 'mongoose';

const syllabusSchema = new mongoose.Schema(
  {
    grade: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    lesson: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    content: {
      type: String, // Stored as markdown or multiline string
      required: true,
    },
    activity: {
      type: String,
      required: true,
    },
    timeSplit: {
      type: String, // e.g. "25 min teaching, 15 min practice"
      required: true,
    },
    teacherName: {
      type: String,
      default: 'Not Assigned',
      trim: true,
    },
    day: {
      type: String, // e.g. "Day 1", "Day 2"
      required: true,
      index: true,
    },
    embedding: {
      type: [Number], // Vector representation of the content for vector/semantic search
      default: undefined,
    },
  },
  { timestamps: true }
);

// Compound text index for exact/keyword search
syllabusSchema.index({
  grade: 'text',
  subject: 'text',
  lesson: 'text',
  topic: 'text',
  content: 'text',
  activity: 'text',
  teacherName: 'text',
});

const Syllabus = mongoose.model('Syllabus', syllabusSchema);
export default Syllabus;
