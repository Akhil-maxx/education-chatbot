import xlsx from 'xlsx';
import Syllabus from '../models/Syllabus.js';
import Teacher from '../models/Teacher.js';
import Subject from '../models/Subject.js';
import Timetable from '../models/Timetable.js';

// Helper to fetch value from row case-insensitively and ignoring whitespace/special characters
const getRowVal = (row, possibleKeys) => {
  const rowKeys = Object.keys(row);
  const normalizedPossibleKeys = possibleKeys.map(k => k.toLowerCase().replace(/[\s_:-]/g, ''));
  
  for (const rKey of rowKeys) {
    const normKey = rKey.toLowerCase().replace(/[\s_:-]/g, '');
    if (normalizedPossibleKeys.some(k => normKey.includes(k) || k.includes(normKey))) {
      return row[rKey];
    }
  }
  return '';
};

// Dynamic table data extractor that scans for header rows and parses top-row metadata
const extractTableData = (worksheet, expectedKeys) => {
  const rows = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
  if (rows.length === 0) return { data: [], metadata: {} };

  let headerRowIndex = 0;
  let foundHeader = false;
  
  let bannerGrade = '';
  let bannerSubject = '';
  let bannerTeacher = '';

  // Scan the first 15 rows to find the headers row and parse title banners
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const row = rows[i];
    if (!Array.isArray(row)) continue;

    // Scan cells in this row for metadata strings
    row.forEach(cell => {
      if (cell === undefined || cell === null) return;
      const strVal = cell.toString().trim();
      const lowerVal = strVal.toLowerCase();

      // Extract Grade/Class
      if (lowerVal.includes('grade') || lowerVal.includes('class')) {
        // Look for e.g. "Grade VI" or "Grade: VI" or "Class 6"
        const cleaned = strVal.replace(/(grade|class)[\s:-]*/i, '').trim();
        if (cleaned) {
          bannerGrade = `Grade ${cleaned.replace(/^grade/i, '').trim()}`;
        }
        if (strVal.match(/(grade|class)\s*(vi|v|iv|iii|ii|i|6|5|4|3|2|1)/i)) {
          bannerGrade = strVal.trim();
        }
      }

      // Extract Subject
      if (lowerVal.includes('subject')) {
        // Look for "Subject : English"
        const cleaned = strVal.replace(/subject[\s:-]*/i, '').trim();
        if (cleaned) {
          bannerSubject = cleaned;
        }
      }

      // Extract Teacher
      if (lowerVal.includes('teacher')) {
        const cleaned = strVal.replace(/teacher[\s:-]*/i, '').trim();
        if (cleaned) {
          bannerTeacher = cleaned;
        }
      }
    });

    const matches = row.filter(cell => {
      if (cell === undefined || cell === null) return false;
      const str = cell.toString().toLowerCase().replace(/[\s_:-]/g, '');
      return expectedKeys.some(k => str.includes(k));
    });

    // If at least 3 columns match our keys, this is our header row
    if (matches.length >= 3) {
      headerRowIndex = i;
      foundHeader = true;
      break;
    }
  }

  const metadata = {
    grade: bannerGrade,
    subject: bannerSubject,
    teacher: bannerTeacher
  };

  console.log('[Excel Parser] Extracted Banner Metadata:', metadata);

  if (!foundHeader) {
    console.log('[Excel Parser] Header row not detected by scan. Falling back to default parser.');
    return { data: xlsx.utils.sheet_to_json(worksheet), metadata };
  }

  console.log(`[Excel Parser] Header row detected at row index: ${headerRowIndex}`);
  const headers = rows[headerRowIndex].map(h => h !== undefined && h !== null ? h.toString().trim() : '');
  console.log('[Excel Parser] Detected Headers:', headers.filter(Boolean));

  const dataObjects = [];
  for (let i = headerRowIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;

    const rowObj = {};
    let hasValue = false;
    
    headers.forEach((header, colIndex) => {
      if (header) {
        const val = row[colIndex];
        if (val !== undefined && val !== null && val.toString().trim() !== '') {
          rowObj[header] = val;
          hasValue = true;
        }
      }
    });

    if (hasValue) {
      dataObjects.push(rowObj);
    }
  }

  return { data: dataObjects, metadata };
};

