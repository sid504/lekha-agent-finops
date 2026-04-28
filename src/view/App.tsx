"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Send, 
  Plus, 
  FileText, 
  Search, 
  MoreVertical, 
  MessageSquare, 
  UploadCloud, 
  Settings, 
  User, 
  Loader2, 
  Paperclip,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';

// --- Types ---

interface Message {
  id: string;
  role: 'user' | 'agent' | 'system';
  content: string;
  created_at: string;
}

interface Document {
  id: string;
  file_name: string;
  status: 'pending' | 'processed' | 'failed';
  file_url: string;
}

interface ChatSession {
  id: string;
  title: string;
  metadata?: any;
}

// --- Components ---

export default function LekhaAgentApp() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isAgentTyping, setIsAgentTyping] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  // --- Effects ---

  useEffect(() => {
    fetchSessions();
    fetchDocuments();
  }, []);

  useEffect(() => {
    if (activeSessionId) {
      // In a real app, fetch messages for this session
      // For now, we simulate an initial state
      setMessages([
        { id: '1', role: 'agent', content: 'Hello! I am LekhaAgent. How can I help you with your documents today?', created_at: new Date().toISOString() }
      ]);
    }
  }, [activeSessionId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isAgentTyping]);

  // --- API Handlers ---

  const fetchSessions = async () => {
    try {
      const response = await fetch('/api/v1/agent/sessions');
      const data = await response.json();
      setSessions(data);
      if (data.length > 0 && !activeSessionId) setActiveSessionId(data[0].id);
    } catch (err) {
      console.error("Failed to fetch sessions", err);
    }
  };

  const fetchDocuments = async () => {
    try {
      // Mocking the document list fetch
      const mockDocs: Document[] = [
        { id: 'd1', file_name: 'Q3_Financial_Report.pdf', status: 'processed', file_url: '#' },
        { id: 'd2', file_name: 'Internal_Wiki_Export.csv', status: 'processed', file_url: '#' }
      ];
      setDocuments(mockDocs);
    } catch (err) {
      console.error("Failed to fetch documents", err);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText,
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsAgentTyping(true);

    try {
      const response = await fetch('/api/v1/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          session_id: activeSessionId, 
          message: inputText 
        })
      });

      // Simple implementation of streaming response handling would go here
      const data = await response.json();
      
      const agentMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: data.content || "I've analyzed your request based on the uploaded documents.",
        created_at: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, agentMsg]);
    } catch (err) {
      console.error("Chat error", err);
    } finally {
      setIsAgentTyping(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/v1/documents/upload', {
        method: 'POST',
        body: formData
      });
      const newDoc = await response.json();
      setDocuments(prev => [newDoc, ...prev]);
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setIsUploading(false);
    }
  };

  // --- Render Helpers ---

  const Sidebar = () => (
    <aside className={`${isSidebarOpen ? 'w-72' : 'w-0 overflow-hidden'} bg-slate-900 text-slate-200 transition-all duration-300 flex flex-col border-r border-slate-800`}>
      <div className="p-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-white">
          <div className="bg-indigo-600 p-1.5 rounded-lg">
            <MessageSquare size={20} />
          </div>
          LekhaAgent
        </div>
      </div>
      
      <div className="p-4">
        <button 
          onClick={() => setActiveSessionId(null)}
          className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white py-2.5 px-4 rounded-xl transition-colors border border-slate-700"
        >
          <Plus size={18} />
          <span>New Chat</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 space-y-1">
        <p className="text-xs font-semibold text-slate-500 px-3 py-2 uppercase tracking-wider">Recent Conversations</p>
        {sessions.map(session => (
          <button
            key={session.id}
            onClick={() => setActiveSessionId(session.id)}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm flex items-center gap-3 transition-colors ${activeSessionId === session.id ? 'bg-indigo-600/20 text-indigo-400 font-medium' : 'hover:bg-slate-800/50 text-slate-400'}`}
          >
            <FileText size={16} />
            <span className="truncate">{session.title}</span>
          </button>
        ))}
      </div>

      <div className="p-4 border-t border-slate-800 space-y-2">
        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-400 hover:text-white transition-colors">
          <Settings size={18} />
          Settings
        </button>
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white">
            JD
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium text-slate-200 truncate">John Doe</p>
            <p className="text-xs text-slate-500 truncate">john@lekha.ai</p>
          </div>
        </div>
      </div>
    </aside>
  );

  const DocumentPanel = () => (
    <div className="w-80 bg-white border-l border-slate-200 flex flex-col">
      <div className="p-4 border-b border-slate-100">
        <h3 className="font-semibold text-slate-800 flex items-center gap-2">
          <FileText size={18} className="text-indigo-600" />
          Knowledge Base
        </h3>
      </div>

      <div className="p-4">
        <label className="group flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 hover:border-indigo-400 transition-all">
          {isUploading ? (
            <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
          ) : (
            <>
              <UploadCloud className="h-8 w-8 text-slate-400 group-hover:text-indigo-500" />
              <p className="mt-2 text-xs text-slate-500">Upload PDF, CSV, or Text</p>
            </>
          )}
          <input type="file" className="hidden" onChange={handleFileUpload} disabled={isUploading} />
        </label>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-3">
        {documents.map(doc => (
          <div key={doc.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors">
            <div className="flex items-start justify-between">
              <div className="flex gap-3">
                <div className="mt-1">
                  <div className="p-1.5 bg-white rounded shadow-sm">
                    <FileText size={14} className="text-indigo-500" />
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700 truncate w-40">{doc.file_name}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    {doc.status === 'processed' ? (
                      <span className="flex items-center text-[10px] text-emerald-600 font-medium bg-emerald-50 px-1.5 py-0.5 rounded">
                        <CheckCircle2 size={10} className="mr-1" /> Indexed
                      </span>
                    ) : (
                      <span className="flex items-center text-[10px] text-amber-600 font-medium bg-amber-50 px-1.5 py-0.5 rounded">
                        <Loader2 size={10} className="mr-1 animate-spin" /> Processing
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button className="text-slate-400 hover:text-slate-600">
                <MoreVertical size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans antialiased">
      <Sidebar />
      
      <main className="flex-1 flex flex-col relative min-w-0">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-6 bg-white border-b border-slate-200">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
              className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
            >
              {isSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
            </button>
            <h2 className="text-lg font-semibold text-slate-800">
              {activeSessionId ? "General Analysis" : "New Conversation"}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full text-xs font-semibold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
              Agent Online
            </div>
            <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg">
              <Search size={20} />
            </button>
          </div>
        </header>

        {/* Chat Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-8">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mb-6 text-indigo-600">
                <MessageSquare size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-800">Welcome to LekhaAgent</h3>
              <p className="text-slate-500 mt-2">
                Ask me anything about your uploaded documents. I can summarize, extract key points, or find specific information using RAG technology.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center shadow-sm ${
                  msg.role === 'user' ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200 text-indigo-600'
                }`}>
                  {msg.role === 'user' ? <User size={20} /> : <MessageSquare size={20} />}
                </div>
                <div className={`p-4 rounded-2xl shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                }`}>
                  <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  <p className={`text-[10px] mt-2 opacity-50 ${msg.role === 'user' ? 'text-white' : 'text-slate-500'}`}>
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            </div>
          ))}

          {isAgentTyping && (
            <div className="flex justify-start">
              <div className="flex gap-4">
                <div className="flex-shrink-0 h-10 w-10 rounded-xl bg-white border border-slate-200 text-indigo-600 flex items-center justify-center shadow-sm">
                  <Loader2 size={20} className="animate-spin" />
                </div>
                <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-6 bg-gradient-to-t from-slate-50 to-transparent">
          <form 
            onSubmit={handleSendMessage}
            className="max-w-4xl mx-auto relative bg-white rounded-2xl shadow-xl border border-slate-200 p-2 transition-all focus-within:ring-2 ring-indigo-500/20"
          >
            <div className="flex items-end gap-2">
              <button 
                type="button"
                className="p-3 text-slate-400 hover:text-indigo-500 transition-colors rounded-xl hover:bg-slate-50"
              >
                <Paperclip size={20} />
              </button>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask LekhaAgent about your data..."
                className="flex-1 max-h-40 py-3 px-2 bg-transparent border-none focus:ring-0 text-slate-800 placeholder-slate-400 resize-none"
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
              />
              <button 
                type="submit"
                disabled={!inputText.trim() || isAgentTyping}
                className="p-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl transition-all shadow-lg shadow-indigo-200"
              >
                <Send size={20} />
              </button>
            </div>
          </form>
          <p className="text-[11px] text-center text-slate-400 mt-3">
            LekhaAgent uses LLMs and can make mistakes. Verify important information.
          </p>
        </div>
      </main>

      <DocumentPanel />
    </div>
  );
}