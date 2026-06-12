const KEY = "pm_voted_prompts_v1";

function read(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function write(set: Set<string>) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(Array.from(set)));
}

export function hasVoted(id: string): boolean {
  return read().has(id);
}

export function markVoted(id: string) {
  const s = read();
  s.add(id);
  write(s);
}

export function unmarkVoted(id: string) {
  const s = read();
  s.delete(id);
  write(s);
}
