"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  Settings,
  Upload,
  User,
  X,
} from "lucide-react";
import { getUserInitials, useApp } from "@/context/AppContext";

const sidebarItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Upload Prescription", href: "/dashboard/upload", icon: Upload },
  { label: "My Prescriptions", href: "/dashboard/history", icon: History },
  { label: "Latest Results", href: "/dashboard/results", icon: FileText },
  { label: "Medicine Information", href: "/dashboard/medicines", icon: Pill },
  { label: "Profile", href: "/dashboard/profile", icon: User },
  { label: "Settings", href: "/dashboard/profile?tab=settings", icon: Settings },
];

export function DashboardShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isConfigured,
    isLoadingAuth,
    isAuthenticated,
    authUser,
    profile,
    signOut,
  } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  const displayName =
    profile?.full_name?.trim() ||
    authUser?.user_metadata?.full_name ||
    authUser?.email ||
    "Account";
  const displayRole = profile?.role === "admin" ? "Administrator" : "Patient Account";
  const initials = getUserInitials(displayName);
  const isAdmin = profile?.role === "admin";

  return (
    <div className="flex min-h-screen bg-[#080E1B] text-[#F1F5FA]">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden shrink-0 flex-col border-r border-[#24364D] bg-[#0D1628] transition-all duration-300 lg:flex ${
          collapsed ? "w-20" : "w-68"
        }`}
      >
        <div className="flex h-18 items-center justify-between border-b border-[#24364D] px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B] shadow-md shadow-[#20BFD5]/20">
              <Activity className="h-5 w-5 stroke-[2.4]" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="text-base font-bold text-[#F1F5FA]">
                  Prescription <span className="text-[#20BFD5]">AI</span>
                </span>
                <p className="text-[10px] font-medium uppercase tracking-wider text-[#A7B5C9]">
                  Healthcare Portal
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="rounded-lg p-1.5 text-[#A7B5C9] hover:bg-[#172840] hover:text-[#F1F5FA]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const baseHref = item.href.split("?")[0];
            const active =
              baseHref === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(baseHref) && !item.href.includes("?");
            return (
              <Link
                key={item.label}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "border border-[#20BFD5]/35 bg-[#172840] text-[#F1F5FA] shadow-md shadow-[#20BFD5]/10"
                    : "text-[#A7B5C9] hover:bg-[#121F33] hover:text-[#F1F5FA]"
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 ${
                    active
                      ? "text-[#20BFD5]"
                      : "text-[#A7B5C9] group-hover:text-[#20BFD5]"
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          {isAdmin && (
            <>
              <Link
                href="/admin"
                title={collapsed ? "Admin Dashboard" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  pathname === "/admin"
                    ? "border border-[#398BFF]/40 bg-[#172840] text-[#F1F5FA]"
                    : "text-[#A7B5C9] hover:bg-[#121F33] hover:text-[#F1F5FA]"
                }`}
              >
                <LayoutDashboard className="h-4.5 w-4.5 shrink-0 text-[#398BFF]" />
                {!collapsed && (
                  <span className="truncate">Admin Dashboard</span>
                )}
              </Link>
              <Link
                href="/admin/medicines"
                title={collapsed ? "Admin Catalog" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  pathname.startsWith("/admin/medicines")
                    ? "border border-[#398BFF]/40 bg-[#172840] text-[#F1F5FA]"
                    : "text-[#A7B5C9] hover:bg-[#121F33] hover:text-[#F1F5FA]"
                }`}
              >
                <Database className="h-4.5 w-4.5 shrink-0 text-[#398BFF]" />
                {!collapsed && <span className="truncate">Admin Catalog</span>}
              </Link>
            </>
          )}
        </nav>

        <div className="border-t border-[#24364D] p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/10"
          >
            <LogOut className="h-4.5 w-4.5 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#080E1B]/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="relative z-10 flex h-full w-72 flex-col border-r border-[#24364D] bg-[#0D1628] shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-[#24364D] px-4">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B]">
                    <Activity className="h-4.5 w-4.5" />
                  </div>
                  <span className="font-bold text-[#F1F5FA]">
                    Prescription AI
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[#A7B5C9]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 p-3">
                {sidebarItems.map((item) => {
                  const Icon = item.icon;
                  const baseHref = item.href.split("?")[0];
                  const active =
                    baseHref === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(baseHref);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        active
                          ? "border border-[#20BFD5]/35 bg-[#172840] text-[#F1F5FA]"
                          : "text-[#A7B5C9] hover:bg-[#121F33]"
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5 text-[#20BFD5]" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                {isAdmin && (
                  <>
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#A7B5C9] hover:bg-[#121F33]"
                    >
                      <LayoutDashboard className="h-4.5 w-4.5 text-[#398BFF]" />
                      <span>Admin Dashboard</span>
                    </Link>
                    <Link
                      href="/admin/medicines"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#A7B5C9] hover:bg-[#121F33]"
                    >
                      <Database className="h-4.5 w-4.5 text-[#398BFF]" />
                      <span>Admin Catalog</span>
                    </Link>
                  </>
                )}
              </nav>
              <div className="border-t border-[#24364D] p-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void handleLogout();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10"
                >
                  <LogOut className="h-4.5 w-4.5" />
                  <span>Logout</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-18 items-center justify-between border-b border-[#24364D] bg-[#080E1B]/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar"
              className="rounded-xl border border-[#24364D] bg-[#121F33] p-2 text-[#F1F5FA] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-[#F1F5FA] sm:text-xl">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden text-xs text-[#A7B5C9] sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {actions}
            <Link
              href="/dashboard/profile"
              className="flex items-center gap-2.5 rounded-2xl border border-[#24364D] bg-[#121F33] px-2.5 py-1.5 transition hover:border-[#20BFD5]/50"
            >
              {profile?.avatar_signed_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_signed_url}
                  alt={displayName}
                  className="h-8 w-8 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-xs font-bold text-[#080E1B]">
                  {initials}
                </div>
              )}
              <div className="hidden text-left md:block">
                <p className="text-xs font-semibold text-[#F1F5FA]">
                  {displayName}
                </p>
                <p className="text-[10px] text-[#A7B5C9]">{displayRole}</p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {!isConfigured ? (
            <div className="glass-card mx-auto max-w-2xl rounded-3xl border border-red-500/35 p-8 text-center">
              <AlertCircle className="mx-auto h-11 w-11 text-red-400" />
              <h2 className="mt-4 text-xl font-bold text-[#F1F5FA]">
                Backend Configuration Required
              </h2>
              <p className="mt-2 text-sm text-[#A7B5C9]">
                Supabase environment variables are not configured yet. Please add
                your Supabase URL and Publishable Key in <code>.env.local</code>{" "}
                following <code>SETUP.md</code>, then restart the server.
              </p>
            </div>
          ) : !isLoadingAuth && !isAuthenticated ? (
            <div className="glass-card mx-auto max-w-xl rounded-3xl p-8 text-center">
              <AlertCircle className="mx-auto h-11 w-11 text-[#20BFD5]" />
              <h2 className="mt-4 text-xl font-bold text-[#F1F5FA]">
                Sign In Required
              </h2>
              <p className="mt-2 text-sm text-[#A7B5C9]">
                Please sign in with your Prescription AI account to access your
                prescriptions, uploads, and profile.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  href="/login"
                  className="rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B]"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl border border-[#24364D] bg-[#121F33] px-5 py-2.5 text-sm font-semibold text-[#F1F5FA]"
                >
                  Create Account
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
