// components/chatbot/ChatbotWidget.tsx
"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FaPaperPlane } from "react-icons/fa";
import { useAuth } from "@/components/auth/AuthProvider";
import Button from "@/design-system/ui/Button";
import { ModalCloseButton } from "@/components/ui/AnimatedModal";
import ChatBlocks from "@/components/chatbot/ChatBlocks";
import { askMeloya, type ChatBlock } from "@/lib/chat";

const SUGGESTIONS = [
  "Hva skjer i helga?",
  "Når går neste ferge fra Meløysund?",
  "Hvor kan jeg kjøpe mat?",
  "Hvor kan jeg overnatte?",
  "Hva er nytt på øya?",
];

type Msg = { id: number; role: "user" | "assistant"; text: string; blocks?: ChatBlock[]; error?: boolean };

const serif = { fontFamily: '"Redaction", Georgia, serif' } as const;

/** Øyvind, the island guide. The same assistant as in the app: answers come from events, places, news, local info and the ferry. */
export const ChatbotWidget: React.FC<{ initialPosition?: string }> = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const counter = useRef(0);
  const nextId = () => ++counter.current;

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, busy, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const ask = useCallback(async (history: Msg[]) => {
    setBusy(true);
    try {
      const reply = await askMeloya(history.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.text })));
      setMessages((m) => [...m, { id: nextId(), role: "assistant", text: reply.text, blocks: reply.blocks }]);
    } catch (e) {
      setMessages((m) => [...m, { id: nextId(), role: "assistant", text: e instanceof Error ? e.message : "Noe gikk galt.", error: true }]);
    } finally {
      setBusy(false);
    }
  }, []);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    setInput("");
    const history = [...messages.filter((m) => !m.error), { id: nextId(), role: "user" as const, text }];
    setMessages(history);
    await ask(history);
  };

  const retry = () => {
    if (busy) return;
    const history = messages.filter((m) => !m.error);
    setMessages(history);
    void ask(history);
  };

  const empty = messages.length === 0;

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Spør Øyvind"
          className="fixed bottom-4 right-4 z-50 hidden h-16 w-16 items-center justify-center rounded-full bg-[#0e6b63] shadow-lg shadow-[#0b2b29]/25 transition-colors hover:bg-[#0b5a53] md:flex dark:bg-[#4a9c8e] dark:hover:bg-[#5aaa9c]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/oyvind-white.svg" alt="" className="h-auto w-11" />
        </button>
      )}

      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Øyvind"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#f5f6f2] text-neutral-900 dark:bg-[#091e1d] dark:text-white md:inset-auto md:bottom-4 md:right-4 md:h-[min(720px,calc(100vh-2rem))] md:w-[440px] md:rounded-[28px] md:shadow-2xl md:ring-1 md:ring-black/5 dark:md:ring-white/10"
          >
            <header className="flex items-center justify-between px-5 pb-1 pt-4">
              <h2 className="text-3xl leading-none" style={{ ...serif, fontWeight: 700 }}>
                Øyvind
              </h2>
              <ModalCloseButton onClick={() => setOpen(false)} className="-mr-2" />
            </header>

            <div ref={scroller} className="flex-1 space-y-5 overflow-y-auto px-5 pb-4 pt-2">
              {empty ? (
                <div className="flex flex-col items-start gap-3.5 pt-6">
                  <p className="text-[40px] leading-[1.05]" style={{ ...serif, fontWeight: 700 }}>
                    Hva lurer du på?
                  </p>
                  <p className="text-base leading-relaxed text-[#5e726e] dark:text-neutral-400">
                    Jeg heter Øyvind, og jeg svarer ut fra arrangementer, steder, nyheter og lokalinfo på Meløya, og ferga i sanntid.
                  </p>
                  {user ? (
                    <div className="mt-2 flex flex-wrap gap-2.5">
                      {SUGGESTIONS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => void send(s)}
                          className="rounded-full border border-[#dde5de] bg-white px-4 py-2.5 text-left text-[15px] font-semibold text-[#0e6b63] transition hover:border-[#0e6b63] dark:border-white/10 dark:bg-[#0f2f2d] dark:text-[#7cc4b6]"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <Button href="/login" onClick={() => setOpen(false)} className="mt-2">
                      Logg inn for å snakke med Øyvind
                    </Button>
                  )}
                </div>
              ) : (
                messages.map((m, i) =>
                  m.role === "user" ? (
                    <div key={m.id} className="flex justify-end">
                      <p className="max-w-[84%] whitespace-pre-wrap break-words rounded-[22px] rounded-br-lg bg-[#0e6b63] px-4 py-2.5 text-[17px] leading-snug text-white dark:bg-[#4a9c8e] dark:text-[#091e1d]">
                        {m.text}
                      </p>
                    </div>
                  ) : (
                    <div key={m.id} className="space-y-4">
                      <p
                        className={m.error ? "text-base leading-snug text-[#5e726e] dark:text-neutral-400" : "text-2xl leading-[1.3]"}
                        style={m.error ? undefined : serif}
                      >
                        {m.text}
                      </p>
                      {m.blocks && m.blocks.length > 0 && <ChatBlocks blocks={m.blocks} onNavigate={() => setOpen(false)} />}
                      {m.error && i === messages.length - 1 && !busy && (
                        <Button variant="secondary" size="sm" onClick={retry}>
                          Prøv igjen
                        </Button>
                      )}
                    </div>
                  ),
                )
              )}

              {busy && (
                <div className="flex items-center gap-1.5 py-1 text-[#5e726e] dark:text-neutral-400" aria-live="polite">
                  <span className="sr-only">Øyvind tenker</span>
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-[#0e6b63] dark:bg-[#4a9c8e]" style={{ animationDelay: `${d * 0.15}s` }} />
                  ))}
                </div>
              )}
            </div>

            {user && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(input);
                }}
                className="flex items-center gap-2.5 px-4 pb-4 pt-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Spør Øyvind …"
                  aria-label="Spørsmål til Øyvind"
                  disabled={busy}
                  maxLength={1000}
                  className="min-w-0 flex-1 rounded-full border-0 bg-[#e6eae4] px-5 py-3 text-base text-neutral-900 placeholder:text-[#5e726e] focus:outline-none focus:ring-2 focus:ring-[#0e6b63] dark:bg-[#0f2f2d] dark:text-white dark:placeholder:text-neutral-400"
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  aria-label="Send"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#0e6b63] text-white transition-colors hover:bg-[#0b5a53] disabled:opacity-40 dark:bg-[#4a9c8e] dark:text-[#091e1d]"
                >
                  <FaPaperPlane className="h-4 w-4" aria-hidden />
                </button>
              </form>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
};
