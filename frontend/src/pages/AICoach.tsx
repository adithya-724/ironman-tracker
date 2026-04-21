import { useEffect, useRef, useState } from "react";
import { Send, Bot, User, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { CoachMessage } from "@/api/schema";

function formatTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function AICoach() {
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const provider = localStorage.getItem("trainpath_llm_provider");
  const apiKey = localStorage.getItem("trainpath_llm_key");
  const baseUrl = localStorage.getItem("trainpath_llm_base_url");
  const hasKey = !!(apiKey || baseUrl);

  const eventQ = useQuery({
    queryKey: ["event", "current"],
    queryFn: api.getCurrentEvent,
  });

  const messagesQ = useQuery({
    queryKey: ["coach", "messages", eventQ.data?.id],
    queryFn: () => api.getCoachMessages(eventQ.data!.id),
    enabled: !!eventQ.data,
  });

  const chatMut = useMutation({
    mutationFn: (message: string) =>
      api.coachChat({
        event_id: eventQ.data!.id,
        message,
        provider: provider || null,
        api_key: apiKey || null,
        base_url: baseUrl || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach", "messages"] });
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messagesQ.data, chatMut.isPending]);

  const send = () => {
    if (!input.trim() || chatMut.isPending) return;
    chatMut.mutate(input.trim());
    setInput("");
  };

  if (eventQ.isLoading) return null;

  if (!eventQ.data) {
    return (
      <div className="flex flex-col h-full max-w-4xl mx-auto items-center justify-center text-center gap-3">
        <Sparkles className="w-8 h-8 text-cyan opacity-50" />
        <p className="text-text-dim text-sm">Set up your event in the wizard first to enable the AI coach.</p>
      </div>
    );
  }

  const messages: CoachMessage[] = messagesQ.data ?? [];

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-full bg-cyan/20 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-cyan" />
        </div>
        <div>
          <h1 className="font-heading text-xl font-bold text-text">AI Coach</h1>
          <p className="text-xs text-text-mute font-mono">Ask about your plan, progress, or any concerns</p>
        </div>
      </div>

      {!hasKey && (
        <div className="mb-3 px-3 py-2 rounded-lg border border-line bg-bg-2 text-xs text-text-dim">
          Add an LLM key in <span className="text-cyan">Settings</span> to enable the AI coach.
        </div>
      )}

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4 min-h-0">
        {messages.length === 0 && !chatMut.isPending && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-cyan/20 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-cyan" />
            </div>
            <div className="bg-bg-2 border border-line rounded-xl px-4 py-3 text-sm text-text leading-relaxed max-w-[70%]">
              Hey — I'm your training coach. Ask me about your plan, a specific discipline, how to handle fatigue, or anything else on your mind.
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={["flex gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row"].join(" ")}
          >
            <div
              className={[
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                msg.role === "coach" ? "bg-cyan/20" : "bg-bg-3 border border-line",
              ].join(" ")}
            >
              {msg.role === "coach" ? (
                <Bot className="w-4 h-4 text-cyan" />
              ) : (
                <User className="w-4 h-4 text-text-dim" />
              )}
            </div>
            <div
              className={[
                "max-w-[70%] rounded-xl px-4 py-3 text-sm leading-relaxed",
                msg.role === "coach"
                  ? "bg-bg-2 border border-line text-text"
                  : "bg-cyan text-bg",
              ].join(" ")}
            >
              {msg.content}
              <div className={["text-[10px] font-mono mt-1.5", msg.role === "coach" ? "text-text-mute" : "text-cyan-dim"].join(" ")}>
                {formatTime(new Date(msg.created_at))}
              </div>
            </div>
          </div>
        ))}

        {chatMut.isPending && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-cyan/20 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-cyan" />
            </div>
            <div className="bg-bg-2 border border-line rounded-xl px-4 py-3">
              <Loader2 className="w-4 h-4 text-cyan animate-spin" />
            </div>
          </div>
        )}

        {chatMut.isError && (
          <p className="text-xs text-danger px-2">
            {chatMut.error instanceof Error ? chatMut.error.message : "Failed to get response"}
          </p>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 flex gap-2">
        <input
          className="flex-1 bg-bg-3 border border-line rounded-lg px-4 py-2.5 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
          placeholder={hasKey ? "Ask your coach anything..." : "Add an LLM key in Settings to chat"}
          value={input}
          disabled={!hasKey}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <Button onClick={send} disabled={!input.trim() || chatMut.isPending || !hasKey}>
          <Send className="w-4 h-4" />
        </Button>
      </div>

      {/* Suggested prompts */}
      <div className="flex flex-wrap gap-2 mt-3">
        {["How's my swim looking?", "I'm feeling tired", "When do I start open water?", "Review my week"].map(
          (prompt) => (
            <button
              key={prompt}
              onClick={() => setInput(prompt)}
              disabled={!hasKey}
              className="text-xs px-2.5 py-1.5 rounded-md border border-line text-text-dim hover:text-cyan hover:border-cyan transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {prompt}
            </button>
          )
        )}
      </div>
    </div>
  );
}
