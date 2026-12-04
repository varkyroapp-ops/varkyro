import React, { useState } from 'react';
import { ArrowRight, BookOpen, Mail, Send, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';

interface HelpMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: Array<{ label: string; route: string }>;
}

export function HelpPanel() {
  const { navigate } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<HelpMessage[]>([]);

  const suggestedQuestions = [
    'I have a site with 400+ pages, how do I list all of them?',
    'How does domain ownership verification work?',
  ];

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: HelpMessage = {
      id: `m_${Date.now()}_u`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiFetch<{
        reply: string;
        actions?: Array<{ label: string; route: string }>;
      }>('/api/ai/help', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}_a`,
          role: 'assistant',
          text: res.reply,
          actions: res.actions,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}_err`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Unable to reach AI assistant right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {open && (
        <div
          role="dialog"
          aria-label="varkyro Help Panel"
          className="mb-3 w-[340px] sm:w-[370px] rounded-[22px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121419] shadow-xl overflow-hidden flex flex-col max-h-[78vh]"
        >
          {/* Pixel-art banner */}
          <div className="relative h-24 bg-[#0F1115] overflow-hidden shrink-0">
            <svg viewBox="0 0 360 96" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <rect width="360" height="96" fill="#0F1115" />
              {/* Geometric pixel mosaic grid */}
              <g fill="#10B981" fillOpacity="0.22">
                <rect x="16" y="16" width="12" height="12" />
                <rect x="40" y="28" width="12" height="12" />
                <rect x="76" y="16" width="12" height="12" />
                <rect x="124" y="52" width="12" height="12" />
                <rect x="220" y="16" width="12" height="12" />
                <rect x="268" y="40" width="12" height="12" />
                <rect x="304" y="16" width="12" height="12" />
                <rect x="328" y="52" width="12" height="12" />
              </g>
              <g fill="#FFFFFF" fillOpacity="0.12">
                <rect x="28" y="52" width="12" height="12" />
                <rect x="100" y="28" width="12" height="12" />
                <rect x="184" y="28" width="12" height="12" />
                <rect x="244" y="64" width="12" height="12" />
                <rect x="292" y="64" width="12" height="12" />
              </g>
              {/* Pixel V emblem center */}
              <rect x="156" y="24" width="8" height="8" fill="#FFFFFF" />
              <rect x="164" y="32" width="8" height="8" fill="#FFFFFF" />
              <rect x="172" y="40" width="8" height="8" fill="#10B981" />
              <rect x="180" y="32" width="8" height="8" fill="#10B981" />
              <rect x="188" y="24" width="8" height="8" fill="#10B981" />
            </svg>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close help panel"
              className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 overflow-y-auto space-y-4">
            <div>
              <h2 className="text-base font-display font-bold text-neutral-950 dark:text-white">
                How can we help?
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Ask about verification, pricing, or listing extra pages.
              </p>
            </div>

            {/* Chat conversation */}
            {messages.length > 0 && (
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 ml-6'
                        : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-800 dark:text-neutral-200 mr-4'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.actions && m.actions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.actions.map((act) => (
                          <button
                            key={act.route}
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              navigate(act.route);
                            }}
                            className="px-3 py-1 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-[11px] font-semibold hover:opacity-90"
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {loading && (
                  <div className="rounded-2xl px-3 py-2 text-xs bg-neutral-100 dark:bg-neutral-800/80 text-neutral-500 mr-4">
                    Thinking…
                  </div>
                )}
              </div>
            )}

            {/* Ask AI anything box */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(input);
              }}
              className="flex items-center gap-1.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-3 py-1.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask AI anything"
                aria-label="Ask AI anything"
                className="flex-1 bg-transparent text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send question"
                className="w-7 h-7 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 inline-flex items-center justify-center disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Suggested questions */}
            <div className="space-y-1.5">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuestion(q)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 text-left text-xs text-neutral-700 dark:text-neutral-200 transition-colors"
                >
                  <span>{q}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                </button>
              ))}
            </div>

            {/* Contact & Docs rows */}
            <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-1.5 text-xs">
              <a
                href="mailto:VARKYRO.app@gmail.com"
                className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white py-1"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>Contact: VARKYRO.app@gmail.com</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/connect');
                }}
                className="w-full flex items-center justify-between text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white py-1"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Browse the docs</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open AI support assistant"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold shadow-lg hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-emerald-500"
      >
        <Sparkles className="w-4 h-4" />
        <span>AI</span>
      </button>
    </div>
  );
}
