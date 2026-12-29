"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import styles from "./chatui.module.css";
import { Card, Form, Alert } from "react-bootstrap";
import Button from "react-bootstrap/Button";

type UiMessage = {
  sender: "user" | "bot";
  text: string;
  time: string;
  type?: string;
  options?: string[];
  bookmarks?: { title: string; link: string }[];
  error?: boolean;
  retryAction?: string | null;
};

type ChatThread = { _id: string; title: string };
type PinnedPromptItem = { _id: string; label: string; prompt: string };

const BOT_IMG =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Logo_wikibot.svg/400px-Logo_wikibot.svg.png";

const PERSON_IMG = "https://www.svgrepo.com/show/192244/man-user.svg";

export default function ChatUI() {
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [botTyping, setBotTyping] = useState(false);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [threadId, setThreadId] = useState("");
  const [threadSearch, setThreadSearch] = useState("");
  const [pinnedPrompts, setPinnedPrompts] = useState<PinnedPromptItem[]>([]);
  const [threadLoading, setThreadLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");
  const [expandedBookmarkMessages, setExpandedBookmarkMessages] = useState<
    Record<number, boolean>
  >({});

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadPrompts = useCallback(async () => {
    try {
      const res = await fetch("/api/chat/prompts", { credentials: "include" });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setPinnedPrompts(json.data);
      }
    } catch {
      // ignore non-blocking prompt load failure
    }
  }, []);

  const initializeThreads = useCallback(async () => {
    try {
      const response = await fetch("/api/chat/threads");
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Unable to load conversations");

      let availableThreads: ChatThread[] = Array.isArray(result.data) ? result.data : [];
      if (!availableThreads.length) {
        const createdResponse = await fetch("/api/chat/threads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "New conversation" }),
        });
        const createdResult = await createdResponse.json();
        if (!createdResponse.ok || !createdResult.success) throw new Error("Unable to start a conversation");
        availableThreads = [createdResult.data];
      }

      setThreads(availableThreads);
      await loadThread(availableThreads[0]._id);
    } catch {
      setStatusMessage("Could not load chat history. Try reloading the page.");
      loadDefaultGreeting();
    } finally {
      setThreadLoading(false);
    }
  }, []);

  useEffect(() => {
    initializeThreads();
    loadPrompts();
  }, [initializeThreads, loadPrompts]);

  async function loadThread(id: string) {
    const response = await fetch(`/api/chat/threads/${id}`);
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error("Unable to load conversation");

    setThreadId(id);
    const storedMessages = Array.isArray(result.data?.messages) ? result.data.messages : [];
    if (storedMessages.length) {
      setMessages(storedMessages.map((message: { sender: string; text: string; createdAt?: string }) => ({
        sender: message.sender === "user" ? "user" : "bot",
        text: message.text,
        time: message.createdAt ? new Date(message.createdAt).toLocaleTimeString() : "",
      })));
    } else {
      loadDefaultGreeting();
    }
  }

  function loadDefaultGreeting() {
    const defaultMsgs: UiMessage[] = [
      {
        sender: "bot",
        text: "ðŸ‘‹ Hi there! Welcome to SimpleChat.",
        time: new Date().toLocaleTimeString(),
      },
      {
        sender: "bot",
        text: "How can I assist you today?",
        time: new Date().toLocaleTimeString(),
      },
      {
        sender: "bot",
        text: "Choose a prompt below or type a message.",
        time: new Date().toLocaleTimeString(),
        type: "options",
        options: [
          "Show my bookmarks",
          "Tell me a recipe",
          "Weather updates",
          "About this website",
        ],
      },
    ];
    setMessages(defaultMsgs);
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, botTyping]);

  async function createThread() {
    setThreadLoading(true);
    setStatusMessage("");
    try {
      const response = await fetch("/api/chat/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New conversation" }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Unable to create conversation");
      setThreads((current) => [result.data, ...current]);
      await loadThread(result.data._id);
    } catch {
      setStatusMessage("Could not start a new conversation. Please try again.");
    } finally {
      setThreadLoading(false);
    }
  }

  async function persistMessage(sender: "user" | "assistant", text: string) {
    if (!threadId) throw new Error("Conversation is still loading");
    const response = await fetch("/api/chat/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threadId, sender, text }),
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error("Could not save chat message");
  }

  const sendMessage = async (overrideText?: string) => {
    const messageText = (overrideText ?? input).trim();
    if (!messageText || threadLoading || !threadId) return;

    const userMsg: UiMessage = {
      sender: "user",
      text: messageText,
      time: new Date().toLocaleTimeString(),
    };

    setInput("");
    setStatusMessage("");
    setBotTyping(true);

    try {
      await persistMessage("user", userMsg.text);
      setMessages((prev) => [...prev, userMsg]);
      const reply = await handleBotReply(messageText);
      const botMsg: UiMessage = {
        sender: "bot",
        text: reply.message,
        type: reply.type || "text",
        bookmarks: reply.bookmarks || [],
        error: reply.error || false,
        retryAction: reply.retryAction || null,
        time: new Date().toLocaleTimeString(),
      };
      await persistMessage("assistant", botMsg.text);
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setInput(messageText);
      setStatusMessage("Your message could not be saved. Please try again.");
    } finally {
      setBotTyping(false);
    }

  };

  async function handleBotReply(text: string) {
    try {
      // BOOKMARKS
      if (text.toLowerCase().includes("bookmark")) {
        const res = await fetch("/api/bookmarks?limit=100&page=1");

        if (!res.ok) {
          return {
            error: true,
            message: "âŒ Unable to fetch bookmarks.",
            retryAction: "bookmarks",
          };
        }

        const data: { data?: { title?: string; link?: string }[] } = await res.json();
        const bookmarks = Array.isArray(data.data) ? data.data : [];

        if (!bookmarks.length) {
          return { message: "ðŸ“­ You have no bookmarks yet." };
        }

        return {
          type: "bookmarks",
          message: "ðŸ“˜ Your bookmarks",
          bookmarks: (bookmarks as { title?: string; link?: string }[]).map((b) => ({
            title: b.title || "Untitled",
            link: b.link || "#",
          })),
        };
      }

      // RECIPE
      if (text.toLowerCase().includes("recipe")) {
        const res = await fetch("/api/recipes/random");

        if (!res.ok) {
          return {
            error: true,
            message: "Unable to fetch a recipe.",
            retryAction: "recipe",
          };
        }

        const data: { data?: { name?: string; description?: string } | null } = await res.json();
        const recipe = data.data;
        if (!recipe) return { message: "You have no recipes yet." };

        return {
          message: `**Random Recipe:** ${recipe.name ?? "Untitled"}\n\n${recipe.description ?? ""}`,
        };
      }

      // WEBSITE INFO
      if (text.includes("About this website")) {
        return {
          message: "â„¹ï¸ Built with Next.js, MongoDB, Redux & Bootstrap!",
        };
      }

      return { message: "ðŸ¤– I'm still learning! But I received: " + text };
    } catch {
      return {
        error: true,
        message: "âš ï¸ Something went wrong.",
        retryAction: "generic",
      };
    }
  }

  async function retryAction(type: string) {
    setBotTyping(true);
    try {
      const reply = type === "bookmarks"
        ? await handleBotReply("show bookmarks")
        : type === "recipe"
          ? await handleBotReply("recipe")
          : { message: "Please try again." };
      const botMsg: UiMessage = {
        sender: "bot",
        text: reply.message,
        type: reply.type || "text",
        bookmarks: reply.bookmarks || [],
        error: reply.error || false,
        retryAction: reply.retryAction || null,
        time: new Date().toLocaleTimeString(),
      };
      await persistMessage("assistant", botMsg.text);
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setStatusMessage("The response could not be saved. Please try again.");
    } finally {
      setBotTyping(false);
    }
  }

  return (
    <div className={styles.container}>
      <Card className={styles.chatCard}>
        <div className={styles.header}>SimpleChat</div>

        <div className="d-flex flex-wrap gap-2 align-items-center p-2 border-bottom">
          <Form.Control
            type="search"
            size="sm"
            aria-label="Search conversations"
            placeholder="Search threads…"
            style={{ maxWidth: 180 }}
            value={threadSearch}
            onChange={(e) => setThreadSearch(e.target.value)}
          />
          <Form.Select
            aria-label="Conversation"
            value={threadId}
            disabled={threadLoading || botTyping}
            onChange={async (event) => {
              const selectedId = event.target.value;
              setThreadLoading(true);
              setStatusMessage("");
              try {
                await loadThread(selectedId);
              } catch {
                setStatusMessage("Could not open that conversation. Please try again.");
              } finally {
                setThreadLoading(false);
              }
            }}
          >
            {threads
              .filter((t) =>
                !threadSearch.trim() ||
                t.title.toLowerCase().includes(threadSearch.trim().toLowerCase())
              )
              .map((thread) => (
                <option key={thread._id} value={thread._id}>
                  {thread.title}
                </option>
              ))}
          </Form.Select>
          <Button type="button" variant="outline-primary" onClick={createThread} disabled={threadLoading || botTyping}>
            New chat
          </Button>
          {input.trim() && (
            <Button
              type="button"
              size="sm"
              variant="outline-secondary"
              onClick={async () => {
                const text = input.trim();
                const res = await fetch("/api/chat/prompts", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  credentials: "include",
                  body: JSON.stringify({ label: text.slice(0, 24), prompt: text }),
                });
                if (res.ok) loadPrompts();
              }}
            >
              Pin prompt
            </Button>
          )}
        </div>
        {pinnedPrompts.length > 0 && (
          <div className="d-flex flex-wrap gap-1 px-2 py-1 border-bottom">
            {pinnedPrompts.map((p) => (
              <Button
                key={p._id}
                size="sm"
                variant="outline-secondary"
                onClick={() => sendMessage(p.prompt)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        )}
        {statusMessage && <Alert variant="danger" className="mx-2 mb-2" role="alert">{statusMessage}</Alert>}

        <div className={styles.messagesArea}>
          {messages.map((msg, index) =>
            msg.type === "options" ? (
              <div key={index} className={styles.optionsWrap}>
                {(msg.options ?? []).map((opt, i) => (
                  <button
                    key={i}
                    className={styles.optionButton}
                    onClick={() => sendMessage(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : msg.type === "bookmarks" ? (
              <div key={index} className={styles.botMsg}>
                <img src={BOT_IMG} alt="Assistant" className={styles.avatar} />
                <div className={styles.msgBubble}>
                  <div className={styles.msgText}>{msg.text}</div>
                  {(() => {
                    const allBookmarks = msg.bookmarks || [];
                    const isExpanded = expandedBookmarkMessages[index] || false;
                    const visibleBookmarks = isExpanded
                      ? allBookmarks
                      : allBookmarks.slice(0, 5);
                    const hasMore = allBookmarks.length > 5;

                    return (
                      <>
                        <ul className={styles.bookmarkList}>
                          {visibleBookmarks.map(
                            (
                              bookmark: { title: string; link: string },
                              bookmarkIndex: number
                            ) => (
                              <li key={`${bookmark.title}-${bookmarkIndex}`}>
                                <a
                                  href={bookmark.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={styles.bookmarkLink}
                                >
                                  {bookmark.title}
                                </a>
                              </li>
                            )
                          )}
                        </ul>

                        {hasMore && (
                          <button
                            type="button"
                            className={styles.expandButton}
                            onClick={() =>
                              setExpandedBookmarkMessages((prev) => ({
                                ...prev,
                                [index]: !isExpanded,
                              }))
                            }
                          >
                            {isExpanded ? "Show less" : "Show more"}
                          </button>
                        )}
                      </>
                    );
                  })()}
                  <div className={styles.msgTime}>{msg.time}</div>
                </div>
              </div>
            ) : (
              <div
                key={index}
                className={
                  msg.sender === "user" ? styles.userMsg : styles.botMsg
                }
              >
                <img
                  src={msg.sender === "user" ? PERSON_IMG : BOT_IMG}
                  alt={msg.sender === "user" ? "You" : "Assistant"}
                  className={styles.avatar}
                />

                <div
                  className={`${styles.msgBubble} ${
                    msg.error ? styles.errorBubble : ""
                  }`}
                >
                  <div className={styles.msgText}>
                    {msg.sender === "bot" ? (
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    ) : (
                      msg.text
                    )}
                  </div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                    <span className={styles.msgTime}>{msg.time}</span>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none"
                      onClick={() => navigator.clipboard?.writeText(msg.text)}
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none"
                      onClick={async () => {
                        await fetch("/api/notes", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          credentials: "include",
                          body: JSON.stringify({
                            title: msg.text.slice(0, 50) || "Chat Note",
                            content: msg.text,
                            tags: ["chat"],
                          }),
                        });
                      }}
                    >
                      Save as Note
                    </button>
                  </div>

                  {/* Retry button */}
                  {msg.retryAction && (
                    <button
                      className={styles.retryButton}
                      onClick={() => msg.retryAction && retryAction(msg.retryAction)}
                    >
                      ðŸ” Retry
                    </button>
                  )}
                </div>
              </div>
            )
          )}

          {/* Typing Indicator */}
          {botTyping && (
            <div className={styles.botMsg}>
              <img src={BOT_IMG} alt="Assistant typing" className={styles.avatar} />
              <div className={styles.typingBubble}>
                <div className={styles.dot}></div>
                <div className={styles.dot}></div>
                <div className={styles.dot}></div>
              </div>
            </div>
          )}

          <div ref={bottomRef}></div>
        </div>

        <div className={styles.inputArea}>
          <input
            aria-label="Chat message"
            placeholder="Type a messageâ€¦"
            value={input}
            disabled={threadLoading || !threadId || botTyping}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <Button onClick={() => sendMessage()} disabled={threadLoading || !threadId || botTyping || !input.trim()}>Send</Button>
        </div>
      </Card>
    </div>
  );
}
