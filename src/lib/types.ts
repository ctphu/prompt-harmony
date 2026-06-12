export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
};

export type Prompt = {
  id: string;
  title: string;
  description: string | null;
  content: string;
  category_id: string | null;
  user_id: string | null;
  author_name: string | null;
  tags: string[];
  vote_count: number;
  created_at: string;
  updated_at: string;
  category?: Category | null;
};
