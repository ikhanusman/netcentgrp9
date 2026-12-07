"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  XCircle,
} from "lucide-react";

export type PillTone = "success" | "warning" | "danger" | "info" | "neutral";

interface StatusPillProps {
  tone: PillTone;
  label: string;
  compact?: boolean;
}

export function StatusPill({ tone, label, compact = false }: StatusPillProps) {
  const styles: Record<
    PillTone,
    { bg: string; border: string; text: string; icon: React.ReactNode }
  > = {
    success: {
      bg: "var(--status-success-bg)",
      border: "var(--status-success-border)",
      text: "var(--status-success)",
      icon: <CheckCircle2 className="h-3 w-3 shrink-0" />,
    },
    warning: {
      bg: "var(--status-warning-bg)",
      border: "var(--status-warning-border)",
      text: "var(--status-warning)",
      icon: <Clock className="h-3 w-3 shrink-0" />,
    },
    danger: {
      bg: "var(--status-danger-bg)",
      border: "var(--status-danger-border)",
      text: "var(--status-danger)",
      icon: <AlertTriangle className="h-3 w-3 shrink-0" />,
    },
    info: {
      bg: "var(--status-info-bg)",
      border: "var(--status-info-border)",
      text: "var(--status-info)",
      icon: <Info className="h-3 w-3 shrink-0" />,
    },
    neutral: {
      bg: "var(--bg-subtle)",
      border: "var(--border-subtle)",
      text: "var(--text-secondary)",
      icon: <XCircle className="h-3 w-3 shrink-0 opacity-60" />,
    },
  };

  const s = styles[tone];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-[12px]"
      }`}
      style={{
        backgroundColor: s.bg,
        borderColor: s.border,
        color: s.text,
      }}
    >
      {s.icon}
      <span>{label}</span>
    </span>
  );
}

