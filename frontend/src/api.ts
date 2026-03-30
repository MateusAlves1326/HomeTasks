import type { AuthResponse, FamilyResponse, Task } from "./types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const method = options.method || "GET";
  const url = `${API_URL}${path}`;

  console.log("[API:request]", {
    method,
    url,
    hasToken: Boolean(token),
    body: options.body || null
  });

  const response = await fetch(url, {
    ...options,
    headers
  });

  const responseText = await response.text();

  console.log("[API:response]", {
    method,
    url,
    status: response.status,
    statusText: response.statusText,
    body: responseText || "<empty>"
  });

  if (!response.ok) {
    let payload: Record<string, unknown> = {};

    if (responseText) {
      try {
        payload = JSON.parse(responseText) as Record<string, unknown>;
      } catch {
        throw new Error(`Request failed with status ${response.status}. Non-JSON response: ${responseText}`);
      }
    }

    throw new Error((payload.error as string) || `Request failed with status ${response.status}`);
  }

  if (!responseText || response.status === 204) {
    return undefined as T;
  }

  try {
    return JSON.parse(responseText) as T;
  } catch {
    throw new Error(`Expected JSON response but got: ${responseText}`);
  }
}

export function register(name: string, email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password })
  });
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
}

export function getFamily(token: string): Promise<FamilyResponse> {
  return request<FamilyResponse>("/api/families/me", {}, token);
}

export function createMember(
  token: string,
  payload: { name: string; email: string; password: string; role: "parent" | "child" }
): Promise<void> {
  return request<void>(
    "/api/families/me/members",
    {
      method: "POST",
      body: JSON.stringify(payload)
    },
    token
  );
}

export function listTasks(token: string): Promise<Task[]> {
  return request<Task[]>("/api/tasks", {}, token);
}

export function createTask(
  token: string,
  payload: { title: string; description?: string; responsible_id: number; due_at: string }
): Promise<Task> {
  return request<Task>(
    "/api/tasks",
    {
      method: "POST",
      body: JSON.stringify(payload)
    },
    token
  );
}

export function completeTask(token: string, id: number): Promise<{ message: string }> {
  return request<{ message: string }>(
    `/api/tasks/${id}/complete`,
    {
      method: "PATCH"
    },
    token
  );
}
