import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Message = {
  id: string;
  role: "user" | "coach";
  text: string;
  timestamp: Date;
};

const coachResponses: Record<string, string> = {
  swim: "Your swim volume is building well. Focus on bilateral breathing every session — it'll save you energy in open water. Sea swimming starts Week 8; pool confidence now pays off then.",
  bike: "Keep your Zone 2 rides truly conversational. If you can't speak in full sentences, back off. The 90km race distance is built in the long steady rides, not the hero intervals.",
  run: "Your easy-run pace looks consistent. That's the foundation. Don't chase speed on recovery days. Week 13 is your half marathon test — treat everything before that as base building.",
  tired: "Fatigue is data, not failure. Check your sleep log — if you're under 7h for 3+ nights, that's the culprit, not the training. Consider moving tomorrow's hard session by a day.",
  smoke: "Every smoke-free day is compounding interest on your race. The first 2 weeks are the hardest chemically; after that it's habit. 20 pushups per craving still works.",
  plan: "You're in Foundation phase — the goal is consistency, not heroics. 80% easy, show up for every session, don't skip recovery weeks. The fitness builds in the rest, not the work.",
  default: "Good question. Your CTL is trending up steadily and your sleep average is solid. Keep nailing the basics: sleep, nutrition, consistency. The fitness will follow. Anything specific you want to dig into?",
};

function generateCoachReply(userText: string): string {
  const lower = userText.toLowerCase();
  for (const [keyword, reply] of Object.entries(coachResponses)) {
    if (lower.includes(keyword)) return reply;
  }
  return coachResponses.default;
}

function formatTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function AICoach() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "coach",
      text: "Hey — I'm your training coach. Ask me about your plan, a specific discipline, how to handle fatigue, or anything else that's on your mind.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const send = async () => {
    if (!input.trim()) return;
    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      text: input.trim(),
      timestamp: new Date(),
    };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setTyping(true);

    // Simulate network delay + "thinking"
    await new Promise((r) => setTimeout(r, 1200));
    const reply = generateCoachReply(userMsg.text);

    const coachMsg: Message = {
      id: `c-${Date.now()}`,
      role: "coach",
      text: reply,
      timestamp: new Date(),
    };
    setTyping(false);
    setMessages((m) => [...m, coachMsg]);
  };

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

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4 min-h-0">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={[
              "flex gap-3",
              msg.role === "user" ? "flex-row-reverse" : "flex-row",
            ].join(" ")}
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
              {msg.text}
              <div
                className={[
                  "text-[10px] font-mono mt-1.5",
                  msg.role === "coach" ? "text-text-mute" : "text-cyan-dim",
                ].join(" ")}
              >
                {formatTime(msg.timestamp)}
              </div>
            </div>
          </div>
        ))}

        {typing && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-cyan/20 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-cyan" />
            </div>
            <div className="bg-bg-2 border border-line rounded-xl px-4 py-3">
              <Loader2 className="w-4 h-4 text-cyan animate-spin" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 flex gap-2">
        <input
          className="flex-1 bg-bg-3 border border-line rounded-lg px-4 py-2.5 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
          placeholder="Ask your coach anything..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <Button onClick={send} disabled={!input.trim() || typing}>
          <Send className="w-4 h-4" />
        </Button>
      </div>

      {/* Suggested prompts */}
      <div className="flex flex-wrap gap-2 mt-3">
        {["How's my swim looking?", "I'm feeling tired", "When do I start open water?", "Review my week"].map(
          (prompt) => (
            <button
              key={prompt}
              onClick={() => {
                setInput(prompt);
              }}
              className="text-xs px-2.5 py-1.5 rounded-md border border-line text-text-dim hover:text-cyan hover:border-cyan transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          )
        )}
      </div>
    </div>
  );
}
