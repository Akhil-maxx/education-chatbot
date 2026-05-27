import { parseExcelTimetable } from '../services/excelService.js';
import Timetable from '../models/Timetable.js';

export const uploadTimetable = async (req, res) => {
  const { grade } = req.body;

  if (!grade) {
    return res.status(400).json({ message: 'Please specify the Grade for the timetable' });
  }

  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload an Excel file' });
    }

    const result = await parseExcelTimetable(req.file.buffer, grade);
    res.status(200).json({
      message: `Timetable for ${grade} uploaded and parsed successfully`,
      ...result,
    });
  } catch (error) {
    console.error('Upload timetable controller error:', error);
    res.status(500).json({ message: error.message || 'Error parsing Excel file' });
  }
};

export const getTimetableByGrade = async (req, res) => {
  try {
    const timetable = await Timetable.find({ grade: req.params.grade });
    res.status(200).json(timetable);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllTimetables = async (req, res) => {
  try {
    const timetables = await Timetable.find({});
    res.status(200).json(timetables);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteTimetable = async (req, res) => {
  try {
    const timetable = await Timetable.findById(req.params.id);
    if (!timetable) {
      return res.status(404).json({ message: 'Timetable entry not found' });
    }
    await timetable.deleteOne();
    res.status(200).json({ message: 'Timetable deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
