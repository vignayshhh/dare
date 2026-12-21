"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  MessageCircleQuestion,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import {
  DARREN_CONVERSATION_ID,
  type DarrenChatMessage,
  type DarrenUserContext,
} from "@/lib/darren";
import { generateLocalDarrenReply } from "@/lib/darrenLocalBrain";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useMessagingStore } from "@/stores/useMessagingStore";
import "./darren-chat.css";

function createMessageId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function storageKey(userId: string): string {
  return `darren_chat:${userId}:${DARREN_CONVERSATION_ID}`;
}

function openedKey(userId: string): string {
  return `darren_opened:${userId}:${localDateKey()}`;
}

function sanitizeStoredMessages(value: string | null): DarrenChatMessage[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (message) =>
        message &&
        (message.from === "user" || message.from === "darren") &&
        typeof message.text === "string" &&
        typeof message.createdAt === "string",
    );
  } catch {
    return [];
  }
}

function getSamplePrompts(context: DarrenUserContext | null): string[] {
  const friend = context?.friend_most_interacted || context?.friends_list[0];
  const samples = [
    "I'm bored. Start something.",
    "Should I text them?",
    "Say something weird about tonight.",
    "Judge my energy right now.",
  ];

  if (context?.dark_hours_active) samples.unshift("Dark Hours report.");
  if (context?.daily_challenge_match) {
    samples.unshift(`What should I ask ${context.daily_challenge_match}?`);
  }
  if (friend) {
    samples.push(`What should I say to ${friend}?`);
    samples.push(`I think ${friend} is acting different.`);
  }
  if (!context?.darren_pardon_used_this_week)
    samples.push("Can you pardon me?");

  return [...new Set(samples)].slice(0, 8);
}

function getDarrenAvatarSrc(context: DarrenUserContext | null): string {
  return "/avatars/darren-soft-menace.svg";
}

