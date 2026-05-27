import { parseExcelSyllabus } from '../services/excelService.js';
import Syllabus from '../models/Syllabus.js';

export const uploadSyllabus = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload an Excel file' });
    }

    const result = await parseExcelSyllabus(req.file.buffer);
    res.status(200).json({
      message: 'Syllabus uploaded and parsed successfully',
      ...result,
    });
  } catch (error) {
    console.error('Upload syllabus controller error:', error);
    res.status(500).json({ message: error.message || 'Error parsing Excel file' });
  }
};

export const getSyllabusList = async (req, res) => {
  try {
    const { grade, subject } = req.query;
    const filter = {};
    if (grade) filter.grade = grade;
    if (subject) filter.subject = subject;

    const list = await Syllabus.find(filter).select('-embedding');
    res.status(200).json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteSyllabusEntry = async (req, res) => {
  try {
    const entry = await Syllabus.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ message: 'Syllabus entry not found' });
    }
    await entry.deleteOne();
    res.status(200).json({ message: 'Entry deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
