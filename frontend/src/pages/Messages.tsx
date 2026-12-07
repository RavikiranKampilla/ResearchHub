
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MessageCircle,
  ArrowLeft,
  Search,
  Send,
  User,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import {
  messageAPI,
  type MessageContact,
  type MessageData,
} from "../services/api";

export default function Messages() {
  const [contacts, setContacts] = useState<MessageContact[]>([]);
  const [selectedContact, setSelectedContact] =
    useState<MessageContact | null>(null);
  const selectedContactRef = useRef<MessageContact | null>(null);
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [search, setSearch] = useState("");
  const [messageText, setMessageText] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);


  const filteredContacts = useMemo(
    () =>
      contacts.filter((contact) =>
        `${contact.name} ${contact.email}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [contacts, search]
  );

  const loadContacts = async () => {
    try {
      setLoadingContacts(true);
      const data = await messageAPI.getContacts();
      setContacts(data);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load contacts."
      );
    } finally {
      setLoadingContacts(false);
    }
  };

  const loadConversation = async (contact: MessageContact) => {
    selectedContactRef.current = contact;
    setSelectedContact(contact);
    setLoadingMessages(true);

    try {
      const data = await messageAPI.getConversation(contact.id);
      setMessages(data);

      // The backend marks incoming messages as read when the conversation loads.
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not load conversation."
      );
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    void loadContacts();
  }, []);

  // Refresh the open conversation periodically so new messages appear without
  // requiring a separate WebSocket server.
  useEffect(() => {
    if (!selectedContact) return;

    const refreshConversation = async () => {
      try {
        const data = await messageAPI.getConversation(selectedContact.id);
        setMessages(data);
      } catch (error) {
        console.warn("Unable to refresh conversation:", error);
      }
    };

    const intervalId = window.setInterval(() => {
      void refreshConversation();
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, [selectedContact]);

  const handleSend = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedContact || !messageText.trim() || sending) return;

    try {
      setSending(true);
      const sentMessage = await messageAPI.sendMessage(
        selectedContact.id,
        messageText.trim()
      );
      setMessages((previous) =>
        previous.some((message) => message.id === sentMessage.id)
          ? previous
          : [...previous, sentMessage]
      );
      setMessageText("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Message could not be sent."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col px-3 pb-8 text-gray-100 sm:min-h-[600px] sm:px-5 sm:pb-12 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Messages
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            Communicate with people in your research workspace.
          </p>
        </div>

        <button
          onClick={loadContacts}
          disabled={loadingContacts}
          className="flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 py-2.5 text-sm font-medium text-violet-200 shadow-lg shadow-violet-950/20 transition hover:border-violet-400 hover:bg-violet-500/20 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loadingContacts ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Messages panel */}
      <div className="flex min-h-[min(68dvh,720px)] flex-1 overflow-hidden rounded-2xl border border-white/10 bg-[#11111b] shadow-xl shadow-black/20 sm:min-h-[520px]">

        {/* Contacts sidebar */}
        <aside className={`${selectedContact ? "hidden" : "flex"} w-full min-w-0 shrink-0 flex-col border-r border-white/10 sm:flex sm:max-w-[280px] md:max-w-sm`}>
          <div className="border-b border-white/10 p-4">
            <h2 className="mb-3 font-semibold text-white">
              Contacts
            </h2>

            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#191925] px-3 transition focus-within:border-violet-500/60">
              <Search size={17} className="text-gray-500" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search people..."
                className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-gray-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingContacts ? (
              <p className="p-5 text-center text-sm text-gray-400">
                Loading contacts...
              </p>
            ) : filteredContacts.length === 0 ? (
              <div className="p-6 text-center">
                <User className="mx-auto mb-2 text-gray-500" size={28} />
                <p className="text-sm font-medium text-gray-300">
                  No contacts found
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Other registered users will appear here.
                </p>
              </div>
            ) : (
              filteredContacts.map((contact) => (
                <button
                  key={contact.id}
                  onClick={() => loadConversation(contact)}
                  className={`flex w-full items-center gap-3 border-b border-white/5 p-4 text-left transition ${
                    selectedContact?.id === contact.id
                      ? "bg-violet-500/15"
                      : "hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-violet-400/20 bg-violet-500/15 text-violet-300">
                    <User size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-100">
                      {contact.name}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {contact.email}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Conversation area */}
        <section className={`${selectedContact ? "flex" : "hidden"} min-w-0 flex-1 flex-col sm:flex`}>
          {!selectedContact ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <div className="mb-4 rounded-full border border-violet-500/20 bg-violet-500/10 p-5">
                <MessageCircle size={32} className="text-violet-400" />
              </div>

              <h3 className="font-semibold text-white">
                Your messages
              </h3>

              <p className="mt-2 max-w-xs text-sm text-gray-400">
                Select a contact to start a conversation.
              </p>
            </div>
          ) : (
            <>
              {/* Conversation header */}
              <div className="flex items-center gap-3 border-b border-white/10 bg-[#151522] p-3 sm:p-4">
                <button type="button" onClick={() => setSelectedContact(null)} className="rounded-lg p-2 text-gray-400 hover:bg-white/5 sm:hidden" aria-label="Back to contacts"><ArrowLeft size={18} /></button>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-500/15 text-violet-300">
                  <User size={19} />
                </div>

                <div>
                  <h3 className="font-semibold text-white">
                    {selectedContact.name}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {selectedContact.email}
                  </p>
                </div>
              </div>

              {/* Messages */}
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto bg-[#0e0e17] p-4">
                {loadingMessages ? (
                  <p className="text-center text-sm text-gray-400">
                    Loading conversation...
                  </p>
                ) : messages.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center">
                    <p className="text-sm text-gray-400">
                      No messages yet. Start the conversation!
                    </p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isMine =
                      message.receiverId === selectedContact.id;

                    return (
                      <div
                        key={message.id}
                        className={`flex ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                            isMine
                              ? "rounded-br-sm bg-violet-600 text-white"
                              : "rounded-bl-sm border border-white/10 bg-[#20202e] text-gray-100"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words text-sm">
                            {message.content}
                          </p>

                          <p
                            className={`mt-1 text-right text-[10px] ${
                              isMine ? "text-violet-200" : "text-gray-500"
                            }`}
                          >
                            {new Date(message.sentAt).toLocaleString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Message composer */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-white/10 bg-[#151522] p-3 sm:gap-3 sm:p-4"
              >
                <input
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                  placeholder="Type a message..."
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#20202e] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500/60"
                />

                <button
                  type="submit"
                  disabled={!messageText.trim() || sending}
                  className="flex shrink-0 items-center gap-2 rounded-xl bg-violet-600 px-3 py-3 text-sm font-semibold text-white sm:px-5 shadow-lg shadow-violet-950/30 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send size={16} />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
