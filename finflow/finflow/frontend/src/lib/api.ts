import { storage } from "@/src/utils/storage";

const API_BASE = `${process.env.EXPO_PUBLIC_BACKEND_URL ?? ""}/api`;
const TOKEN_KEY = "finflow.token";

export async function getToken(): Promise<string | null> {
  return await storage.secureGet<string>(TOKEN_KEY, "");
}

export async function setToken(t: string | null) {
  if (t === null || t === "") await storage.secureRemove(TOKEN_KEY);
  else await storage.secureSet(TOKEN_KEY, t);
}

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    const msg = (body && (body.detail || body.message)) || `Request failed (${res.status})`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return body as T;
}

export type User = {
  id: string;
  name: string;
  email: string;
  plan: "free" | "premium" | "pro";
  created_at: string;
};

export type Transaction = {
  id: string;
  amount: number;
  type: "income" | "expense";
  category_id: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
  note?: string;
  date: string;
};

export type Category = {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: "income" | "expense";
};

export type Summary = {
  month: string;
  income: number;
  expense: number;
  net: number;
  balance: number;
  category_breakdown: { category_id: string; name: string; color: string; total: number }[];
  trend: { month: string; income: number; expense: number; net: number }[];
};

export type Budget = {
  id: string;
  category_id: string;
  category_name?: string;
  amount: number;
  month: string;
  spent: number;
};
