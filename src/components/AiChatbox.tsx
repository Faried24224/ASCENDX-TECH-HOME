import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { GADGETS, GadgetProduct } from '../data/mockups';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  streaming?: boolean;
}

interface AiChatboxProps {
  onQuickView: (product: GadgetProduct) => void;
}

const STARTER_PROMPTS = [
  'Best flagship phone under ₦1.5M',
  'iPhone 16 Pro Max vs Galaxy S25 Ultra',
  'Recommend a pro gaming setup',
  'Delivery & payment options from Kano',
];

function findMentionedProducts(text: string): GadgetProduct[] {
  const lower = text.toLowerCase();
  const matches: GadgetProduct[] = [];
  for (const g of GADGETS) {
    if (lower.includes(g.name.toLowerCase())) {
      matches.push(g);
    }
    if (matches.length >= 2) break;
  }
  return matches;
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderSafeMessage(text: string): React.ReactNode {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyBase: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`list-${keyBase}`} className="my-1.5 pl-4 space-y-1 list-disc marker:text-[#00F0FF]">
        {listItems.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineBold(item)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (/^[-*•]\s+/.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*•]\s+/, ''));
    } else {
      flushList(idx);
      if (trimmed) {
        blocks.push(
          <p key={`p-${idx}`} className={blocks.length > 0 ? 'mt-1.5 leading-relaxed' : 'leading-relaxed'}>
            {renderInlineBold(trimmed)}
          </p>
        );
      }
    }
  });
  flushList(lines.length);
  return blocks;
}

