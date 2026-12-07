import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCheck,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { messageAPI } from "../services/api.js";

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase() || "R";
}

function timeLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function Messages() {
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [search, setSearch] = useState("");
  const [messageText, setMessageText] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [contactsError, setContactsError] = useState("");
  const [conversationError, setConversationError] = useState("");
  const conversationRequestId = useRef(0);
  const shouldAutoScroll = useRef(false);
  const messageListRef = useRef(null);
  const messageEndRef = useRef(null);

  const filteredContacts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return contacts.filter((contact) => (
      !query || `${contact.name} ${contact.email} ${contact.institution || ""}`
        .toLowerCase()
        .includes(query)
    ));
  }, [contacts, search]);

  const loadContacts = async () => {
    try {
      const [contactsResult, unreadResult] = await Promise.allSettled([
        messageAPI.getContacts(),
        messageAPI.getUnreadMessages(),
      ]);
      if (contactsResult.status === "rejected") throw contactsResult.reason;
      setContacts(contactsResult.value);
      setContactsError("");

      if (unreadResult.status === "fulfilled") {
        const counts = unreadResult.value.reduce((result, message) => {
          const senderId = message.senderId;
          if (senderId) result[senderId] = (result[senderId] || 0) + 1;
          return result;
        }, {});
        setUnreadCounts(counts);
      } else {
        setUnreadCounts({});
        toast.error("Unread message counts could not be loaded.");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load contacts.";
      setContactsError(message);
      toast.error(message);
    } finally {
      setLoadingContacts(false);
    }
  };

  const refreshContacts = () => {
    setLoadingContacts(true);
    void loadContacts();
  };

  const loadConversation = async (contact) => {
    const requestId = conversationRequestId.current + 1;
    conversationRequestId.current = requestId;
    setSelectedContact(contact);
    setMessages([]);
    setConversationError("");
    setLoadingMessages(true);
    shouldAutoScroll.current = true;
    try {
      const data = await messageAPI.getConversation(contact.id);
      if (conversationRequestId.current === requestId) {
        setMessages(data);
        shouldAutoScroll.current = true;
        setUnreadCounts((current) => ({ ...current, [contact.id]: 0 }));
      }
    } catch (error) {
      if (conversationRequestId.current === requestId) {
        const message = error instanceof Error ? error.message : "Could not load conversation.";
        setConversationError(message);
        toast.error(message);
      }
    } finally {
      if (conversationRequestId.current === requestId) setLoadingMessages(false);
    }
  };

  useEffect(() => {
    // Load external data on mount; state updates occur when the requests settle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadContacts();
  }, []);

  useEffect(() => {
    if (!selectedContact) return undefined;
    let active = true;
    const refreshConversation = async () => {
      try {
        const data = await messageAPI.getConversation(selectedContact.id);
        if (active) {
          setMessages((current) => {
            const currentLastId = current[current.length - 1]?.id;
            const nextLastId = data[data.length - 1]?.id;
            if (current.length === data.length && currentLastId === nextLastId) return current;
            const container = messageListRef.current;
            shouldAutoScroll.current = !container
              || container.scrollHeight - container.scrollTop - container.clientHeight < 120;
            return data;
          });
          setConversationError("");
        }
      } catch (error) {
        if (active) {
          setConversationError(error instanceof Error ? error.message : "Unable to refresh the conversation.");
        }
      }
    };
    const intervalId = window.setInterval(() => {
      void refreshConversation();
    }, 10000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [selectedContact]);

  useEffect(() => {
    if (shouldAutoScroll.current) {
      messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
      shouldAutoScroll.current = false;
    }
  }, [messages, selectedContact]);

  const handleBackToContacts = () => {
    conversationRequestId.current += 1;
    setSelectedContact(null);
    setMessages([]);
    setConversationError("");
    shouldAutoScroll.current = false;
  };

  const handleSend = async (event) => {
    event.preventDefault();
    const content = messageText.trim();
    if (!selectedContact || !content || sending) return;
    if (content.length > 5000) {
      toast.error("Messages cannot exceed 5,000 characters.");
      return;
    }
    try {
      setSending(true);
      const sentMessage = await messageAPI.sendMessage(selectedContact.id, content);
      shouldAutoScroll.current = true;
      setMessages((current) => current.some((message) => message.id === sentMessage.id)
        ? current
        : [...current, sentMessage]);
      setMessageText("");
      setConversationError("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Message could not be sent.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-76px)] max-w-[1500px] flex-col gap-5 p-4 sm:min-h-[650px] sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.6px] text-[#6478e8]">
            Workspace communication
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Messages</h1>
          <p className="mt-2 text-sm text-slate-500">
            Keep conversations with your research collaborators in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshContacts}
          disabled={loadingContacts}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={15} className={loadingContacts ? "animate-spin" : ""}/>
          Refresh
        </button>
      </header>

      {contactsError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{contactsError}</span>
          <button type="button" onClick={refreshContacts} className="font-semibold underline underline-offset-2">
            Try again
          </button>
        </div>
      )}

      <section className="flex min-h-[min(68dvh,720px)] flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:min-h-[520px]">
        <aside className={`${selectedContact ? "hidden" : "flex"} w-full min-w-0 shrink-0 flex-col border-r border-slate-200 sm:flex sm:max-w-[300px] lg:max-w-[340px]`}>
          <div className="border-b border-slate-100 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Your contacts</h2>
                <p className="mt-1 text-xs text-slate-500">{contacts.length} collaborators</p>
              </div>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-[#6478e8]">
                <MessageCircle size={17}/>
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 focus-within:border-indigo-300">
              <Search size={16} className="shrink-0 text-slate-400"/>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search contacts..."
                aria-label="Search contacts"
                className="w-full bg-transparent py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingContacts ? (
              <div className="flex items-center justify-center gap-2 p-6 text-sm text-slate-500">
                <RefreshCw size={15} className="animate-spin text-[#6478e8]"/>
                Loading contacts...
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <UserRound size={26} className="mx-auto text-slate-300"/>
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  {search ? "No contacts match your search" : "No contacts yet"}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {search ? "Try another name or email." : "Other active workspace members will appear here."}
                </p>
              </div>
            ) : (
              filteredContacts.map((contact) => {
                const unread = unreadCounts[contact.id] || 0;
                return (
                  <button
                    type="button"
                    key={contact.id}
                    onClick={() => void loadConversation(contact)}
                    aria-current={selectedContact?.id === contact.id ? "true" : undefined}
                    className={`flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3.5 text-left transition ${
                      selectedContact?.id === contact.id
                        ? "bg-indigo-50"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-[#6478e8]">
                      {initials(contact.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-800">{contact.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500">
                        {contact.institution || contact.email || contact.role || "Research collaborator"}
                      </span>
                    </span>
                    {unread > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#6478e8] px-1.5 text-[10px] font-bold text-white">
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className={`${selectedContact ? "flex" : "hidden"} min-w-0 flex-1 flex-col sm:flex`}>
          {!selectedContact ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-indigo-50 text-[#6478e8]">
                <MessageCircle size={28}/>
              </span>
              <h2 className="mt-4 text-base font-semibold text-slate-900">Your messages</h2>
              <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
                Choose a collaborator to view your conversation or send a message.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-slate-100 px-3 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={handleBackToContacts}
                  aria-label="Back to contacts"
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 sm:hidden"
                >
                  <ArrowLeft size={18}/>
                </button>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-[#6478e8]">
                  {initials(selectedContact.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-semibold text-slate-900">{selectedContact.name}</h2>
                  <p className="truncate text-xs text-slate-500">
                    {selectedContact.institution || selectedContact.email || "Research collaborator"}
                  </p>
                </div>
                <span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700 sm:inline-flex">
                  Workspace member
                </span>
              </div>

              {conversationError && (
                <div role="alert" className="mx-4 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {conversationError}
                </div>
              )}

              <div ref={messageListRef} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto bg-[#f7f9fc] p-4 sm:p-6">
                {loadingMessages ? (
                  <div className="flex flex-1 items-center justify-center gap-2 text-sm text-slate-500">
                    <RefreshCw size={16} className="animate-spin text-[#6478e8]"/>
                    Loading conversation...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center text-center">
                    <MessageCircle size={26} className="text-slate-300"/>
                    <p className="mt-3 text-sm font-medium text-slate-700">Start the conversation</p>
                    <p className="mt-1 text-xs text-slate-500">Your messages with {selectedContact.name} will appear here.</p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isMine = Boolean(message.isMine ?? message.receiverId === selectedContact.id);
                    return (
                      <div key={message.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                        <article className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[72%] ${
                          isMine
                            ? "rounded-br-md bg-[#6478e8] text-white"
                            : "rounded-bl-md border border-slate-200 bg-white text-slate-800"
                        }`}>
                          <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.content}</p>
                          <div className={`mt-2 flex items-center justify-end gap-1.5 text-[10px] ${
                            isMine ? "text-indigo-100" : "text-slate-400"
                          }`}>
                            <time dateTime={message.sentAt}>{timeLabel(message.sentAt)}</time>
                            {isMine && <CheckCheck size={13} aria-label={message.read ? "Read" : "Sent"}/>}
                          </div>
                        </article>
                      </div>
                    );
                  })
                )}
                <div ref={messageEndRef}/>
              </div>

              <form onSubmit={handleSend} className="border-t border-slate-100 bg-white p-3 sm:p-4">
                <div className="flex items-end gap-2">
                  <textarea
                    value={messageText}
                    onChange={(event) => setMessageText(event.target.value)}
                    maxLength={5000}
                    rows={1}
                    placeholder={`Message ${selectedContact.name}...`}
                    aria-label="Write a message"
                    className="max-h-32 min-h-11 flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white"
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                  />
                  <button
                    type="submit"
                    disabled={!messageText.trim() || sending}
                    className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#6478e8] px-4 text-sm font-semibold text-white transition hover:bg-[#5368d2] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send size={16}/>
                    <span className="hidden sm:inline">{sending ? "Sending..." : "Send"}</span>
                  </button>
                </div>
                <p className="mt-2 text-right text-[10px] text-slate-400">{messageText.length}/5000 · Enter to send</p>
              </form>
            </>
          )}
        </section>
      </section>
    </div>
  );
}

export default Messages;
