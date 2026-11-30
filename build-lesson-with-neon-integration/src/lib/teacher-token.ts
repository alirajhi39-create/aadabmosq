const STORAGE_KEY = "mosque_lesson_teacher_token";

let memToken: string | null = null;

export class UnauthorizedError extends Error {
  constructor() {
    super("unauthorized");
    this.name = "UnauthorizedError";
  }
}

export function getStoredTeacherToken(): string | null {
  if (memToken) return memToken;
  if (typeof window === "undefined") return null;
  try {
    const val =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.sessionStorage.getItem(STORAGE_KEY);
    if (val) memToken = val;
    return val;
  } catch {
    return null;
  }
}

export function saveTeacherToken(token: string): void {
  memToken = token;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, token);
  } catch {}
  try {
    window.sessionStorage.setItem(STORAGE_KEY, token);
  } catch {}
}

export function clearTeacherToken(): void {
  memToken = null;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {}
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export async function teacherFetch(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const token = getStoredTeacherToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(url, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });
  if (res.status === 401) {
    throw new UnauthorizedError();
  }
  return res;
}
