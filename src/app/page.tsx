"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, Send, BookOpen, Loader2, AlertCircle, Download, X } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import type { Citation, Message } from '@/lib/types';

// PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [selectedPage, setSelectedPage] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(scrollToBottom, [messages, scrollToBottom]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: Message = { role: 'user' as const, content: input };
    setMessages(prev => [...prev, userMsg]);
    const query = input;
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });

      if (!res.ok) throw new Error(await res.text());

      const data = await res.json();
      const assistantMsg: Message = {
        role: 'assistant' as const,
        content: data.response || 'No response generated.',
        citations: data.citations || [],
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        role: 'assistant' as const,
        content: `Error: ${(error as Error).message}`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-900/30 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 bg-white/5 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-200 bg-clip-text text-transparent">
                  PilotGemma
                </h1>
                <p className="text-sm text-slate-400">Flight Manual Assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span>Offline</span>
              <Download className="w-4 h-4" />
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-12 h-screen flex flex-col">
        <div className="flex-1 flex gap-8">
          {/* Chat */}
          <section className="flex-1 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 flex flex-col shadow-2xl">
            {/* Messages */}
            <div className="flex-1 p-8 overflow-y-auto space-y-6">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center text-slate-400">
                  <BookOpen className="w-24 h-24 mb-4 opacity-50" />
                  <h2 className="text-2xl font-semibold mb-2">Ready for takeoff</h2>
                  <p>Ask about any procedure, emergency, or limitation</p>
                  <div className="mt-8 grid grid-cols-2 gap-4 max-w-md">
                    <button className="p-4 rounded-xl bg-white/10 hover:bg-white/20 transition-all flex flex-col items-center gap-2">
                      <span className="text-lg font-semibold">Engine Fire?</span>
                      <span className="text-sm opacity-75">QRH checklist</span>
                    </button>
                    <button className="p-4 rounded-xl bg-white/10 hover:bg-white/20 transition-all flex flex-col items-center gap-2">
                      <span className="text-lg font-semibold">Max X-Wind</span>
                      <span className="text-sm opacity-75">Limitations</span>
                    </button>
                  </div>
                </div>
              ) : (
                messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-3xl p-6 rounded-3xl shadow-xl ${msg.role === 'user' 
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white' 
                      : 'bg-white/10 backdrop-blur-xl border border-white/20 text-white'
                    }`}>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      
                      {msg.citations?.length ? (
                        <div className="mt-6 pt-6 border-t border-white/20">
                          <h4 className="font-semibold mb-4 flex items-center gap-2">
                            <BookOpen className="w-5 h-5" />
                            Sources ({msg.citations.length})
                          </h4>
                          <div className="flex flex-wrap gap-3">
                            {msg.citations.map((citation, j) => (
                              <button
                                key={j}
                                onClick={() => setSelectedCitation(citation)}
                                className="group bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full text-sm font-medium border border-white/30 transition-all flex items-center gap-2 shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
                              >
                                <span className="font-mono">P{citation.page}</span>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                  citation.confidence > 0.8 ? 'bg-emerald-500/90' :
                                  citation.confidence > 0.6 ? 'bg-amber-500/90' : 'bg-orange-500/90'
                                }`}>
                                  {Math.round(citation.confidence * 100)}%
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-3 p-6 bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 shadow-xl">
                    <div className="w-8 h-8 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                    <span className="font-medium">Searching manuals...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="p-8 border-t border-white/10 bg-white/5 backdrop-blur-xl rounded-b-3xl">
              <div className="max-w-4xl mx-auto flex gap-4 items-end">
                <div className="flex-1 relative">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Engine fire checklist? Max crosswind? QRH takeoff?"
                    className="w-full px-20 py-6 bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl text-lg placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-white/20 focus:border-transparent transition-all resize-none"
                    disabled={loading}
                    rows={1}
                  />
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400 pointer-events-none" />
                </div>
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="w-16 h-16 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-3xl border-4 border-white/20 shadow-2xl hover:shadow-3xl transition-all flex items-center justify-center group hover:scale-110 active:scale-105"
                >
                  <Send className={`w-7 h-7 transition-transform group-hover:translate-y-0.5 ${loading ? 'animate-pulse' : ''}`} />
                </button>
              </div>
            </form>
          </section>

          {/* Quick Actions */}
          <aside className="w-80 bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-2xl shrink-0 space-y-6">
            <div>
              <h3 className="font-bold text-lg mb-6 flex items-center gap-3 text-white">
                <BookOpen className="w-7 h-7" />
                Quick Queries
              </h3>
              <div className="space-y-3">
                {[
                  'Engine fire checklist?',
                  'QRH QR takeoff config?',
                  'Max crosswind landing?',
                  'MEL 34-10 singlepack?',
                  'Alternate minimums Cat I?',
                  'Bleed air fire test?'
                ].map((query, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setInput(query);
                      handleSubmit({ preventDefault: vi.fn() } as any);
                    }}
                    disabled={loading}
                    className="w-full p-4 rounded-2xl bg-white/10 hover:bg-white/20 disabled:opacity-50 transition-all flex items-center gap-3 text-left group hover:shadow-xl"
                  >
                    <div className="w-2 h-2 bg-emerald-400 rounded-full group-hover:animate-ping" />
                    <span>{query}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-white">
                📊 Status
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span>Model</span>
                  <span className="font-mono text-emerald-400">Gemma4</span>
                </div>
                <div className="flex justify-between">
                  <span>Embeddings</span>
                  <span className="font-mono text-emerald-400">MiniLM-L6-v2</span>
                </div>
                <div className="flex justify-between">
                  <span>Vector DB</span>
                  <span className="font-mono text-emerald-400">Chroma SQLite</span>
                </div>
                <div className="flex justify-between">
                  <span>Status</span>
                  <span className="px-3 py-1 bg-emerald-500/90 text-white text-xs rounded-full font-semibold">
                    🟢 Offline Ready
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Citation Modal */}
        {selectedCitation && (
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedCitation(null)}
          >
            <div 
              className="bg-white rounded-3xl shadow-2xl max-w-6xl max-h-[90vh] overflow-hidden border border-white/20 w-full"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-8 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-3 h-12 bg-gradient-to-b from-emerald-500 to-teal-600 rounded-xl shadow-lg" />
                    <div>
                      <h2 className="text-3xl font-bold text-slate-900">Page {selectedCitation.page}</h2>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          selectedCitation.confidence > 0.8 ? 'bg-emerald-100 text-emerald-800' :
                          selectedCitation.confidence > 0.6 ? 'bg-amber-100 text-amber-800' : 'bg-orange-100 text-orange-800'
                        }`}>
                          {Math.round(selectedCitation.confidence * 100)}% Match
                        </span>
                        <span className="text-sm text-slate-500">Confidence</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedCitation(null)}
                    className="p-3 rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-8 max-h-[70vh] overflow-y-auto">
                <div className="prose prose-lg max-w-none bg-slate-50 p-8 rounded-3xl border border-slate-200">
                  <pre className="whitespace-pre-wrap text-lg leading-relaxed font-mono bg-white p-6 rounded-2xl shadow-inner">
{selectedCitation.snippet}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
