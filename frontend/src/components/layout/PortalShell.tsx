"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  Building2,
  ChevronRight,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import type { EscalationItem, KippsStatus, PatientListItem } from "@/lib/types";
import { formatRelativeTime } from "@/lib/format";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { BrandLogo } from "@/components/ui/Primitives";

const NAV_GROUPS = [
  {
    label: "Care Operations",
    items: [
      { href: "/dashboard", label: "Operations Dashboard", icon: LayoutDashboard },
      { href: "/patients", label: "Patients Roster", icon: Users },
      { href: "/care-gaps", label: "Care Gaps Queue", icon: ClipboardCheck },
    ],
  },
  {
    label: "Agentic Engine",
    items: [
      { href: "/agent", label: "Agent Ops Centre", icon: Bot },
      { href: "/escalations", label: "Escalations", icon: AlertTriangle, showEscalationCount: true },
    ],
  },
  {
    label: "Governance & Insights",
    items: [
      { href: "/analytics", label: "Operational Analytics", icon: BarChart3 },
      { href: "/settings", label: "Hospital Settings", icon: Settings },
    ],
  },
];

interface NotificationItem {
  id: string;
  severity: string;
  title: string;
  message: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

const ROUTE_TITLES: Record<string, { section: string; label: string }> = {
  "/dashboard": { section: "Care Operations", label: "Operations Dashboard" },
  "/patients": { section: "Care Operations", label: "Patients Roster" },
  "/care-gaps": { section: "Care Operations", label: "Care Gaps Queue" },
  "/agent": { section: "Agentic Engine", label: "Agent Operations Centre" },
  "/escalations": { section: "Agentic Engine", label: "Human-in-the-Loop Escalations" },
  "/analytics": { section: "Governance", label: "Operational Analytics" },
  "/settings": { section: "Governance", label: "Hospital Settings" },
};

export function PortalShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [openEscalationsCount, setOpenEscalationsCount] = useState<number>(0);
  const [kippsStatus, setKippsStatus] = useState<KippsStatus | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [patientsCache, setPatientsCache] = useState<PatientListItem[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<NotificationItem[]>("/api/v1/settings/notifications")
      .then(setNotifications)
      .catch(() => {});
    apiFetch<EscalationItem[]>("/api/v1/escalations?status=PENDING")
      .then((rows) => setOpenEscalationsCount(rows.length))
      .catch(() => {});
    apiFetch<KippsStatus>("/api/v1/integrations/kipps/status")
      .then(setKippsStatus)
      .catch(() => {});
    apiFetch<PatientListItem[]>("/api/v1/patients")
      .then(setPatientsCache)
      .catch(() => {});
  }, [user, pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { patients: [], pages: [] };
    const patients = patientsCache
      .filter(
        (p) =>
          p.full_name.toLowerCase().includes(q) ||
          p.mrn.toLowerCase().includes(q) ||
          (p.latest_department || "").toLowerCase().includes(q)
      )
      .slice(0, 5);
    const pages = NAV_GROUPS.flatMap((g) => g.items).filter((item) =>
      item.label.toLowerCase().includes(q)
    );
    return { patients, pages };
  }, [searchQuery, patientsCache]);

  const breadcrumb = useMemo(() => {
    if (pathname.startsWith("/patients/")) {
      return { section: "Patients Roster", label: "Patient Journey" };
    }
    return ROUTE_TITLES[pathname] || { section: "Hospital Console", label: "Overview" };
  }, [pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5]">
        <div className="flex flex-col items-center gap-3.5">
          <BrandLogo />
          <p className="text-sm font-medium text-[#66756C]">Verifying authorized hospital session...</p>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const initials = user.full_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const markRead = async (id: string) => {
    try {
      await apiFetch(`/api/v1/settings/notifications/${id}/read`, { method: "POST" });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // ignore
    }
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.08em] text-[#7A8A81]">
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`group flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-all ${
                    active
                      ? "bg-[#E8F4ED] text-[#103F33] shadow-[inset_3px_0_0_#087F5B]"
                      : "text-[#475950] hover:bg-[#FAF9F5] hover:text-[#103F33]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        active ? "text-[#087F5B]" : "text-[#7A8A81] group-hover:text-[#087F5B]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.showEscalationCount && openEscalationsCount > 0 && (
                    <span className="rounded-full bg-[#FDF0ED] border border-[#F4C8C0] px-2 py-0.5 text-[11px] font-bold text-[#B84130]">
                      {openEscalationsCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF9F5] text-[#172820]">
      {/* Enterprise Left Sidebar */}
      <aside className="hidden w-[272px] shrink-0 flex-col border-r border-[#E2E8E3] bg-white lg:flex">
        {/* Top Brand + Hospital Identity */}
        <div className="border-b border-[#E2E8E3] px-5 py-4">
          <Link href="/dashboard">
            <BrandLogo subtitle="Care Resolution Platform" />
          </Link>
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#DCE8E0] bg-[#FAF9F5] px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#103F33] text-white">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#172820]">{user.hospital_name}</p>
              <p className="truncate text-[11px] text-[#66756C] font-secondary">
                Synthetic Demo · Tenant Active
              </p>
            </div>
          </div>
        </div>

        {renderNavLinks()}

        {/* Channel Status + User Profile Footer */}
        <div className="border-t border-[#E2E8E3] p-4 space-y-3">
          {kippsStatus && (
            <Link
              href="/settings"
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold transition-colors ${
                kippsStatus.is_live
                  ? "border-[#C5E3D2] bg-[#E8F4ED] text-[#087F5B]"
                  : "border-[#F2DCAA] bg-[#FDF7E8] text-[#8E6113] hover:bg-[#fcf1d4]"
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <Radio className="h-3.5 w-3.5 shrink-0" />
                {kippsStatus.is_live ? "Kipps.AI Live" : "Local Simulator Mode"}
              </span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </Link>
          )}

          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#103F33] text-xs font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#172820]">{user.full_name}</p>
                <p className="truncate text-[11px] text-[#66756C] font-secondary">
                  {user.role_display_name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              className="rounded-lg p-2 text-[#66756C] hover:bg-[#FDF0ED] hover:text-[#B84130] cursor-pointer"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#103F33]/40 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 flex w-[280px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8E3] px-5 py-4">
              <BrandLogo subtitle={user.hospital_name} />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-[#66756C]"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileNavOpen(false))}
            <div className="border-t border-[#E2E8E3] p-4">
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#F4C8C0] bg-[#FDF0ED] py-2.5 text-xs font-semibold text-[#B84130]"
              >
                <LogOut className="h-4 w-4" />
                Sign out ({user.full_name})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Enterprise Top Header with Breadcrumbs, Global Search, Notifications, Contextual CTA */}
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-4 border-b border-[#E2E8E3] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-[#E2E8E3] p-2 text-[#172820] hover:bg-[#FAF9F5] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-xs sm:flex">
              <span className="font-medium text-[#66756C]">{breadcrumb.section}</span>
              <ChevronRight className="h-3.5 w-3.5 text-[#A5B3AB]" />
              <span className="font-bold text-[#103F33]">{breadcrumb.label}</span>
            </nav>
            <span className="text-sm font-bold text-[#103F33] sm:hidden truncate">
              {breadcrumb.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Global Search */}
            <div className="relative hidden md:block w-64 xl:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7A8A81]" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search patients, MRN, or views..."
                aria-label="Global workspace search"
                className="w-full rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] py-2 pl-9 pr-3 text-xs text-[#172820] placeholder:text-[#7A8A81] focus:border-[#087F5B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F5B]/15"
              />

              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-[#E2E8E3] bg-white p-2 shadow-xl">
                  {searchResults.patients.length === 0 && searchResults.pages.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-[#66756C]">
                      No patients or pages match &ldquo;{searchQuery}&rdquo;
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {searchResults.patients.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#7A8A81]">
                            Patients
                          </p>
                          {searchResults.patients.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onMouseDown={() => {
                                setSearchQuery("");
                                setSearchOpen(false);
                                router.push(`/patients/${p.id}`);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[#E8F4ED] cursor-pointer"
                            >
                              <span className="font-semibold text-[#172820]">{p.full_name}</span>
                              <span className="font-mono text-[11px] text-[#66756C]">{p.mrn}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.pages.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#7A8A81]">
                            Console Pages
                          </p>
                          {searchResults.pages.map((pg) => (
                            <button
                              key={pg.href}
                              type="button"
                              onMouseDown={() => {
                                setSearchQuery("");
                                setSearchOpen(false);
                                router.push(pg.href);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#103F33] hover:bg-[#E8F4ED] cursor-pointer"
                            >
                              <pg.icon className="h-3.5 w-3.5 text-[#087F5B]" />
                              {pg.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              href="/agent"
              className="hidden items-center gap-1.5 rounded-xl bg-[#087F5B] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#103F33] sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Run Agent Scenario
            </Link>

            {/* Notifications Centre */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative rounded-xl border border-[#E2E8E3] bg-white p-2.5 text-[#475950] hover:bg-[#FAF9F5] cursor-pointer"
                aria-label="Open notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#E47767] px-1 text-[10px] font-bold text-white shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#E2E8E3] bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-[#E2E8E3] px-4 py-3">
                    <div>
                      <span className="text-xs font-bold text-[#172820]">Notification Centre</span>
                      <p className="text-[11px] text-[#66756C]">{unreadCount} unread alerts</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-medium text-[#66756C] hover:text-[#172820] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-96 divide-y divide-[#E2E8E3] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-[#66756C]">
                        No operational alerts right now.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            void markRead(n.id);
                            setNotifOpen(false);
                            if (n.link_url) router.push(n.link_url);
                          }}
                          className={`cursor-pointer px-4 py-3.5 transition-colors hover:bg-[#FAF9F5] ${
                            !n.is_read ? "bg-[#E8F4ED]/45" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`text-xs font-bold ${
                                n.severity === "CRITICAL" ? "text-[#B84130]" : "text-[#103F33]"
                              }`}
                            >
                              {n.title}
                            </span>
                            <span className="shrink-0 text-[10px] font-medium text-[#66756C]">
                              {formatRelativeTime(n.created_at)}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-[#66756C] font-secondary">
                            {n.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1560px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
