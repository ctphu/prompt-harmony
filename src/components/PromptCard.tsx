import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Flame, Copy, Check, User as UserIcon } from "lucide-react";
import { motion } from "framer-motion";
import type { Prompt } from "@/lib/types";
import { hasVoted, markVoted, unmarkVoted } from "@/lib/votes";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export function PromptCard({ prompt, onVoted }: { prompt: Prompt; onVoted?: (newCount: number) => void }) {
  const [count, setCount] = useState(prompt.vote_count);
  const [voted, setVoted] = useState(() => hasVoted(prompt.id));
  const [copied, setCopied] = useState(false);
  const [voting, setVoting] = useState(false);

  const handleVote = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (voting) return;
    setVoting(true);
    const delta = voted ? -1 : 1;
    const prevVoted = voted;
    setCount((c) => Math.max(0, c + delta));
    setVoted(!voted);
    const { data, error } = await supabase.rpc("vote_prompt", { prompt_id: prompt.id, delta });
    if (error) {
      setCount((c) => Math.max(0, c - delta));
      setVoted(prevVoted);
      toast.error("Couldn't register vote");
    } else {
      if (prevVoted) unmarkVoted(prompt.id); else markVoted(prompt.id);
      if (typeof data === "number") {
        setCount(data);
        onVoted?.(data);
      }
    }
    setVoting(false);
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    await navigator.clipboard.writeText(prompt.content);
    setCopied(true);
    toast.success("Prompt copied");
    setTimeout(() => setCopied(false), 1500);
  };

  const accent = prompt.category?.color ?? "var(--flame)";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="group relative"
    >
      <Link
        to="/prompts/$id"
        params={{ id: prompt.id }}
        className="block h-full overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-warm"
      >
        <div className="absolute inset-x-0 top-0 h-1 opacity-80" style={{ background: accent }} />

        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {prompt.category && (
              <Badge variant="secondary" className="mb-2 rounded-full font-medium" style={{ color: accent }}>
                {prompt.category.name}
              </Badge>
            )}
            <h3 className="font-display text-lg font-semibold leading-tight">{prompt.title}</h3>
            {prompt.description && (
              <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2">{prompt.description}</p>
            )}
          </div>

          <button
            onClick={handleVote}
            disabled={voting}
            aria-label={voted ? "Remove vote" : "Upvote"}
            title={voted ? "Click to remove your vote" : "Upvote"}
            className={`flex shrink-0 flex-col items-center gap-0.5 rounded-xl border px-3 py-2 transition-all ${
              voted
                ? "border-transparent bg-gradient-warm text-primary-foreground shadow-warm hover:opacity-90"
                : "border-border bg-background hover:border-primary hover:text-primary"
            }`}
          >
            <Flame className={`h-4 w-4 ${voted ? "fill-current" : ""}`} />
            <span className="text-xs font-semibold tabular-nums">{count}</span>
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-muted/60 p-3 font-mono text-xs leading-relaxed text-foreground/80 line-clamp-3">
          {prompt.content}
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <UserIcon className="h-3 w-3" />
            {prompt.author_name || "Anonymous"}
          </span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 rounded-md px-2 py-1 hover:bg-muted hover:text-foreground"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </Link>
    </motion.div>
  );
}
