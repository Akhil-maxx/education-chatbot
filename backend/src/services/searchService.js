import Syllabus from '../models/Syllabus.js';
import Timetable from '../models/Timetable.js';
import Teacher from '../models/Teacher.js';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'dummy_key',
});

// Helper to convert grade numbers to Roman numerals
const normalizeGrade = (query) => {
  const q = query.toLowerCase();
  
  // Replace grade word and number with roman numerals
  let grade = null;
  const gradeMatches = q.match(/(grade|class)\s*(vi|v|iv|iii|ii|i|6|5|4|3|2|1\b)/);
  if (gradeMatches) {
    const val = gradeMatches[2];
    if (val === '6' || val === 'vi') grade = 'Grade VI';
    else if (val === '5' || val === 'v') grade = 'Grade V';
    else if (val === '4' || val === 'iv') grade = 'Grade IV';
    else if (val === '3' || val === 'iii') grade = 'Grade III';
    else if (val === '2' || val === 'ii') grade = 'Grade II';
    else if (val === '1' || val === 'i') grade = 'Grade I';
  } else {
    // Check if Roman numeral appears alone
    if (/\bvi\b/.test(q)) grade = 'Grade VI';
    else if (/\bv\b/.test(q)) grade = 'Grade V';
    else if (/\biv\b/.test(q)) grade = 'Grade IV';
    else if (/\biii\b/.test(q)) grade = 'Grade III';
    else if (/\bii\b/.test(q)) grade = 'Grade II';
    else if (/\bi\b/.test(q)) grade = 'Grade I';
  }
  return grade;
};

// Helper to extract day
const extractDay = (query) => {
  const q = query.toLowerCase();
  const dayMatches = q.match(/day\s*(\d+|one|two|three|four|five|six|seven|eight|nine|ten)/);
  if (dayMatches) {
    const val = dayMatches[1];
    const words = {
      one: '1', two: '2', three: '3', four: '4', five: '5',
      six: '6', seven: '7', eight: '8', nine: '9', ten: '10'
    };
    const dayNum = words[val] || val;
    return `Day ${dayNum}`;
  }
  return null;
};