export function DarrenChatScreen({ onBack }: { onBack?: () => void }) {
  const { user } = useAuthStore();
  const conversations = useMessagingStore((state) => state.conversations);
  const [messages, setMessages] = useState<DarrenChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [context, setContext] = useState<DarrenUserContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [vpHeight, setVpHeight] = useState(
    typeof window !== "undefined"
      ? (window.visualViewport?.height ?? window.innerHeight)
      : 800,
  );
  const [vpOffsetTop, setVpOffsetTop] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bootedRef = useRef(false);

  const userId = user?.id || "";
  const contextLine = useMemo(() => {
    if (!context) return "Watching the room";
    if (context.dark_hours_active) return "Dark Hours active";
    if (context.daily_challenge_match) {
      return `Match: ${context.daily_challenge_match}`;
    }
    if (context.dare_streak > 0) return `${context.dare_streak} day streak`;
    return "No streak on record";
  }, [context]);
  const samplePrompts = useMemo(() => getSamplePrompts(context), [context]);
  const darrenAvatarSrc = useMemo(() => getDarrenAvatarSrc(context), [context]);
  const localBrainContext = useMemo(() => {
    const friendNames = conversations
      .map((conversation: any) =>
        String(
          conversation.other_user?.display_name ||
            conversation.other_user?.displayName ||
            conversation.other_user?.username ||
            "",
        ).replace(/^@/, ""),
      )
      .filter(Boolean)
      .slice(0, 12);
    const now = new Date();
    const darkHoursActive = now.getHours() >= 21 || now.getHours() < 5;

    return {
      username: user?.displayName || user?.username || "",
      dark_hours_active: darkHoursActive,
      exposed_tonight: darkHoursActive,
      friends_list: friendNames,
      friend_most_interacted: friendNames[0] || "",
      friend_least_interacted: friendNames[friendNames.length - 1] || "",
      messages_sent_today: messages.filter((message) => message.from === "user")
        .length,
    };
  }, [
    conversations,
    messages,
    user?.displayName,
    user?.username,
  ]);

  useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    setMessages(
      sanitizeStoredMessages(localStorage.getItem(storageKey(userId))),
    );
  }, [userId]);

  useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    localStorage.setItem(
      storageKey(userId),
      JSON.stringify(messages.slice(-80)),
    );
  }, [messages, userId]);

  const scrollChatToBottom = useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior,
      });
    },
    [],
  );

  useEffect(() => {
    scrollChatToBottom("smooth");
  }, [messages, sending, scrollChatToBottom]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const viewport = window.visualViewport;
    const updateViewport = () => {
      setVpHeight(viewport ? viewport.height : window.innerHeight);
      setVpOffsetTop(viewport ? viewport.offsetTop : 0);
      requestAnimationFrame(() => scrollChatToBottom("auto"));
    };

    if (viewport) {
      viewport.addEventListener("resize", updateViewport);
      viewport.addEventListener("scroll", updateViewport);
    } else {
      window.addEventListener("resize", updateViewport);
      window.addEventListener("orientationchange", updateViewport);
    }

    updateViewport();
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      if (viewport) {
        viewport.removeEventListener("resize", updateViewport);
        viewport.removeEventListener("scroll", updateViewport);
      } else {
        window.removeEventListener("resize", updateViewport);
        window.removeEventListener("orientationchange", updateViewport);
      }
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [scrollChatToBottom]);

  const requestDarrenReply = useCallback(
    async (messageText: string, nextHistory: DarrenChatMessage[]) => {
      if (!userId) return;
      setSending(true);
      setError(null);
      try {
        const wordCount = messageText.trim()
          ? messageText.trim().split(/\s+/).length
          : 1;
        const readingDelay = wordCount * 120 + messageText.length * 14;
        const thinkingDelay = 1150 + Math.random() * 850;
        const delayMs = Math.min(4200, thinkingDelay + readingDelay);
        window.setTimeout(() => {
          const response = generateLocalDarrenReply({
            context: localBrainContext,
            userMessage: messageText,
            history: nextHistory.slice(-16),
          });
          const reply: DarrenChatMessage = {
            id: createMessageId("darren"),
            from: "darren",
            text: response.reply,
            createdAt: new Date().toISOString(),
          };
          setContext(response.context);
          setMessages((current) => [...current, reply]);
          setSending(false);
        }, delayMs);
      } catch (requestError) {
        console.error("[DarrenChat] reply failed:", requestError);
        setError("Darren went quiet. Try again.");
        setSending(false);
      }
    },
    [localBrainContext, userId],
  );

  useEffect(() => {
    if (!userId || bootedRef.current || typeof window === "undefined") return;
    bootedRef.current = true;
    const key = openedKey(userId);
    if (localStorage.getItem(key) === "1") return;
    localStorage.setItem(key, "1");
    void requestDarrenReply(
      "",
      sanitizeStoredMessages(localStorage.getItem(storageKey(userId))),
    );
  }, [requestDarrenReply, userId]);

  const sendText = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending || !userId) return;
    const userMessage: DarrenChatMessage = {
      id: createMessageId("user"),
      from: "user",
      text,
      createdAt: new Date().toISOString(),
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    await requestDarrenReply(text, nextMessages);
  };

  const sendMessage = async () => {
    await sendText(input);
  };

  const quickActions = [
    {
      label: "Pardon",
      prompt: "Can you pardon me tonight?",
      icon: <ShieldCheck size={17} />,
    },
    {
      label: "Dare",
      prompt: "Give me a dare.",
      icon: <Zap size={17} />,
    },
    {
      label: "Truth",
      prompt: "Give me a truth question.",
      icon: <MessageCircleQuestion size={17} />,
    },
    {
      label: "Sus",
      prompt: "Tell me the sus activity around me.",
      icon: <Search size={17} />,
    },
    {
      label: "Vibe",
      prompt: "What is the vibe around me right now?",
      icon: <Users size={17} />,
    },
  ];

  return (
    <div
      className="darren-screen flex h-full min-h-0 flex-col overflow-hidden"
      style={{
        position: "relative",
        top: vpOffsetTop,
        height: `${vpHeight}px`,
      }}
    >
      <header
        className="darren-header shrink-0"
        style={{ paddingTop: "calc(var(--safe-area-top) + 12px)" }}
      >
        <div className="darren-header-inner">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="darren-back"
            >
              <ArrowLeft size={22} strokeWidth={1.9} />
            </button>
            <div className="darren-avatar">
              <img
                src={darrenAvatarSrc}
                alt="Darren"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="darren-header-copy">
              <h1>Darren<span aria-hidden="true">.</span></h1>
              <p>{contextLine}</p>
            </div>
            <div className="darren-header-mark" aria-hidden="true">
              <Sparkles size={19} strokeWidth={1.8} />
            </div>
        </div>
      </header>

      <div
        ref={scrollRef}
        className="darren-scroll min-h-0 flex-1 overflow-y-auto"
        data-darren-scroll
        style={{ scrollbarWidth: "none" }}
      >
        <div className="darren-thread">
          {messages.length <= 1 ? (
            <section className="darren-starters" aria-label="Conversation starters">
              <div className="darren-starters-heading">
                <span>START SOMETHING</span>
                <h2>What&apos;s the plot?</h2>
              </div>
              <div className="darren-prompt-grid">
                {samplePrompts.slice(0, 4).map((prompt, index) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendText(prompt)}
                    className="darren-prompt"
                  >
                    <span className="darren-prompt-number">0{index + 1}</span>
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
              <div
                className="darren-actions"
                style={{ scrollbarWidth: "none" }}
              >
                {quickActions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendText(action.prompt)}
                    className="darren-action"
                  >
                    <span className="darren-action-icon">{action.icon}</span>
                    {action.label}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {messages.map((message, index) => {
            const fromDarren = message.from === "darren";
            const showAvatar = fromDarren && (index === 0 || messages[index - 1].from !== "darren");
            return (
              <div
                key={message.id}
                className={`darren-message-row ${fromDarren ? "is-darren" : "is-own"}`}
              >
                {fromDarren && (showAvatar ? <img className="darren-message-avatar" src={darrenAvatarSrc} alt="" /> : <span className="darren-message-avatar-spacer" />)}
                <div className="darren-bubble">
                  {message.text}
                </div>
              </div>
            );
          })}

          {sending ? (
            <div className="darren-message-row is-darren">
              <img className="darren-message-avatar" src={darrenAvatarSrc} alt="" />
              <div className="darren-typing" aria-label="Darren is typing">
                <span>Darren</span>
                <span className="darren-typing-dots" aria-hidden="true">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="darren-typing-dot"
                      style={{
                        animation: `darrenTypingDot 1.35s ${dot * 0.17}s ease-in-out infinite`,
                      }}
                    />
                  ))}
                </span>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="darren-error" role="alert">
              {error}
            </div>
          ) : null}
        </div>
      </div>

      <div
        className="darren-composer shrink-0"
        style={{ paddingBottom: "calc(var(--safe-area-bottom) + 12px)" }}
      >
        <form
          className="darren-composer-form"
          onSubmit={(event) => {
            event.preventDefault();
            void sendMessage();
          }}
        >
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Message Darren..."
            rows={1}
            className="darren-input"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void sendMessage();
              }
            }}
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            aria-label="Send"
            className="darren-send"
          >
            <Send size={20} strokeWidth={2.8} />
          </button>
        </form>
      </div>
    </div>
  );
}
