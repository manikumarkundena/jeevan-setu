"use client";

import React from "react";
import { AlertTriangle, Inbox, RefreshCw, X } from "lucide-react";
import { humanizeCode } from "@/lib/format";

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "soft-blue";
  size?: "sm" | "md" | "lg";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#087F5B]/30 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer whitespace-nowrap";
  const variants = {
    primary:
      "bg-[#087F5B] text-white shadow-[0_1px_2px_rgba(16,63,51,0.18)] hover:bg-[#103F33]",
    secondary: "bg-[#E8F4ED] text-[#103F33] hover:bg-[#d5ebde]",
    "soft-blue": "bg-[#EAF1F7] text-[#1D4463] hover:bg-[#dce8f2]",
    outline:
      "border border-[#D8E1DB] bg-white text-[#172820] hover:border-[#087F5B]/40 hover:bg-[#FAF9F5]",
    danger: "bg-[#C94F3D] text-white hover:bg-[#a93f2f]",
    ghost: "text-[#66756C] hover:bg-[#E8F4ED] hover:text-[#103F33]",
  };
  const sizes = {
    sm: "px-3.5 py-2 text-xs",
    md: "px-4 py-2.5 text-sm",
    lg: "px-6 py-3 text-sm",
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({
  className = "",
  elevated = false,
  children,
}: {
  className?: string;
  elevated?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border border-[#E2E8E3] bg-white ${
        elevated
          ? "shadow-[0_10px_30px_-10px_rgba(16,63,51,0.10)]"
          : "shadow-[0_1px_3px_rgba(16,63,51,0.04)]"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function StatusPill({
  status,
  dot = true,
}: {
  status: string | null | undefined;
  dot?: boolean;
}) {
  const s = (status || "UNKNOWN").toUpperCase();
  let styles = "bg-[#F3F5F3] text-[#4C5B53] border-[#E2E8E3]";
  let dotColor = "bg-[#66756C]";

  if (
    [
      "RESOLVED",
      "COMPLETED",
      "APPROVED",
      "CONFIRMED",
      "SUCCEEDED",
      "ACTIVE",
      "LOW",
      "OPERATIONAL",
      "KIPPS_LIVE",
    ].includes(s)
  ) {
    styles = "bg-[#E8F4ED] text-[#087F5B] border-[#C5E3D2]";
    dotColor = "bg-[#14A477]";
  } else if (
    [
      "CRITICAL",
      "URGENT",
      "ESCALATED",
      "FAILED",
      "DENIED",
      "REJECTED",
      "MISSED",
      "SYMPTOM_ALERT",
      "CLINICAL_SYMPTOM_URGENT",
    ].includes(s)
  ) {
    styles = "bg-[#FDF0ED] text-[#B84130] border-[#F4C8C0]";
    dotColor = "bg-[#E47767]";
  } else if (
    [
      "HIGH",
      "PENDING",
      "OVERDUE",
      "AT_RISK",
      "ACTION_PENDING_APPROVAL",
      "PENDING_APPROVAL",
      "FINANCIAL",
      "FINANCIAL_BARRIER",
      "ACKNOWLEDGED",
      "MEDIUM",
      "LOCAL_SIMULATOR",
    ].includes(s)
  ) {
    styles = "bg-[#FDF7E8] text-[#8E6113] border-[#F2DCAA]";
    dotColor = "bg-[#E7B45A]";
  } else if (
    [
      "IN_PROGRESS",
      "PATIENT_CONTACTED",
      "BARRIER_IDENTIFIED",
      "ACTION_PLANNED",
      "ACTION_EXECUTED",
      "VERIFICATION_PENDING",
      "SCHEDULED",
      "AVAILABILITY",
      "APPOINTMENT_APPROVAL",
    ].includes(s)
  ) {
    styles = "bg-[#EAF1F7] text-[#1D4E75] border-[#CDE0EE]";
    dotColor = "bg-[#3B82B6]";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${styles}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />}
      {humanizeCode(s)}
    </span>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-[#E6ECE7] ${className}`} />;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D3DDD6] bg-[#FAF9F5] px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F4ED] text-[#087F5B]">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="mt-3.5 text-sm font-semibold text-[#172820]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#66756C] font-secondary">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#F4C8C0] bg-[#FDF0ED] px-6 py-10 text-center">
      <AlertTriangle className="h-6 w-6 text-[#B84130]" />
      <h3 className="mt-2.5 text-sm font-semibold text-[#172820]">Unable to load data</h3>
      <p className="mt-1 max-w-md text-xs text-[#66756C] font-secondary">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#103F33]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className={`w-full ${maxWidth} rounded-2xl border border-[#E2E8E3] bg-white shadow-2xl`}>
        <div className="flex items-start justify-between border-b border-[#E2E8E3] px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#172820]">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#66756C] font-secondary">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#66756C] hover:bg-[#FAF9F5] hover:text-[#172820] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  confirmVariant = "primary",
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  confirmVariant?: "primary" | "danger";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <p className="text-sm leading-relaxed text-[#46574E] font-secondary">{description}</p>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant={confirmVariant} onClick={onConfirm} disabled={busy}>
          {busy ? "Processing..." : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function BrandLogo({
  inverted = false,
  subtitle,
}: {
  inverted?: boolean;
  subtitle?: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          inverted
            ? "bg-white/[0.12] border border-white/20 text-[#14A477]"
            : "bg-gradient-to-br from-[#087F5B] to-[#103F33] text-white shadow-[0_4px_12px_rgba(8,127,91,0.28)]"
        }`}
      >
        <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M4 15.5h4.2l2.3-6.5 3.6 10.5 2.7-6.2 1.8 2.2H24"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="22.5" cy="8.5" r="2.2" fill={inverted ? "#E7B45A" : "#E8F4ED"} />
        </svg>
      </div>
      <div className="min-w-0 leading-tight">
        <span
          className={`block text-[17px] font-bold tracking-tight ${
            inverted ? "text-white" : "text-[#103F33]"
          }`}
        >
          JeevanSetu
        </span>
        {subtitle && (
          <span
            className={`block truncate text-[11px] font-medium font-secondary ${
              inverted ? "text-[#C9DFD4]" : "text-[#66756C]"
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
