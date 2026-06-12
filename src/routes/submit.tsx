import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Sparkles } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import type { Category } from "@/lib/types";

export const Route = createFileRoute("/submit")({
  head: () => ({ meta: [{ title: "Submit a prompt — PromptHive" }] }),
  component: SubmitPage,
});

const schema = z.object({
  title: z.string().trim().min(3, "Title too short").max(120),
  description: z.string().trim().max(300).optional(),
  content: z.string().trim().min(10, "Prompt is too short").max(5000),
  category_id: z.string().uuid("Pick a category"),
  author_name: z.string().trim().max(60).optional(),
  tags: z.string().max(200).optional(),
});

function SubmitPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return data as Category[];
    },
  });

  const [form, setForm] = useState({
    title: "",
    description: "",
    content: "",
    category_id: "",
    author_name: "",
    tags: "",
  });

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    setSubmitting(true);
    const tags = parsed.data.tags
      ? parsed.data.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 8)
      : [];

    const { data, error } = await supabase
      .from("prompts")
      .insert({
        title: parsed.data.title,
        description: parsed.data.description || null,
        content: parsed.data.content,
        category_id: parsed.data.category_id,
        user_id: user?.id ?? null,
        author_name: user?.email?.split("@")[0] ?? parsed.data.author_name ?? null,
        tags,
      })
      .select("id")
      .single();

    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Prompt shared! 🎉");
    navigate({ to: "/prompts/$id", params: { id: data.id } });
  };

  return (
    <Layout>
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3 w-3 text-primary" /> {user ? "Signed in" : "Submitting as guest"}
          </div>
          <h1 className="mt-3 font-display text-4xl font-semibold">Share a prompt</h1>
          <p className="mt-1 text-muted-foreground">Help others by contributing a prompt that worked well for you.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-card">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input id="title" value={form.title} onChange={update("title")} maxLength={120} className="mt-1.5 rounded-xl" placeholder="e.g. Senior product reviewer feedback" />
          </div>

          <div>
            <Label htmlFor="category">Category *</Label>
            <select
              id="category"
              value={form.category_id}
              onChange={update("category_id")}
              className="mt-1.5 flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Choose a category…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="description">Short description</Label>
            <Input id="description" value={form.description} onChange={update("description")} maxLength={300} className="mt-1.5 rounded-xl" placeholder="One line about what this prompt does" />
          </div>

          <div>
            <Label htmlFor="content">Prompt content *</Label>
            <Textarea id="content" value={form.content} onChange={update("content")} maxLength={5000} rows={10} className="mt-1.5 rounded-xl font-mono text-sm" placeholder="Paste your prompt here…" />
            <p className="mt-1 text-xs text-muted-foreground">{form.content.length}/5000</p>
          </div>

          <div>
            <Label htmlFor="tags">Tags <span className="text-muted-foreground">(comma-separated, optional)</span></Label>
            <Input id="tags" value={form.tags} onChange={update("tags")} maxLength={200} className="mt-1.5 rounded-xl" placeholder="gpt, review, marketing" />
          </div>

          {!user && (
            <div>
              <Label htmlFor="author">Your name <span className="text-muted-foreground">(optional)</span></Label>
              <Input id="author" value={form.author_name} onChange={update("author_name")} maxLength={60} className="mt-1.5 rounded-xl" placeholder="Anonymous" />
            </div>
          )}

          <Button type="submit" disabled={submitting} className="w-full rounded-xl bg-gradient-warm shadow-warm hover:opacity-90">
            {submitting ? "Sharing…" : "Share prompt"}
          </Button>
        </form>
      </div>
    </Layout>
  );
}