export const AiChatbox: React.FC<AiChatboxProps> = ({ onQuickView }) => {
  const { ngnRate, formatNaira } = useCurrency();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, messages]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const canSend = input.trim().length > 0 && !busy;

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim().slice(0, 1200);
    if (!text || busy) return;

    setError(null);
    setInput('');
    setBusy(true);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const placeholder: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      text: '',
      streaming: true,
    };

    const nextHistory = [...messages, userMsg];
    setMessages([...nextHistory, placeholder]);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          ngnRate,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      if (!response.ok) {
        let serverError =
          response.status === 404
            ? 'Chat API route (/api/chat) was not found on this deployment. Make sure api/chat.ts and vercel.json are pushed and deployed.'
            : response.status >= 500
              ? `Chat server error (${response.status}). Check your Vercel Function logs and make sure GEMINI_API_KEY1 or GEMINI_API_KEY is set.`
              : `Request failed (${response.status}).`;
        try {
          const data = await response.json();
          if (typeof data?.error === 'string' && data.error.trim()) {
            serverError = data.error;
          }
        } catch {
          // keep friendly fallback message for HTML/text error responses
        }
        throw new Error(serverError);
      }

      if (!response.body) {
        throw new Error('No response stream received from server.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      const handleFrame = (frame: string) => {
        const line = frame
          .split(/\r?\n/)
          .find((l) => l.startsWith('data:'));
        if (!line) return;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) return;

        const event = JSON.parse(jsonStr) as {
          type?: string;
          text?: string;
          error?: string;
        };

        if (event.type === 'delta' && event.text) {
          accumulated += event.text;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, text: accumulated, streaming: true } : m
            )
          );
        } else if (event.type === 'error') {
          throw new Error(event.error || 'Assistant encountered an error.');
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          handleFrame(frame);
        }
      }

      if (buffer.trim()) {
        handleFrame(buffer);
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                text: accumulated || 'I could not generate a reply for that request. Please try again.',
                streaming: false,
              }
            : m
        )
      );
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'Unable to connect to the assistant.';
      setError(msg);
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setBusy(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const launcherStyle = useMemo(
    () =>
      'fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#0C0F1D] border border-[#00F0FF]/55 text-white font-semibold text-[13.5px] shadow-[0_14px_40px_-10px_rgba(0,240,255,0.55)] hover:border-[#00F0FF] hover:-translate-y-0.5 transition-all cursor-pointer',
    []
  );

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AscendX+ AI shopping chatbox"
          className={launcherStyle}
        >
          <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#00F0FF] via-[#8B5CF6] to-[#FF2E93] flex items-center justify-center text-[#05070D]">
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="pr-0.5">Ask AI</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="AscendX+ AI Shopping Assistant"
          className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 w-[calc(100vw-24px)] sm:w-[404px] h-[min(610px,82vh)] rounded-3xl border border-[#00F0FF]/35 bg-[#0A0D1B] shadow-[0_24px_80px_-18px_rgba(0,240,255,0.42)] flex flex-col overflow-hidden"
        >
          {/* Chat Header */}
          <div className="px-4 py-3.5 border-b border-white/10 bg-[#070914] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#00F0FF] via-[#8B5CF6] to-[#FF2E93] flex items-center justify-center text-[#05070D] shrink-0">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[14.5px] font-bold text-white leading-tight truncate">
                  AscendX+ Assistant
                </h2>
                <p className="text-[11px] text-[#00F0FF] font-medium truncate">
                  70 devices · Grounded store facts
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Clear conversation"
                  title="Clear chat"
                  className="p-2 rounded-lg text-[#98A6C7] hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI chatbox"
                className="p-2 rounded-lg text-[#98A6C7] hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 text-[13.5px]">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-white/10 bg-[#10152B] p-4 text-[#D8E2F8]">
                  <p className="font-semibold text-white mb-1">
                    Welcome to AscendX+ Tech Home
                  </p>
                  <p className="text-[13px] leading-relaxed text-[#A6B2CF]">
                    Ask me to recommend phones, laptops, gaming gear, or audio by budget in Naira,
                    compare official specs, or check delivery from our Kano showroom.
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7D8AAD] mb-2">
                    Quick prompts
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        className="text-left px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0D1122] text-[12.5px] font-medium text-[#D8E2F8] hover:border-[#00F0FF]/55 hover:text-[#00F0FF] transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const mentioned =
                  !isUser && !msg.streaming && msg.text ? findMentionedProducts(msg.text) : [];

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${
                        isUser
                          ? 'bg-[#00F0FF] text-[#05070D] font-medium rounded-br-sm'
                          : 'bg-[#10152B] border border-white/10 text-[#E5ECFC] rounded-bl-sm'
                      }`}
                    >
                      {isUser ? (
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      ) : msg.text ? (
                        <div className="text-[13px]">{renderSafeMessage(msg.text)}</div>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5 text-[12.5px] text-[#A6B2CF]"
                          aria-label="Assistant is typing"
                        >
                          <span className="inline-flex gap-1" aria-hidden="true">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#00F0FF] animate-bounce [animation-delay:-0.2s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6] animate-bounce [animation-delay:-0.1s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#FF2E93] animate-bounce" />
                          </span>
                          <span>Checking store facts...</span>
                        </span>
                      )}
                    </div>

                    {mentioned.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                        {mentioned.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onQuickView(item)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#070914] border border-[#00F0FF]/35 text-[11.5px] font-semibold text-[#E6FAFF] hover:border-[#00F0FF] hover:text-[#00F0FF] transition-colors cursor-pointer"
                          >
                            <Box className="w-3 h-3 text-[#00F0FF]" aria-hidden="true" />
                            <span>{item.name}</span>
                            <span className="font-mono text-[#98A6C7]">
                              {formatNaira(item.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {error && (
              <div className="rounded-xl border border-[#FF2E93]/40 bg-[#FF2E93]/10 p-3 flex items-start gap-2 text-[12.5px] text-[#FFD3E8]">
                <ShieldAlert className="w-4 h-4 text-[#FF2E93] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 border-t border-white/10 bg-[#070914] shrink-0"
          >
            <div className="flex items-end gap-2">
              <label className="flex-1 min-w-0">
                <span className="sr-only">Ask AscendX+ AI Assistant</span>
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  maxLength={1200}
                  placeholder="Ask about specs, Naira prices, or delivery..."
                  className="w-full resize-none rounded-xl bg-[#0D1122] border border-white/12 px-3.5 py-2.5 text-[13px] text-white placeholder-[#6D7A9C] max-h-[104px] min-h-[42px]"
                />
              </label>
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send message"
                className="w-10 h-10 rounded-xl bg-[#00F0FF] text-[#05070D] flex items-center justify-center hover:bg-[#52F5FF] disabled:opacity-40 transition-colors shrink-0 cursor-pointer neon-glow-btn"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {input.length >= 1000 && (
              <p className="mt-1.5 text-right text-[11px] font-mono tabular-nums text-[#98A6C7]">
                {input.length} / 1200
              </p>
            )}
          </form>
        </section>
      )}
    </>
  );
};
