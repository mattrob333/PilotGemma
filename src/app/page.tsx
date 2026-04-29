"use client";

import { useState, useRef, useEffect } from 'react';
import { Search, Send, BookOpen, Loader2, AlertCircle } from 'lucide-react';

interface Citation {
  page: number;
  confidence: number;
  snippet: string;
  chunkId: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setInput('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: input }),
      });

      if (!res.ok) throw new Error('API error');

      const data = await res.json();
      const assistantMsg: Message = {
        role: 'assistant',
        content: data.response,
        citations: data.citations,
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-8 flex flex-col">
      <header className="text-center mb-12">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">
          PilotGemma
        </h1>
        <p className="text-xl text-slate-300 max-w-2xl mx-auto">
          Offline RAG chatbot for CRJ-700/900 flight manuals. Ask anything, get page citations.
        </p>
      </header>

      <div className="flex-1 max-w-4xl mx-auto w-full flex gap-6">
        {/* Chat */}
        <div className="flex-1 bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 flex flex-col">
          <div className="flex-1 overflow-y-auto space-y-4 mb-8">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-2xl p-4 rounded-2xl ${msg.role === 'user' 
                  ? 'bg-gradient-to-r from-blue-500 to-purple-600' 
                  : 'bg-white/10 backdrop-blur-sm border border-white/20'
                }`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-white/20">
                      <p className="text-sm font-medium text-white/80 mb-2">Sources:</p>
                      <div className="flex flex-wrap gap-2">
                        {msg.citations.map((citation, j) => (
                          <button
                            key={j}
                            onClick={() => setSelectedCitation(citation)}
                            className="px-3 py-1 bg-white/20 hover:bg-white/30 rounded-full text-xs font-medium border border-white/30 transition-all"
                          >
                            Page {citation.page} ({Math.round(citation.confidence * 100)}%)
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="p-4 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 flex items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about any procedure, emergency, or limitation..."
                className="w-full pl-12 pr-4 py-4 bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl text-lg placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent transition-all"
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl border border-white/20 shadow-lg hover:shadow-xl transition-all flex items-center gap-2"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
        </div>

        {/* Quick Queries */}
        <div className="w-80 bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10 space-y-4 shrink-0">
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Quick Queries
          </h3>
          <div className="space-y-2 text-sm">
            <button className="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-all flex items-center gap-2">
              Engine fire checklist?
            </button>
            <button className="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-all flex items-center gap-2">
              QRH QR takeoff?
            </button>
            <button className="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-all flex items-center gap-2">
              Max crosswind?
            </button>
            <button className="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-all flex items-center gap-2">
              MEL item 34-10?
            </button>
          </div>
        </div>
      </div>

      {/* Citation Modal */}
      {selectedCitation && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4" onClick={() => setSelectedCitation(null)}>
          <div className="bg-white/90 backdrop-blur-xl rounded-3xl p-8 max-w-4xl max-h-[90vh] overflow-y-auto border border-white/20 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-900">
                Page {selectedCitation.page}
                <span className="ml-4 px-3 py-1 bg-green-500/90 text-white text-sm rounded-full font-medium">
                  {Math.round(selectedCitation.confidence * 100)}% confidence
                </span>
              </h2>
              <button
                onClick={() => setSelectedCitation(null)}
                className="p-2 hover:bg-slate-200 rounded-xl transition-all"
              >
                <AlertCircle className="h-5 w-5" />
              </button>
            </div>
            <div className="prose prose-slate max-w-none">
              <p className="whitespace-pre-wrap text-lg leading-relaxed bg-slate-100 p-6 rounded-2xl">
                {selectedCitation.snippet}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
