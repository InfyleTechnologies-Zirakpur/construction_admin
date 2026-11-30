import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MessageSquare,
  Send,
  Loader2,
  CheckCheck,
} from "lucide-react";
import {
  conversationsApi,
  extractList,
  apiError,
} from "../../api";

export default function Conversations() {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState("");
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");

  const { data: listRes, isLoading: listLoading } = useQuery({
    queryKey: ["conversations"],
    queryFn: () => conversationsApi.list(),
  });
  const threads = extractList(listRes).items;

  useEffect(() => {
    if (!activeId && threads.length > 0) {
      setActiveId(threads[0].id);
    }
  }, [threads, activeId]);

  const { data: messagesRes, isLoading: msgLoading } = useQuery({
    queryKey: ["conversation-messages", activeId],
    queryFn: () => conversationsApi.messages(activeId),
    enabled: Boolean(activeId),
  });
  const messages = extractList(messagesRes).items;

  const sendMutation = useMutation({
    mutationFn: ({ id, msg }) => conversationsApi.sendMessage(id, msg),
    onSuccess: () => {
      setText("");
      queryClient.invalidateQueries({
        queryKey: ["conversation-messages", activeId],
      });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
    onError: (err) => setNotice(apiError(err)),
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => conversationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  const activeThread = threads.find((t) => t.id === activeId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Conversations</h1>
        <p className="text-sm text-slate-500">
          View direct messaging threads and communicate with platform users.
        </p>
      </div>

      {notice && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {notice}
        </div>
      )}

      <div className="grid h-[650px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:grid-cols-3">
        {/* Thread list */}
        <div className="overflow-y-auto border-r border-slate-200">
          <div className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase text-slate-400">
            Threads ({threads.length})
          </div>
          {listLoading ? (
            <div className="flex items-center justify-center py-12 text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-[#ff7a00]" />
            </div>
          ) : threads.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No conversations yet.
            </div>
          ) : (
            threads.map((t) => {
              const title =
                t.otherUser?.fullName ||
                t.participant?.fullName ||
                t.title ||
                `Thread ${t.id.slice(0, 8)}`;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveId(t.id)}
                  className={`flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition ${
                    activeId === t.id
                      ? "bg-orange-50/70 border-l-4 border-l-[#ff7a00]"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#ff7a00]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {title}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {t.lastMessageText || t.lastMessage?.text || "No messages"}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Message window */}
        <div className="flex flex-col md:col-span-2">
          {!activeId ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
              Select a conversation thread to view messages.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
                <div className="text-sm font-bold text-slate-900">
                  {activeThread?.otherUser?.fullName ||
                    activeThread?.participant?.fullName ||
                    `Conversation ${activeId.slice(0, 8)}`}
                </div>
                <button
                  onClick={() => markReadMutation.mutate(activeId)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark Read
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-5">
                {msgLoading ? (
                  <div className="flex items-center justify-center py-12 text-slate-400">
                    <Loader2 className="h-5 w-5 animate-spin text-[#ff7a00]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-sm text-slate-400">
                    No messages in this conversation yet.
                  </div>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-xs"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-semibold text-slate-600">
                          {m.sender?.fullName || m.senderId || "User"}
                        </span>
                        <span>
                          {m.createdAt
                            ? new Date(m.createdAt).toLocaleString()
                            : ""}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-800">{m.text || m.body}</p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim()) return;
                  sendMutation.mutate({ id: activeId, msg: text.trim() });
                }}
                className="flex gap-2 border-t border-slate-200 bg-white p-3"
              >
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#ff7a00] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendMutation.isPending || !text.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /> Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
