import { Link, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Sparkles, Plus, LogOut, User as UserIcon } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const router = useRouter();

  return (
    <div className="min-h-screen bg-background bg-glow">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="group flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-warm shadow-warm">
              <Sparkles className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <div className="font-display text-xl font-semibold tracking-tight">
              Prompt<span className="text-gradient-warm">Hive</span>
            </div>
          </Link>

          <nav className="flex items-center gap-2">
            <Link to="/submit">
              <Button variant="default" size="sm" className="gap-1.5 rounded-full bg-gradient-warm shadow-warm hover:opacity-90">
                <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Submit prompt</span>
              </Button>
            </Link>
            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm sm:flex">
                  <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="max-w-[120px] truncate">{user.email}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={async () => {
                    await signOut();
                    router.invalidate();
                  }}
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Link to="/auth">
                <Button variant="outline" size="sm" className="rounded-full">
                  Sign in
                </Button>
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main>{children}</main>

      <footer className="mt-20 border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
        <p>Built for collecting, voting & sharing great prompts ✨</p>
      </footer>
    </div>
  );
}
