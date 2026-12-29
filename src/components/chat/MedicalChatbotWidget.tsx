"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Check,
  Copy,
  HelpCircle,
  MessageSquarePlus,
  Minus,
  Pill,
  ScanLine,
  Send,
  ShieldAlert,
  Stethoscope,
  X,
} from "lucide-react";
import { saveWorkspaceHistoryItem } from "@/lib/history/localHistory";
import { useApp } from "@/context/AppContext";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
}

function currentTimeLabel(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi there! I am Prescription AI Bot. Ask me what any medicine is used for, share a symptom, or ask for a cheaper generic formula. (Replies are in simple English — ask if you want Roman Urdu!)",
  time: "Now",
};

const SIDE_MENU_ITEMS: Array<{
  label: string;
  prompt: string;
  instantReply: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    label: "Medicine Uses",
    prompt: "What are Panadol and Augmentin used for?",
    instantReply:
      "• Panadol (Paracetamol): Relieves fever, headache, and mild-to-moderate pain.\n• Augmentin (Amoxicillin + Clavulanic Acid): An antibiotic for bacterial infections (only take when prescribed by a doctor).\nConfirm dosage and suitability with your doctor or pharmacist.",
    icon: Pill,
  },
  {
    label: "Symptoms Help",
    prompt: "I have a fever and headache. What can help?",
    instantReply:
      "For mild fever and headache:\n• Rest, drink plenty of water/fluids, and use a cool compress on your forehead.\n• Common OTC option: Paracetamol (e.g. Panadol) if safe for you.\n• See a doctor if fever is high, lasts over 2–3 days, or comes with severe symptoms.",
    icon: Stethoscope,
  },
  {
    label: "Generic Finder",
    prompt: "What is the generic formula and cheaper option for Lyrica?",
    instantReply:
      "• Brand Medicine: Lyrica\n• Generic Formula: Pregabalin\n• Cheaper Option: Ask your pharmacist for a lower-cost generic Pregabalin brand in your prescribed strength.\nAlways confirm with your doctor or pharmacist before switching.",
    icon: HelpCircle,
  },
  {
    label: "85% Safety Rule",
    prompt: "How does the 85% clarity safety rule work?",
    instantReply:
      "85% Clarity Safety Guard:\n• If handwriting clarity is below 85%, our app never guesses or prescribes.\n• That medicine line is clearly flagged with a safety warning.\n• Always confirm unclear entries with your doctor or pharmacist.",
    icon: ShieldAlert,
  },
  {
    label: "Scan Tips",
    prompt: "How can I take a clear prescription photo?",
    instantReply:
      "Clear Prescription Scan Tips:\n• Place the prescription flat in bright, even light.\n• Keep the camera steady so text is sharp and readable.\n• Upload a JPG or PNG image (under 10 MB).",
    icon: ScanLine,
  },
];

const BOTTOM_CHIPS: Array<{
  label: string;
  prompt: string;
  instantReply: string;
}> = [
  {
    label: "Panadol uses",
    prompt: "What is Panadol used for?",
    instantReply:
      "Panadol (Paracetamol) is commonly used to reduce fever and relieve headache, toothache, and body aches.\nCheck the label for safe dosing and consult a doctor or pharmacist if pain or fever continues.",
  },
  {
    label: "Fever & headache",
    prompt: "What helps with fever and headache?",
    instantReply:
      "Rest, stay hydrated, and consider Paracetamol (Panadol) if appropriate for you.\nConsult a doctor if fever stays high, lasts more than 2–3 days, or you feel very unwell.",
  },
  {
    label: "Acidity relief",
    prompt: "What helps with stomach acidity?",
    instantReply:
      "For mild acidity, avoid spicy/oily meals, eat smaller portions, and don't lie down right after eating.\nCommon OTC options include antacids or Omeprazole (consult a doctor or pharmacist first).",
  },
  {
    label: "Generic for Lyrica",
    prompt: "What is the generic formula for Lyrica?",
    instantReply:
      "The generic formula for Lyrica is Pregabalin.\nYou can ask your pharmacist for a lower-cost brand with the exact same formula and strength.\nAlways confirm with your doctor before switching.",
  },
];