export const searchDatabase = async (queryText) => {
  const normalizedQuery = queryText.toLowerCase();
  const grade = normalizeGrade(queryText);
  const day = extractDay(queryText);

  // 1. Detect if it's a Timetable question
  const isTimetableQuery = /\b(timetable|schedule|period|periods|time\s*table|class\s*timing)\b/.test(normalizedQuery);
  if (isTimetableQuery) {
    const filter = {};
    if (grade) filter.grade = grade;
    if (day) {
      // If query specifies Monday, Tuesday etc.
      // Match day from query
      const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      for (const d of days) {
        if (normalizedQuery.includes(d)) {
          filter.day = d.charAt(0).toUpperCase() + d.slice(1);
          break;
        }
      }
    }
    
    const timetables = await Timetable.find(filter);
    if (timetables.length > 0) {
      return {
        type: 'timetable',
        data: timetables,
      };
    }
  }

  // 2. Detect if it's a Teacher query
  const isTeacherQuery = /\b(who teaches|teacher|instructor|faculty)\b/.test(normalizedQuery);
  if (isTeacherQuery) {
    // Look up teachers
    const teachers = await Teacher.find({});
    // Filter matching subjects or names in query
    const matchingTeachers = teachers.filter(t => {
      const nameMatch = normalizedQuery.includes(t.name.toLowerCase());
      const subjectMatch = t.subjects.some(s => normalizedQuery.includes(s.toLowerCase()));
      return nameMatch || subjectMatch;
    });

    if (matchingTeachers.length > 0) {
      return {
        type: 'teacher',
        data: matchingTeachers,
      };
    }
  }

  // 3. Search Syllabus database
  const syllabusFilter = {};
  if (grade) syllabusFilter.grade = grade;
  if (day) {
    const dayNum = day.replace(/\D/g, ''); // Extract only digits (e.g., '1' from 'Day 1')
    if (dayNum) {
      // Matches 'Day 1', 'day1', 'Day-1', 'DAY - 1' etc.
      syllabusFilter.day = { $regex: new RegExp(`day\\s*[-]?\\s*${dayNum}`, 'i') };
    } else {
      syllabusFilter.day = { $regex: new RegExp(day.trim(), 'i') };
    }
  }

  // Detect subject names
  const subjectList = ['english', 'math', 'mathematics', 'science', 'social', 'hindi', 'telugu', 'computer', 'art'];
  for (const sub of subjectList) {
    if (normalizedQuery.includes(sub)) {
      // Map 'math' and 'mathematics'
      if (sub === 'math' || sub === 'mathematics') {
        syllabusFilter.subject = { $regex: /math/i };
      } else {
        syllabusFilter.subject = { $regex: new RegExp(sub, 'i') };
      }
      break;
    }
  }

  // Let's first search with direct filters
  let syllabusResults = [];

  // If there are specific keywords like lessons/topics
  const wordsToIgnore = ['show', 'what', 'is', 'taught', 'in', 'on', 'who', 'the', 'of', 'for', 'grade', 'class', 'subject', 'lesson', 'topic', 'day', 'syllabus', 'timetable', 'teacher'];
  const keywords = normalizedQuery
    .split(/\s+/)
    .map(w => w.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(w => w.length > 2 && !wordsToIgnore.includes(w));

  if (keywords.length > 0) {
    const keywordRegex = keywords.map(kw => new RegExp(kw, 'i'));
    // Match lesson, topic, content, or activity
    const orConditions = [
      { lesson: { $in: keywordRegex } },
      { topic: { $in: keywordRegex } },
      { content: { $in: keywordRegex } },
      { activity: { $in: keywordRegex } }
    ];
    
    syllabusResults = await Syllabus.find({
      ...syllabusFilter,
      $or: orConditions
    });
  }

  // If keyword search has no results, try general text index search
  if (syllabusResults.length === 0) {
    // Fallback to text index search if indexing was built
    try {
      syllabusResults = await Syllabus.find({
        ...syllabusFilter,
        $text: { $search: queryText }
      });
    } catch (err) {
      // If text index search fails or isn't populated
      syllabusResults = [];
    }
  }

  // If still empty, fall back to searching all entries that match any extracted filter criteria (grade, subject, or day)
  if (syllabusResults.length === 0 && (syllabusFilter.grade || syllabusFilter.subject || syllabusFilter.day)) {
    syllabusResults = await Syllabus.find(syllabusFilter);
  }

  // Semantic Search via OpenAI Embeddings (Optional vector-ready check)
  if (syllabusResults.length === 0 && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'dummy_key') {
    try {
      // 1. Generate query embedding
      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: queryText,
      });
      const queryEmbedding = response.data[0].embedding;

      // 2. Perform Cosine Similarity locally (since MongoDB Atlas Vector Search might not be fully configured yet)
      // Retrieve documents that have embeddings
      const candidates = await Syllabus.find({ embedding: { $exists: true, $ne: null } });
      
      const similarityScores = candidates.map(doc => {
        const dotProduct = doc.embedding.reduce((sum, val, i) => sum + val * queryEmbedding[i], 0);
        const magnitudeDoc = Math.sqrt(doc.embedding.reduce((sum, val) => sum + val * val, 0));
        const magnitudeQuery = Math.sqrt(queryEmbedding.reduce((sum, val) => sum + val * val, 0));
        const score = dotProduct / (magnitudeDoc * magnitudeQuery);
        return { doc, score };
      });

      // Filter by high similarity threshold (e.g. 0.65) and sort
      const bestMatches = similarityScores
        .filter(item => item.score > 0.65)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(item => item.doc);

      if (bestMatches.length > 0) {
        return {
          type: 'syllabus',
          data: bestMatches,
        };
      }
    } catch (embeddingError) {
      console.error('Semantic search embedding error:', embeddingError.message);
    }
  }

  if (syllabusResults.length > 0) {
    // Sort chronologically by the numeric value in the day string (e.g. Day 1 before Day 2, Day 2 before Day 10)
    syllabusResults.sort((a, b) => {
      const aNum = parseInt(a.day.replace(/\D/g, '') || '0', 10);
      const bNum = parseInt(b.day.replace(/\D/g, '') || '0', 10);
      return aNum - bNum;
    });

    return {
      type: 'syllabus',
      data: syllabusResults,
    };
  }

  return null;
};
