import mongoose from 'mongoose';

const periodSchema = new mongoose.Schema({
  periodNumber: {
    type: Number,
    required: true,
  },
  startTime: {
    type: String, // e.g. "09:00 AM"
    required: true,
  },
  endTime: {
    type: String, // e.g. "09:45 AM"
    required: true,
  },
  subject: {
    type: String,
    required: true,
    trim: true,
  },
  teacherName: {
    type: String,
    required: true,
    trim: true,
  },
  classroom: {
    type: String,
    default: '',
  },
});

const timetableSchema = new mongoose.Schema(
  {
    grade: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    day: {
      type: String, // e.g. "Monday", "Tuesday"
      required: true,
      trim: true,
    },
    periods: [periodSchema],
  },
  { timestamps: true }
);

// Ensure there is only one timetable entry per grade/day
timetableSchema.index({ grade: 1, day: 1 }, { unique: true });

const Timetable = mongoose.model('Timetable', timetableSchema);
export default Timetable;