export const parseExcelSyllabus = async (fileBuffer) => {
  const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Extract data and banner metadata using header row detector
  const { data: rawData, metadata } = extractTableData(worksheet, [
    'grade', 'subject', 'lesson', 'topic', 'content', 'activity', 'timesplit', 'teacher', 'day', 'daywiseplanning'
  ]);

  console.log(`[Excel Import] Total rows extracted for importing: ${rawData.length}`);
  if (rawData.length > 0) {
    console.log('[Excel Import] First row keys:', Object.keys(rawData[0]));
    console.log('[Excel Import] First row values:', rawData[0]);
  }

  const importedSyllabus = [];

  // Track last non-empty values for merged/blank cell "fill-down" pattern
  let lastGrade = metadata.grade || '';
  let lastSubject = metadata.subject || '';
  let lastTeacher = metadata.teacher || '';
  let lastDay = '';
  let lastLesson = '';

  for (const row of rawData) {
    // Extract Grade
    let grade = getRowVal(row, ['grade', 'class', 'gradelevel']).toString().trim();
    if (grade) lastGrade = grade;
    else grade = lastGrade;

    // Extract Subject
    let subject = getRowVal(row, ['subject', 'course', 'subjectname']).toString().trim();
    if (subject) lastSubject = subject;
    else subject = lastSubject;

    // Extract TeacherName
    let teacherName = getRowVal(row, ['teacher', 'teachername', 'instructor']).toString().trim();
    if (teacherName) lastTeacher = teacherName;
    else teacherName = lastTeacher;

    // Extract Day
    let day = getRowVal(row, ['day', 'daywiseplanning', 'dayplanning']).toString().trim();
    if (day && /^\d+$/.test(day)) {
      day = `Day ${day}`;
    }
    if (day) lastDay = day;
    else day = lastDay;

    // Extract Lesson
    let lesson = getRowVal(row, ['lesson', 'chapter', 'lessonname', 'unit', 'lessonplansplitup']).toString().trim();
    if (lesson) lastLesson = lesson;
    else lesson = lastLesson;

    console.log(`[Excel Import Row Debug] Parsed values -> Grade: "${grade}", Subject: "${subject}", Day: "${day}", Lesson: "${lesson}"`);

    // Extract Topic, Content, Activity, TimeSplit
    let topic = getRowVal(row, ['topic', 'topicname', 'subtopic']).toString().trim();
    let content = getRowVal(row, ['content', 'details', 'syllabuscontent']).toString().trim();
    let activity = getRowVal(row, ['activity', 'activities', 'classroomactivity']).toString().trim();
    let timeSplit = getRowVal(row, ['timesplit', 'time', 'split', 'duration']).toString().trim();

    // Fallbacks to prevent missing required values
    if (!lesson && topic) lesson = topic;
    if (!topic && lesson) topic = lesson;

    // Skip empty lines
    if (!grade || !subject || !lesson) {
      console.log(`[Excel Import Warning] Skipping row. Missing required fields -> Grade: "${grade}", Subject: "${subject}", Lesson: "${lesson}"`);
      continue;
    }

    // Check if syllabus entry already exists to prevent duplicate runs
    const existing = await Syllabus.findOne({ grade, subject, day, lesson, topic });
    
    let syllabusDoc;
    if (existing) {
      existing.content = content;
      existing.activity = activity;
      existing.timeSplit = timeSplit;
      existing.teacherName = teacherName;
      syllabusDoc = await existing.save();
    } else {
      syllabusDoc = await Syllabus.create({
        grade,
        subject,
        lesson,
        topic,
        content,
        activity,
        timeSplit,
        teacherName,
        day,
      });
    }
    importedSyllabus.push(syllabusDoc);

    // Automatically register Teacher details
    if (teacherName) {
      const existingTeacher = await Teacher.findOne({ name: teacherName });
      if (existingTeacher) {
        if (!existingTeacher.subjects.includes(subject)) {
          existingTeacher.subjects.push(subject);
        }
        if (!existingTeacher.grades.includes(grade)) {
          existingTeacher.grades.push(grade);
        }
        await existingTeacher.save();
      } else {
        await Teacher.create({
          name: teacherName,
          subjects: [subject],
          grades: [grade],
        });
      }
    }

    // Automatically register Subject details
    if (subject && grade) {
      const existingSubject = await Subject.findOne({ name: subject, grade });
      if (!existingSubject) {
        await Subject.create({
          name: subject,
          grade,
          description: `Syllabus for ${subject} in ${grade}`,
        });
      }
    }
  }

  return { totalImported: importedSyllabus.length };
};

export const parseExcelTimetable = async (fileBuffer, grade) => {
  const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Extract data using header row detector
  const { data: rawData } = extractTableData(worksheet, [
    'day', 'period', 'time', 'subject', 'teacher', 'classroom', 'room'
  ]);

  // Expecting columns: Day, PeriodNumber, StartTime, EndTime, Subject, Teacher
  const groupedByDay = {};

  console.log(`[Excel Timetable Import] Total rows extracted for importing: ${rawData.length}`);
  if (rawData.length > 0) {
    console.log('[Excel Timetable Import] First row keys:', Object.keys(rawData[0]));
  }

  for (const row of rawData) {
    const day = getRowVal(row, ['day']).toString().trim();
    const periodNumber = parseInt(getRowVal(row, ['periodnumber', 'period', 'periodno']) || '0', 10);
    const startTime = getRowVal(row, ['starttime', 'start', 'timein']).toString().trim();
    const endTime = getRowVal(row, ['endtime', 'end', 'timeout']).toString().trim();
    const subject = getRowVal(row, ['subject', 'course']).toString().trim();
    const teacherName = getRowVal(row, ['teacher', 'teachername', 'instructor']).toString().trim();
    const classroom = getRowVal(row, ['classroom', 'room']).toString().trim();

    if (!day || !periodNumber || !subject) continue;

    if (!groupedByDay[day]) {
      groupedByDay[day] = [];
    }

    groupedByDay[day].push({
      periodNumber,
      startTime,
      endTime,
      subject,
      teacherName,
      classroom,
    });
  }

  const results = [];

  for (const [day, periods] of Object.entries(groupedByDay)) {
    // Sort periods by period number
    periods.sort((a, b) => a.periodNumber - b.periodNumber);

    const existing = await Timetable.findOne({ grade, day });
    if (existing) {
      existing.periods = periods;
      const updated = await existing.save();
      results.push(updated);
    } else {
      const created = await Timetable.create({
        grade,
        day,
        periods,
      });
      results.push(created);
    }
  }

  return { totalDaysConfigured: results.length };
};
