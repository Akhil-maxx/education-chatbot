import OpenAI from 'openai';
import { searchDatabase } from './searchService.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'dummy_key',
});

// Format retrieved DB data into structured text context for the LLM
const formatContext = (searchResult) => {
  if (!searchResult || !searchResult.data) return '';

  const { type, data } = searchResult;

  if (type === 'timetable') {
    return data.map(t => {
      const periodsText = t.periods.map(p => 
        `  * **Period ${p.periodNumber}** (${p.startTime} - ${p.endTime}): ${p.subject} (Teacher: ${p.teacherName}) [Room: ${p.classroom || 'N/A'}]`
      ).join('\n');
      return `* **Grade/Class**: ${t.grade}\n* **Day**: ${t.day}\n* **Schedule**:\n${periodsText}`;
    }).join('\n\n---\n\n');
  }

  if (type === 'teacher') {
    return data.map(t => 
      `* **Teacher Name**: ${t.name}\n* **Email**: ${t.email || 'N/A'}\n* **Subjects**: ${t.subjects.join(', ')}\n* **Grades**: ${t.grades.join(', ')}`
    ).join('\n\n---\n\n');
  }

  if (type === 'syllabus') {
    return data.map(s => {
      const formatPoints = (text) => {
        if (!text) return '  * None';
        return text.split('\n')
          .map(line => line.trim())
          .filter(Boolean)
          .map(line => {
            if (line.startsWith('*') || line.startsWith('-')) {
              return `  * ${line.substring(1).trim()}`;
            }
            return `  * ${line}`;
          })
          .join('\n');
      };

      return `* **Grade/Class**: ${s.grade}
* **Subject**: ${s.subject}
* **Day/Planning**: ${s.day}
* **Lesson**: ${s.lesson}
* **Topic**: ${s.topic}
* **Content Details**:
${formatPoints(s.content)}
* **Classroom Activities**:
${formatPoints(s.activity)}
* **Time Allocation**:
${formatPoints(s.timeSplit)}
* **Teacher**: ${s.teacherName || 'Not Assigned'}`;
    }).join('\n\n---\n\n');
  }

  return '';
};

export const handleChatQuery = async (queryText) => {
  // 1. Search DB first
  const dbMatch = await searchDatabase(queryText);

  // 2. Strict RAG rule: If no data exists, return "No syllabus data found"
  if (!dbMatch || (Array.isArray(dbMatch.data) && dbMatch.data.length === 0)) {
    return { text: 'No syllabus data found', source: 'database_fallback' };
  }

  const context = formatContext(dbMatch);
  
  // Verify context is not empty
  if (!context.trim()) {
    return { text: 'No syllabus data found', source: 'database_fallback' };
  }

  // 3. Call OpenAI with context
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are an education assistant chatbot. 
Your target audience includes students, teachers, and school admins.
Answer the user's question using ONLY the provided database context below.
Strictly adhere to the context. Do NOT generate imaginary answers or extrapolate.
If the context does not contain the specific answer to the query, you MUST reply with exactly: "No syllabus data found"
Do not explain why or add any filler text if not found. Just say: "No syllabus data found"`,
        },
        {
          role: 'user',
          content: `Context information:\n${context}\n\nUser Question: ${queryText}`,
        },
      ],
      temperature: 0.1,
    });

    const answer = response.choices[0].message.content.trim();
    return { text: answer, source: 'ai_rag', contextData: dbMatch };
  } catch (error) {
    console.error('OpenAI Completion Error:', error.message);
    // If API key is missing or fails, we can fall back to returning the formatted DB context directly in a human readable way!
    // This is an excellent failsafe for local demo runs.
    return { 
      text: `[Offline Local Mode] Here is the matching database content:\n\n${context}`, 
      source: 'offline_fallback',
      contextData: dbMatch 
    };
  }
};

export const handleChatQueryStream = async (queryText, res) => {
  // 1. Search DB first
  const dbMatch = await searchDatabase(queryText);

  // Set SSE Headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  // Helper to send data chunk
  const sendChunk = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  // 2. Strict RAG rule: If no data exists, stream "No syllabus data found" and close
  if (!dbMatch || (Array.isArray(dbMatch.data) && dbMatch.data.length === 0)) {
    sendChunk({ text: 'No syllabus data found', source: 'database_fallback' });
    res.write('event: end\ndata: [DONE]\n\n');
    res.end();
    return;
  }

  const context = formatContext(dbMatch);
  
  if (!context.trim()) {
    sendChunk({ text: 'No syllabus data found', source: 'database_fallback' });
    res.write('event: end\ndata: [DONE]\n\n');
    res.end();
    return;
  }

  // 3. Call OpenAI with stream options
  try {
    const stream = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are an education assistant chatbot. 
Your target audience includes students, teachers, and school admins.
Answer the user's question using ONLY the provided database context below.
Strictly adhere to the context. Do NOT generate imaginary answers or extrapolate.
If the context does not contain the specific answer to the query, you MUST reply with exactly: "No syllabus data found"
Do not explain why or add any filler text if not found. Just say: "No syllabus data found"`,
        },
        {
          role: 'user',
          content: `Context information:\n${context}\n\nUser Question: ${queryText}`,
        },
      ],
      temperature: 0.1,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        sendChunk({ text: content, source: 'ai_rag_stream' });
      }
    }
    
    res.write('event: end\ndata: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('OpenAI Streaming Error:', error.message);
    // Offline / fallback streaming mode: stream the local DB context character by character (typing effect)
    const localFallbackText = `[Offline Local Mode] Here is the matching database content:\n\n${context}`;
    
    // Stream local fallback in small chunks to simulate network stream
    let i = 0;
    const interval = setInterval(() => {
      if (i < localFallbackText.length) {
        const slice = localFallbackText.slice(i, i + 8);
        sendChunk({ text: slice, source: 'offline_fallback_stream' });
        i += 8;
      } else {
        clearInterval(interval);
        res.write('event: end\ndata: [DONE]\n\n');
        res.end();
      }
    }, 30);
  }
};
