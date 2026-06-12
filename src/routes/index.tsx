import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { Search, Sparkles, TrendingUp, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { PromptCard } from "@/components/PromptCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Category, Prompt } from "@/lib/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PromptHive — Discover the best AI prompts" },
      { name: "description", content: "Browse, vote, and share AI prompts by category. No account needed to upvote — just dive in." },
    ],
  }),
  component: HomePage,
});

type SortMode = "hot" | "new";

function HomePage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<SortMode>("hot");

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return data as Category[];
    },
  });

  const { data: prompts = [], isLoading } = useQuery({
    queryKey: ["prompts", sort],
    queryFn: async () => {
      const orderCol = sort === "hot" ? "vote_count" : "created_at";
      const { data, error } = await supabase
        .from("prompts")
        .select("*, category:categories(*)")
        .order(orderCol, { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as Prompt[];
    },
  });

  const filtered = useMemo(() => {
    return prompts.filter((p) => {
      if (activeCategory && p.category_id !== activeCategory) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [prompts, activeCategory, search]);

  return (
    <Layout>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-16 sm:px-6 sm:pt-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto max-w-3xl text-center"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
              <Sparkles className="h-3 w-3 text-primary" />
              A warm home for great prompts
            </span>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.05] sm:text-6xl md:text-7xl">
              The prompts that{" "}
              <span className="text-gradient-warm italic">spark</span> your work.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              Collect, organize, and upvote AI prompts by category. Sign in to save your own —
              or just browse and vote, no account needed.
            </p>

            <div className="mx-auto mt-8 flex max-w-xl items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search prompts, ideas, keywords…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-12 rounded-full border-border/80 bg-card pl-11 pr-4 shadow-card focus-visible:ring-primary"
                />
              </div>
              <Link to="/submit">
                <Button size="lg" className="h-12 rounded-full bg-gradient-warm px-6 shadow-warm hover:opacity-90">
                  Share yours
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveCategory(null)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-all ${
              activeCategory === null
                ? "border-transparent bg-foreground text-background"
                : "border-border bg-card hover:border-foreground/40"
            }`}
          >
            All
          </button>
          {categories.map((c) => {
            const active = activeCategory === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setActiveCategory(active ? null : c.id)}
                className="rounded-full border px-4 py-1.5 text-sm font-medium transition-all"
                style={
                  active
                    ? { borderColor: "transparent", background: c.color ?? "var(--flame)", color: "white" }
                    : { borderColor: "var(--border)", background: "var(--card)" }
                }
              >
                {c.name}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? "prompt" : "prompts"}
          </p>
          <div className="flex items-center gap-1 rounded-full border border-border bg-card p-1">
            <button
              onClick={() => setSort("hot")}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                sort === "hot" ? "bg-gradient-warm text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              <TrendingUp className="h-3 w-3" /> Hot
            </button>
            <button
              onClick={() => setSort("new")}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                sort === "new" ? "bg-gradient-warm text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              <Clock className="h-3 w-3" /> New
            </button>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-56 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-muted-foreground" />
            <h3 className="mt-4 font-display text-xl font-semibold">No prompts yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">Be the first to share one.</p>
            <Link to="/submit">
              <Button className="mt-4 rounded-full bg-gradient-warm shadow-warm hover:opacity-90">
                Submit a prompt
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <PromptCard key={p.id} prompt={p} />
            ))}
          </div>
        )}
      </section>
    </Layout>
  );
}
