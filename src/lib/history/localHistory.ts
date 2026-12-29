export type HistoryEntryKind = "generic" | "ask" | "chat" | "scan";

export interface WorkspaceHistoryItem {
  id: string;
  kind: HistoryEntryKind;
  title: string;
  query: string;
  summary: string;
  payload?: unknown;
  createdAt: string;
}

const STORAGE_PREFIX = "prescription_ai_history_";
const MAX_ITEMS = 40;
const HISTORY_EVENT = "prescription-ai-history-updated";

function storageKeyForUser(userId?: string | null): string {
  const scope = userId && userId.trim() ? userId.trim() : "guest";
  return `${STORAGE_PREFIX}${scope}`;
}

export function loadWorkspaceHistory(
  userId?: string | null
): WorkspaceHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKeyForUser(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function saveWorkspaceHistoryItem(
  item: Omit<WorkspaceHistoryItem, "id" | "createdAt">,
  userId?: string | null
): WorkspaceHistoryItem[] {
  if (typeof window === "undefined") return [];
  const current = loadWorkspaceHistory(userId);
  const nextItem: WorkspaceHistoryItem = {
    ...item,
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [nextItem, ...current].slice(0, MAX_ITEMS);
  try {
    window.localStorage.setItem(
      storageKeyForUser(userId),
      JSON.stringify(updated)
    );
    window.dispatchEvent(new CustomEvent(HISTORY_EVENT));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function deleteWorkspaceHistoryItem(
  id: string,
  userId?: string | null
): WorkspaceHistoryItem[] {
  if (typeof window === "undefined") return [];
  const updated = loadWorkspaceHistory(userId).filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(
      storageKeyForUser(userId),
      JSON.stringify(updated)
    );
    window.dispatchEvent(new CustomEvent(HISTORY_EVENT));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearWorkspaceHistory(userId?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKeyForUser(userId));
    window.dispatchEvent(new CustomEvent(HISTORY_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function subscribeWorkspaceHistory(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(HISTORY_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(HISTORY_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
