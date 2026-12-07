"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type {
  AnalyticsData,
  BookingRequest,
  Campus,
  ConflictItem,
  Course,
  EnrichedAllocation,
  Room,
  RoomIssue,
  User,
} from "@/lib/types";

export interface BootstrapData {
  user: User;
  users: User[];
  rooms: Room[];
  courses: Course[];
  allocations: EnrichedAllocation[];
  conflicts: ConflictItem[];
  requests: BookingRequest[];
  issues: RoomIssue[];
  analytics: AnalyticsData;
}

interface ToastMessage {
  id: string;
  tone: "success" | "error" | "info";
  text: string;
}

interface SpaceOpsContextValue {
  data: BootstrapData | null;
  loading: boolean;
  error: string | null;
  campusFilter: "All" | Campus;
  setCampusFilter: (c: "All" | Campus) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  refresh: () => Promise<void>;
  switchUser: (userId: string) => Promise<void>;
  notify: (text: string, tone?: "success" | "error" | "info") => void;
}

const SpaceOpsContext = createContext<SpaceOpsContextValue | null>(null);

export function SpaceOpsProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [campusFilter, setCampusFilter] = useState<"All" | Campus>("All");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const stored =
      typeof window !== "undefined"
        ? (localStorage.getItem("nwu-spaceops-theme") as "light" | "dark" | null)
        : null;
    if (stored === "dark" || stored === "light") {
      setTheme(stored);
      document.documentElement.setAttribute("data-theme", stored);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("nwu-spaceops-theme", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const notify = useCallback(
    (text: string, tone: "success" | "error" | "info" = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, tone, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load NWU SpaceOps data.");
      const json = (await res.json()) as BootstrapData;
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const switchUser = useCallback(
    async (userId: string) => {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        await refresh();
        const target = data?.users.find((u) => u.id === userId);
        if (target) {
          notify(`Switched active session to ${target.name} (${target.role})`, "info");
        }
      }
    },
    [data?.users, notify, refresh]
  );

  return (
    <SpaceOpsContext.Provider
      value={{
        data,
        loading,
        error,
        campusFilter,
        setCampusFilter,
        theme,
        toggleTheme,
        refresh,
        switchUser,
        notify,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="rounded-md border px-3.5 py-2.5 text-[13px] font-medium animate-drawer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor:
                  t.tone === "error"
                    ? "var(--status-danger-border)"
                    : t.tone === "success"
                      ? "var(--status-success-border)"
                      : "var(--border-strong)",
                color:
                  t.tone === "error"
                    ? "var(--status-danger)"
                    : t.tone === "success"
                      ? "var(--status-success)"
                      : "var(--text-primary)",
                boxShadow: "var(--shadow-popover)",
              }}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </SpaceOpsContext.Provider>
  );
}

export function useSpaceOps() {
  const ctx = useContext(SpaceOpsContext);
  if (!ctx) {
    throw new Error("useSpaceOps must be used inside SpaceOpsProvider");
  }
  return ctx;
}

