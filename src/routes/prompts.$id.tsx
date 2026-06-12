import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Flame, Copy, Check, Trash2, User as UserIcon, Calendar } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { hasVoted, markVoted, unmarkVoted } from "@/lib/votes";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import type { Prompt } from "@/lib/types";

export const Route = createFileRoute("/prompts/$id")({
  component: PromptDetail,
});

function PromptDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["prompt", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prompts")
        .select("*, category:categories(*)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as Prompt | null;
    },
  });

  const [voted, setVoted] = useState(() => hasVoted(id));
  const [count, setCount] = useState<number | null>(null);
  const currentCount = count ?? data?.vote_count ?? 0;

  const vote = async () => {
    const delta = voted ? -1 : 1;
    const prevVoted = voted;
    const prevCount = currentCount;
    setVoted(!voted);
    setCount(Math.max(0, currentCount + delta));
    const { data: newCount, error } = await supabase.rpc("vote_prompt", { prompt_id: id, delta });
    if (error) {
      setVoted(prevVoted);
      setCount(prevCount);
      toast.error("Couldn't vote");
    } else {
      if (prevVoted) unmarkVoted(id); else markVoted(id);
      if (typeof newCount === "number") setCount(newCount);
    }
  };

  const copy = async () => {
    if (!data) return;
    await navigator.clipboard.writeText(data.content);
    setCopied(true);
    toast.success("Prompt copied");
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDelete = async () => {
    if (!confirm("Delete this prompt?")) return;
    const { error } = await supabase.from("prompts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    navigate({ to: "/" });
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl px-4 py-10">
          <div className="h-64 animate-pulse rounded-3xl bg-muted" />
        </div>
      </Layout>
    );
  }

  if (error || !data) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="font-display text-3xl font-semibold">Prompt not found</h1>
          <Link to="/" className="mt-4 inline-block text-primary hover:underline">← Back home</Link>
        </div>
      </Layout>
    );
  }

  const accent = data.category?.color ?? "var(--flame)";
  const isOwner = user && data.user_id === user.id;

  return (
    <Layout>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to all prompts
        </Link>

        <motion.article
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-3xl border border-border bg-card shadow-card"
        >
          <div className="h-1.5" style={{ background: accent }} />
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex-1">
                {data.category && (
                  <Badge variant="secondary" className="rounded-full" style={{ color: accent }}>
                    {data.category.name}
                  </Badge>
                )}
                <h1 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">
                  {data.title}
                </h1>
                {data.description && (
                  <p className="mt-2 text-muted-foreground">{data.description}</p>
                )}
              </div>

              <button
                onClick={vote}
                title={voted ? "Click to remove your vote" : "Upvote"}
                className={`flex flex-col items-center gap-1 rounded-2xl border px-5 py-3 transition-all ${
                  voted
                    ? "border-transparent bg-gradient-warm text-primary-foreground shadow-warm hover:opacity-90"
                    : "border-border bg-background hover:border-primary hover:text-primary"
                }`}
              >
                <Flame className={`h-5 w-5 ${voted ? "fill-current" : ""}`} />
                <span className="text-lg font-semibold tabular-nums">{currentCount}</span>
                <span className="text-[10px] uppercase tracking-wider opacity-80">votes</span>
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><UserIcon className="h-3.5 w-3.5" />{data.author_name || "Anonymous"}</span>
              <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{new Date(data.created_at).toLocaleDateString()}</span>
            </div>

            {data.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {data.tags.map((t) => (
                  <span key={t} className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">#{t}</span>
                ))}
              </div>
            )}

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">The prompt</h2>
                <Button variant="outline" size="sm" onClick={copy} className="gap-1.5 rounded-full">
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <pre className="mt-3 max-h-[60vh] overflow-auto whitespace-pre-wrap rounded-2xl bg-muted/70 p-5 font-mono text-sm leading-relaxed text-foreground">
                {data.content}
              </pre>
            </div>

            {isOwner && (
              <div className="mt-6 flex justify-end border-t border-border pt-4">
                <Button variant="ghost" size="sm" onClick={handleDelete} className="text-destructive hover:text-destructive">
                  <Trash2 className="mr-1.5 h-4 w-4" /> Delete prompt
                </Button>
              </div>
            )}
          </div>
        </motion.article>
      </div>
    </Layout>
  );
}
