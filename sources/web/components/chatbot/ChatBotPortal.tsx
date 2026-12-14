// components/chatbot/ChatbotPortal.tsx
"use client";

import { useEffect, useState } from "react";
import { ChatbotWidget } from "@/components/chatbot/ChatBotWidget";

export default function ChatbotPortal() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    interface Controls {
      showChatbot: () => void;
      hideChatbot: () => void;
      toggleChatbot: () => void;
    }

    const controls: Controls = {
      showChatbot: () => setVisible(true),
      hideChatbot: () => setVisible(false),
      toggleChatbot: () => setVisible((v) => !v),
    };

    const w = window as typeof window & Controls;
    w.showChatbot = controls.showChatbot;
    w.hideChatbot = controls.hideChatbot;
    w.toggleChatbot = controls.toggleChatbot;

    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.info(
        "Chatbot console commands: showChatbot(), hideChatbot(), toggleChatbot()",
      );
    }
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "o") {
        setVisible((v) => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("chatbot-visible");
    if (stored === "1") setVisible(true);
  }, []);

  useEffect(() => {
    localStorage.setItem("chatbot-visible", visible ? "1" : "0");
  }, [visible]);

  if (!visible) return null;
  return <ChatbotWidget />;
}