function PrescriptionLogoBadge({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const boxCls =
    size === "sm"
      ? "h-7 w-7 rounded-lg"
      : size === "lg"
      ? "h-10 w-10 rounded-xl"
      : "h-9 w-9 rounded-xl";
  const iconCls = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B] shadow-[0_0_16px_rgba(32,191,213,0.45)] ${boxCls}`}
    >
      <Activity className={`${iconCls} stroke-[2.5]`} />
    </div>
  );
}

export function MedicalChatbotWidget() {
  const { authUser } = useApp();
  const userId = authUser?.id ?? null;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(1);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, sending]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleInstantAppReply = (question: string, answer: string) => {
    setError(null);
    const now = currentTimeLabel();
    const userMsg: ChatMessage = {
      id: `u-${nextIdRef.current++}`,
      role: "user",
      content: question,
      time: now,
    };
    const botMsg: ChatMessage = {
      id: `a-${nextIdRef.current++}`,
      role: "assistant",
      content: answer,
      time: now,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    saveWorkspaceHistoryItem(
      {
        kind: "chat",
        title: question.length > 40 ? `${question.slice(0, 40)}…` : question,
        query: question,
        summary: answer,
      },
      userId
    );
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    setError(null);
    const now = currentTimeLabel();
    const userMsg: ChatMessage = {
      id: `u-${nextIdRef.current++}`,
      role: "user",
      content: text,
      time: now,
    };

    const replyId = `a-${nextIdRef.current++}`;
    const placeholderReply: ChatMessage = {
      id: replyId,
      role: "assistant",
      content: "",
      time: now,
    };

    const historyForApi = [...messages, userMsg]
      .filter((m) => m.id !== "welcome")
      .slice(-4)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, userMsg, placeholderReply]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: historyForApi }),
      });

      const json = await res.json();
      if (!res.ok || !json.reply) {
        setMessages((prev) => prev.filter((m) => m.id !== replyId));
        setError(String(json.error || "Could not get a response right now."));
        return;
      }

      const trimmed = String(json.reply).trim();
      setMessages((prev) =>
        prev.map((m) => (m.id === replyId ? { ...m, content: trimmed } : m))
      );

      saveWorkspaceHistoryItem(
        {
          kind: "chat",
          title: text.length > 40 ? `${text.slice(0, 40)}…` : text,
          query: text,
          summary: trimmed,
        },
        userId
      );
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== replyId));
      setError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const resetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setError(null);
    setInput("");
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            transition={{ duration: 0.22 }}
            className="mb-3 flex items-end gap-0"
          >
            {/* LEFT DOCTOR DOCK PANEL — solid opaque backdrop so NO text from page behind ever peeks through! */}
            <div className="relative hidden w-[205px] flex-col md:flex">
              <div className="pointer-events-none relative z-20 -mb-5 flex flex-col items-center">
                <div className="overflow-hidden rounded-t-3xl border border-b-0 border-[#20BFD5]/55 bg-[#080E1B] shadow-[0_-6px_26px_rgba(32,191,213,0.28)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/doctor-bot.jpg"
                    alt="Prescription AI Doctor"
                    className="block h-36 w-36 object-cover object-top"
                  />
                </div>
              </div>

              <div className="relative z-10 rounded-l-3xl border border-r-0 border-[#20BFD5]/55 bg-[#091221] px-3 pb-4 pt-8 shadow-[-10px_0_32px_-8px_rgba(32,191,213,0.38),0_20px_48px_-14px_rgba(0,0,0,0.9)]">
                <div className="space-y-2">
                  {SIDE_MENU_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          if (item.instantReply) {
                            handleInstantAppReply(item.prompt, item.instantReply);
                          } else {
                            void sendMessage(item.prompt);
                          }
                        }}
                        className="flex w-full items-center gap-2.5 rounded-full border border-[#24364D] bg-[#122238]/90 px-3 py-2 text-left text-[11px] font-semibold text-[#F1F5FA] shadow-sm transition hover:border-[#20BFD5]/70 hover:bg-[#172B47] hover:shadow-[0_0_16px_rgba(32,191,213,0.28)]"
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0 text-[#20BFD5]" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3.5 text-center text-[10px] font-semibold italic text-[#20BFD5]">
                  Your AI Health Partner!
                </p>
              </div>
            </div>

            {/* RIGHT MAIN CHAT WINDOW */}
            <div className="flex h-[515px] max-h-[76vh] w-[calc(100vw-2.5rem)] max-w-[400px] flex-col overflow-hidden rounded-3xl border border-[#20BFD5]/65 bg-gradient-to-b from-[#0D1628]/98 via-[#0A1324]/98 to-[#080E1B]/98 shadow-[0_0_40px_-6px_rgba(32,191,213,0.45),0_24px_56px_-16px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
              <div className="flex items-center justify-between border-b border-[#20BFD5]/25 bg-gradient-to-r from-[#122238] via-[#0F1D32] to-[#0D1628] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <PrescriptionLogoBadge size="md" />
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0D1628] bg-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold tracking-tight text-[#F1F5FA]">
                      Prescription <span className="text-[#20BFD5]">AI</span> Bot
                    </p>
                    <p className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Online
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={resetChat}
                    title="New chat"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#24364D] bg-[#0D1628] text-[#A7B5C9] transition hover:border-[#20BFD5]/60 hover:text-[#20BFD5]"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    title="Minimize"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#24364D] bg-[#0D1628] text-[#A7B5C9] transition hover:border-[#20BFD5]/60 hover:text-[#F1F5FA]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close Prescription AI Bot"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#24364D] bg-[#0D1628] text-[#A7B5C9] transition hover:border-red-400/60 hover:text-red-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-4">
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const isTypingPlaceholder = !isUser && !msg.content && sending;

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isUser && <PrescriptionLogoBadge size="sm" />}
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-md ${
                          isUser
                            ? "rounded-br-sm bg-gradient-to-br from-[#20BFD5] to-[#398BFF] font-medium text-[#080E1B]"
                            : "rounded-bl-sm border border-[#24364D] bg-[#122238] text-[#F1F5FA]"
                        }`}
                      >
                        {isTypingPlaceholder ? (
                          <div className="flex items-center gap-1 py-1">
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#20BFD5] [animation-delay:-0.2s]" />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#20BFD5] [animation-delay:-0.1s]" />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#20BFD5]" />
                          </div>
                        ) : (
                          <>
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                            {!isUser && (
                              <div className="mt-1.5 flex items-center justify-end gap-2 text-[10px] text-[#A7B5C9]/80">
                                <span>{msg.time}</span>
                                <button
                                  type="button"
                                  onClick={() => void handleCopy(msg.id, msg.content)}
                                  title="Copy reply"
                                  className="hover:text-[#20BFD5]"
                                >
                                  {copiedId === msg.id ? (
                                    <Check className="h-3 w-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}

                {error && (
                  <p className="rounded-xl border border-red-500/35 bg-red-950/40 px-3 py-2 text-[11px] text-red-200">
                    {error}
                  </p>
                )}

                <div ref={endRef} />
              </div>

              <div className="flex gap-1.5 overflow-x-auto border-t border-[#24364D]/60 px-3 py-2 [scrollbar-width:none]">
                {BOTTOM_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    disabled={sending}
                    onClick={() =>
                      handleInstantAppReply(chip.prompt, chip.instantReply)
                    }
                    className="shrink-0 rounded-full border border-[#24364D] bg-[#122238] px-3 py-1 text-[10px] font-semibold text-[#A7B5C9] transition hover:border-[#20BFD5]/65 hover:text-[#F1F5FA] disabled:opacity-50"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(input);
                }}
                className="bg-[#0B1424] px-3 pb-3 pt-1"
              >
                <div className="flex items-center gap-2 rounded-full border border-[#20BFD5]/40 bg-[#080E1B] px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] focus-within:border-[#20BFD5] focus-within:shadow-[0_0_20px_rgba(32,191,213,0.28)]">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask me anything..."
                    className="flex-1 bg-transparent py-1 text-xs text-[#F1F5FA] placeholder-[#A7B5C9]/55 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || sending}
                    aria-label="Send message"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B] shadow-[0_0_14px_rgba(32,191,213,0.45)] transition hover:brightness-110 disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-Right Floating Launcher with exact Prescription AI Logo & Name */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.05, y: -2 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((v) => !v)}
        aria-label="Open Prescription AI Bot"
        className={`relative flex items-center gap-2.5 rounded-full border border-[#20BFD5]/65 bg-gradient-to-br from-[#13243C] via-[#0F1E34] to-[#091221] text-[#F1F5FA] shadow-[0_0_28px_rgba(32,191,213,0.5),0_12px_28px_-8px_rgba(0,0,0,0.85)] backdrop-blur-xl transition ${
          open ? "h-13 w-13 justify-center p-0" : "h-14 pl-2.5 pr-4"
        }`}
      >
        {open ? (
          <X className="h-5 w-5 text-[#20BFD5]" />
        ) : (
          <>
            <div className="relative">
              <PrescriptionLogoBadge size="md" />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full border-2 border-[#0D1628] bg-emerald-400" />
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-extrabold leading-tight text-[#F1F5FA]">
                Prescription <span className="text-[#20BFD5]">AI</span> Bot
              </p>
              <p className="text-[10px] font-medium text-emerald-400">Online</p>
            </div>
          </>
        )}
      </motion.button>
    </div>
  );
}
