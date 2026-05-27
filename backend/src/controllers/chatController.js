import ChatHistory from '../models/ChatHistory.js';
import { handleChatQuery, handleChatQueryStream } from '../services/aiService.js';

export const getUserChats = async (req, res) => {
  try {
    const chats = await ChatHistory.find({ userId: req.user._id })
      .select('title createdAt updatedAt')
      .sort({ updatedAt: -1 });
    res.status(200).json(chats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createChatSession = async (req, res) => {
  const { title } = req.body;
  try {
    const chat = await ChatHistory.create({
      userId: req.user._id,
      title: title || 'New Chat',
      messages: [],
    });
    res.status(201).json(chat);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteChatSession = async (req, res) => {
  try {
    const chat = await ChatHistory.findOne({ _id: req.params.id, userId: req.user._id });
    if (!chat) {
      return res.status(404).json({ message: 'Chat session not found' });
    }
    await chat.deleteOne();
    res.status(200).json({ message: 'Chat session deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getChatMessages = async (req, res) => {
  try {
    const chat = await ChatHistory.findOne({ _id: req.params.id, userId: req.user._id });
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }
    res.status(200).json(chat.messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const submitMessage = async (req, res) => {
  const { text } = req.body;
  let { chatId } = req.body;

  if (!text) {
    return res.status(400).json({ message: 'Please provide message text' });
  }

  try {
    let chat;
    if (chatId) {
      chat = await ChatHistory.findOne({ _id: chatId, userId: req.user._id });
    }

    if (!chat) {
      // Auto-create chat if not provided or not found
      // Generate a title based on the first few characters of the query
      const title = text.length > 30 ? text.substring(0, 30) + '...' : text;
      chat = await ChatHistory.create({
        userId: req.user._id,
        title,
        messages: [],
      });
      chatId = chat._id;
    }

    // 1. Add user message to history
    chat.messages.push({ sender: 'user', text });
    await chat.save();

    // 2. Perform database lookup and optional AI completion (Strict RAG)
    const result = await handleChatQuery(text);

    // 3. Add assistant response to history
    chat.messages.push({ sender: 'bot', text: result.text });
    
    // Automatically rename chat if it was just created and named 'New Chat'
    if (chat.title === 'New Chat') {
      chat.title = text.length > 30 ? text.substring(0, 30) + '...' : text;
    }
    
    await chat.save();

    res.status(200).json({
      chatId,
      userMessage: { sender: 'user', text, timestamp: new Date() },
      botMessage: { sender: 'bot', text: result.text, timestamp: new Date() },
      source: result.source,
    });
  } catch (error) {
    console.error('Submit message error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Streaming endpoint using Server-Sent Events (SSE)
// Supports GET request to facilitate standard browser EventSource
export const streamMessage = async (req, res) => {
  const { text, chatId } = req.query;

  if (!text) {
    return res.status(400).json({ message: 'Please provide message text' });
  }

  try {
    // Note: To preserve user history for streamed messages, 
    // the frontend can make a parallel or subsequent API call to store the final response in DB,
    // OR we save user message first, then handle stream.
    // Let's find/create chat session first if chatId is present.
    let chat;
    if (chatId) {
      // Find chat
      chat = await ChatHistory.findById(chatId);
    }
    
    if (chat) {
      chat.messages.push({ sender: 'user', text });
      await chat.save();
    }

    // Call streaming helper
    await handleChatQueryStream(text, res);
  } catch (error) {
    console.error('Streaming controller error:', error);
    res.status(500).write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
};

// Separate endpoint to save streamed message back to database history
export const saveStreamedResponse = async (req, res) => {
  const { chatId, userText, botText } = req.body;

  try {
    let chat;
    if (chatId) {
      chat = await ChatHistory.findOne({ _id: chatId, userId: req.user._id });
    }

    if (!chat) {
      const title = userText.length > 30 ? userText.substring(0, 30) + '...' : userText;
      chat = await ChatHistory.create({
        userId: req.user._id,
        title,
        messages: [],
      });
    }

    // Check if userText already exists in history as the last message to prevent double-inserting
    const messagesLength = chat.messages.length;
    const isUserMsgSaved = messagesLength > 0 && chat.messages[messagesLength - 1].text === userText && chat.messages[messagesLength - 1].sender === 'user';
    
    if (!isUserMsgSaved) {
      chat.messages.push({ sender: 'user', text: userText });
    }

    chat.messages.push({ sender: 'bot', text: botText });
    
    if (chat.title === 'New Chat') {
      chat.title = userText.length > 30 ? userText.substring(0, 30) + '...' : userText;
    }
    
    await chat.save();

    res.status(200).json(chat);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
