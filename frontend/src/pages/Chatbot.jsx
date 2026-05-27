import React, { useState, useEffect, useRef } from 'react';
import { useChatStore } from '../store/useChatStore.js';
import { Send, Plus, Trash2, MessageSquare, Bot, User, Sparkles, AlertCircle, RefreshCw, PanelLeftClose, PanelLeftOpen, Menu, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';

const Chatbot = () => {
  const { 
    chats, 
    activeChatId, 
    messages, 
    loading, 
    streamingMessage, 
    error,
    fetchChats, 
    setActiveChat, 
    createNewChat, 
    deleteChat, 
    sendMessageStream 
  } = useChatStore();

  const [input, setInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingMessage]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const query = input;
    setInput('');
    await sendMessageStream(query);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  const handleStarterQuestion = async (question) => {
    if (loading) return;
    await sendMessageStream(question);
  };

  const starterQuestions = [
    { text: "Show Grade 6 English syllabus", icon: "📚" },
    { text: "What is taught on Day 1?", icon: "🗓️" },
    { text: "Who teaches English?", icon: "👩‍🏫" },
    { text: "Show timetable for Grade VI", icon: "⏱️" },
  ];

  return (
    <div className="h-[calc(100vh-64px)] md:h-screen flex font-sans overflow-hidden relative">
      
      {/* Mobile Sidebar Backdrop overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            key="sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-950/60 z-30 lg:hidden backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      {/* Historical Chats Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            key="sidebar-aside"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 288, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: 'spring', damping: 20, stiffness: 150 }}
            className="fixed inset-y-0 left-0 z-40 lg:relative lg:inset-auto lg:z-0 flex flex-col bg-slate-900 border-r border-slate-800 text-slate-300 overflow-hidden shrink-0 h-full w-72"
          >
            <div className="p-4 border-b border-slate-800 w-72">
              <button
                onClick={() => createNewChat()}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-700 hover:border-green-500 hover:text-white transition duration-200 text-sm font-semibold hover:bg-slate-800"
              >
                <Plus size={16} />
                New Chat
              </button>
            </div>

            {/* Chat History List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1 w-72">
              {chats.length === 0 ? (
                <div className="text-center text-xs text-slate-500 mt-8">No chats started yet</div>
              ) : (
                chats.map((chat) => (
                  <div
                    key={chat._id}
                    onClick={() => !loading && setActiveChat(chat._id)}
                    className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer text-sm font-medium transition duration-200 ${
                      activeChatId === chat._id
                        ? 'bg-slate-800 text-white border border-slate-700'
                        : 'hover:bg-slate-850/50 hover:text-white text-slate-400'
                    } ${loading ? 'pointer-events-none' : ''}`}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <MessageSquare size={16} className="shrink-0 text-slate-500" />
                      <span className="truncate">{chat.title}</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteChat(chat._id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 rounded transition shrink-0"
                      title="Delete chat"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Chat Panel */}
      <section className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 relative min-w-0 transition-colors duration-300">
        {/* Chat Area Header */}
        <header className="px-6 py-4 border-b border-slate-200 dark:border-slate-900 bg-white dark:bg-darkSidebar flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            {/* Open/Close Bar Sidebar Toggle Button */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition duration-150 shrink-0"
              title={sidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
            >
              {sidebarOpen ? <PanelLeftClose size={20} /> : <Menu size={20} />}
            </button>

            <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-600 dark:text-green-400">
              <Bot size={22} />
            </div>
            <div>
              <h2 className="font-semibold text-sm leading-tight text-slate-800 dark:text-white">Curriculum Copilot</h2>
              <span className="text-[10px] text-green-500 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                Strict RAG Verification Active
              </span>
            </div>
          </div>
        </header>

        {/* Chat Message Box */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <AnimatePresence>
            {!activeChatId || (messages.length === 0 && !streamingMessage) ? (
              // Empty State Welcome Screen
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="max-w-2xl mx-auto flex flex-col items-center justify-center h-full text-center px-4"
              >
                <div className="w-16 h-16 rounded-3xl bg-green-500/10 flex items-center justify-center text-green-600 dark:text-green-400 mb-6 shadow-inner">
                  <Sparkles size={36} />
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight mb-2 text-slate-800 dark:text-white">
                  Curriculum AI Assistant
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-10 leading-relaxed">
                  Ask me anything about class schedules, day-wise syllabus timelines, topic activities, or teachers. I only retrieve answers from your uploaded curriculum database.
                </p>

                {/* Starter Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                  {starterQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleStarterQuestion(q.text)}
                      disabled={loading}
                      className="flex items-center gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 rounded-2xl text-left hover:border-green-500 hover:shadow-md dark:hover:border-green-500 transition duration-200 active:scale-[0.98] group text-slate-700 dark:text-slate-300"
                    >
                      <span className="text-xl shrink-0">{q.icon}</span>
                      <span className="text-xs font-semibold group-hover:text-green-500 transition line-clamp-2 leading-snug">{q.text}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              // Message List
              <div className="max-w-3xl mx-auto space-y-6">
                {messages.map((msg, i) => (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={i}
                    className={`flex gap-4 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {/* Bot Avatar */}
                    {msg.sender === 'bot' && (
                      <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600 shrink-0 select-none">
                        <Bot size={18} />
                      </div>
                    )}

                    {/* Chat Bubble */}
                    <div
                      className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm font-medium ${
                        msg.sender === 'user'
                          ? 'bg-green-500 text-white rounded-tr-none'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none markdown-content'
                      }`}
                    >
                      {msg.sender === 'user' ? (
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      ) : (
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                      )}
                    </div>

                    {/* User Avatar */}
                    {msg.sender === 'user' && (
                      <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center text-white shrink-0 font-semibold text-xs select-none">
                        U
                      </div>
                    )}
                  </motion.div>
                ))}

                {/* Streaming Chunk Output */}
                {streamingMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex gap-4 justify-start"
                  >
                    <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600 shrink-0 select-none">
                      <Bot size={18} />
                    </div>
                    <div className="max-w-[85%] px-4 py-3 rounded-2xl rounded-tl-none text-sm leading-relaxed bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 shadow-sm markdown-content">
                      <ReactMarkdown>{streamingMessage}</ReactMarkdown>
                    </div>
                  </motion.div>
                )}

                {/* Animated Typing Indicator */}
                {loading && !streamingMessage && (
                  <div className="flex gap-4 justify-start">
                    <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600 shrink-0">
                      <Bot size={18} />
                    </div>
                    <div className="px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-none flex items-center gap-1 shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-600 typing-dot"></span>
                      <span className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-600 typing-dot"></span>
                      <span className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-600 typing-dot"></span>
                    </div>
                  </div>
                )}

                {/* Errors notification */}
                {error && (
                  <div className="p-4 bg-red-950/15 border border-red-500/30 rounded-2xl flex items-center gap-3 text-red-400 text-xs font-semibold">
                    <AlertCircle size={16} />
                    <span>Error: {error}</span>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Input Bar Form */}
        <footer className="p-6 border-t border-slate-200 dark:border-slate-900 bg-white dark:bg-darkSidebar shrink-0">
          <form onSubmit={handleSend} className="max-w-3xl mx-auto relative flex items-center bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus-within:border-green-500 dark:focus-within:border-green-500 rounded-2xl p-2 transition duration-200">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about syllabus, lessons, timetable, or teachers..."
              rows={1}
              className="flex-1 bg-transparent border-0 resize-none text-sm py-2 px-3 focus:outline-none focus:ring-0 text-slate-800 dark:text-slate-200 max-h-24 min-h-[38px] placeholder-slate-400 font-medium"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-3.5 bg-green-500 hover:bg-green-600 active:scale-[0.95] text-white rounded-xl transition duration-200 disabled:opacity-30 disabled:pointer-events-none shadow-md shadow-green-500/10"
            >
              <Send size={16} />
            </button>
          </form>
          <div className="max-w-3xl mx-auto mt-2 text-center text-[10px] text-slate-400">
            EduChat strictly cross-references database contents. Hallucinations are actively blocked.
          </div>
        </footer>

      </section>

    </div>
  );
};

export default Chatbot;
