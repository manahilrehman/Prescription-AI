"use client";

/**
 * USER PROFILE & SETTINGS PAGE (/dashboard/profile)
 * Handles profile editing, avatar upload, password update, privacy preferences, and account deletion.
 */

import React, { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  Camera,
  Check,
  KeyRound,
  Lock,
  LogOut,
  Settings as SettingsIcon,
  Shield,
  Trash2,
  User,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Modal } from "@/components/ui/Modal";
import { getUserInitials, useApp } from "@/context/AppContext";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

function ProfileSettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    authUser,
    profile,
    settings,
    refreshProfile,
    signOut,
    showToast,
  } = useApp();

  const tabParam = searchParams.get("tab");
  const activeTab: "profile" | "settings" =
    tabParam === "settings" ? "settings" : "profile";

  const setActiveTab = (tab: "profile" | "settings") => {
    router.replace(
      tab === "settings"
        ? "/dashboard/profile?tab=settings"
        : "/dashboard/profile",
      { scroll: false }
    );
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fullNameDraft, setFullNameDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const fullName =
    fullNameDraft ??
    profile?.full_name ??
    authUser?.user_metadata?.full_name ??
    "";
  const phone = phoneDraft ?? profile?.phone_number ?? "";
  const email = profile?.email || authUser?.email || "";
  const initials = getUserInitials(fullName || email);

  const handleAvatarUpload = async (file: File) => {
    if (!authUser) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      showToast({
        title: "Invalid image",
        description: "Upload a JPG, PNG, or WebP avatar under 5 MB.",
        variant: "error",
      });
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${authUser.id}/avatar.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true });

    if (uploadErr) {
      showToast({
        title: "Avatar upload failed",
        description: uploadErr.message,
        variant: "error",
      });
      return;
    }

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatar_url: path }),
    });
    if (!res.ok) {
      const json = await res.json();
      showToast({
        title: "Failed to save avatar",
        description: json.error || "Could not update profile avatar.",
        variant: "error",
      });
      return;
    }

    await refreshProfile();
    showToast({
      title: "Profile picture updated",
      description: "Stored securely in private storage.",
      variant: "success",
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast({
        title: "Invalid name",
        description: "Full name must be at least 2 characters.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone_number: phone.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          title: "Save failed",
          description: json.error || "Could not update profile.",
          variant: "error",
        });
        return;
      }
      setFullNameDraft(null);
      setPhoneDraft(null);
      await refreshProfile();
      showToast({
        title: "Profile saved",
        description: "Your profile details were updated.",
        variant: "success",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (patch: {
    notification_preferences?: typeof settings.notification_preferences;
    privacy_preferences?: typeof settings.privacy_preferences;
  }) => {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast({
        title: "Settings update failed",
        description: json.error || "Could not save preferences.",
        variant: "error",
      });
      return;
    }
    await refreshProfile();
    showToast({
      title: "Preferences saved",
      description: "Your settings were updated.",
      variant: "success",
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast({
        title: "Password too short",
        description: "New password must be at least 8 characters.",
        variant: "error",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast({
        title: "Passwords do not match",
        description: "Confirm password must match new password.",
        variant: "error",
      });
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        showToast({
          title: "Password change failed",
          description: error.message,
          variant: "error",
        });
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      showToast({
        title: "Password updated",
        description: "Your password has been updated securely.",
        variant: "success",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          title: "Account deletion failed",
          description: json.error || "Could not delete account.",
          variant: "error",
        });
        return;
      }
      await signOut();
      setDeleteModalOpen(false);
      router.push("/");
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <DashboardShell
      title="User Profile & Settings"
      subtitle="Manage your personal profile, security, and privacy preferences"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="inline-flex rounded-2xl border border-[#24364D] bg-[#0D1628] p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "profile"
                ? "bg-gradient-to-r from-[#20BFD5] to-[#398BFF] text-[#080E1B]"
                : "text-[#A7B5C9] hover:text-[#F1F5FA]"
            }`}
          >
            <User className="h-4 w-4" />
            Profile
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "settings"
                ? "bg-gradient-to-r from-[#20BFD5] to-[#398BFF] text-[#080E1B]"
                : "text-[#A7B5C9] hover:text-[#F1F5FA]"
            }`}
          >
            <SettingsIcon className="h-4 w-4" />
            Settings
          </button>
        </div>

        {activeTab === "profile" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-card flex flex-col items-center rounded-3xl p-6 text-center lg:col-span-4">
              <div className="relative">
                {profile?.avatar_signed_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatar_signed_url}
                    alt={fullName || "User avatar"}
                    className="h-28 w-28 rounded-3xl object-cover shadow-lg"
                  />
                ) : (
                  <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-3xl font-extrabold text-[#080E1B] shadow-lg">
                    {initials}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload profile picture"
                  className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#20BFD5] text-[#080E1B] shadow-md hover:brightness-110"
                >
                  <Camera className="h-4 w-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleAvatarUpload(file);
                  }}
                />
              </div>

              <h3 className="mt-5 text-lg font-extrabold text-[#F1F5FA]">
                {fullName || "User"}
              </h3>
              <p className="text-xs text-[#A7B5C9]">{email}</p>
              <span className="mt-2 rounded-full border border-[#20BFD5]/30 bg-[#20BFD5]/10 px-3 py-1 text-[11px] font-bold capitalize text-[#20BFD5]">
                {profile?.role ?? "user"}
              </span>
            </div>

            <form
              onSubmit={handleSaveProfile}
              className="glass-card rounded-3xl p-6 sm:p-8 lg:col-span-8"
            >
              <h3 className="text-lg font-bold text-[#F1F5FA]">Edit Profile</h3>
              <p className="mt-1 text-xs text-[#A7B5C9]">
                Update your name and phone number stored in your profile.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullNameDraft(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628]/60 px-3.5 py-2.5 text-sm text-[#A7B5C9] outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhoneDraft(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#24364D] pt-5">
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex items-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-500/20"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B] shadow-sm hover:brightness-110 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleChangePassword}
              className="glass-card rounded-3xl p-6"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#20BFD5]/15 text-[#20BFD5]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#F1F5FA]">
                    Change Password
                  </h3>
                  <p className="text-xs text-[#A7B5C9]">
                    Update your account password securely
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2.5 text-xs font-bold text-[#080E1B] hover:brightness-110 disabled:opacity-50"
                >
                  <Lock className="h-3.5 w-3.5" />
                  {changingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>

            <div className="space-y-6">
              <div className="glass-card rounded-3xl p-6">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#F1F5FA]">
                      Privacy Preferences
                    </h3>
                    <p className="text-xs text-[#A7B5C9]">
                      Control on-screen privacy settings
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#24364D] bg-[#0D1628]/80 p-3.5">
                    <div>
                      <p className="text-sm font-semibold text-[#F1F5FA]">
                        Mask Patient Identifiers
                      </p>
                      <p className="text-xs text-[#A7B5C9]">
                        Hides personal identifiers in shared spaces
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.privacy_preferences.mask_patient_names}
                      onChange={(e) =>
                        void handleSaveSettings({
                          privacy_preferences: {
                            ...settings.privacy_preferences,
                            mask_patient_names: e.target.checked,
                          },
                        })
                      }
                      className="h-4.5 w-4.5 accent-[#20BFD5]"
                    />
                  </label>
                </div>
              </div>

              <div className="glass-card rounded-3xl p-6">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#20BFD5]/15 text-[#20BFD5]">
                    <Bell className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#F1F5FA]">
                      Notification &amp; Account Controls
                    </h3>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#24364D] bg-[#0D1628]/80 p-3.5">
                    <span className="text-sm font-semibold text-[#F1F5FA]">
                      Safety Verification Alerts
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.notification_preferences.safety_alerts}
                      onChange={(e) =>
                        void handleSaveSettings({
                          notification_preferences: {
                            ...settings.notification_preferences,
                            safety_alerts: e.target.checked,
                          },
                        })
                      }
                      className="h-4.5 w-4.5 accent-[#20BFD5]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#24364D] bg-[#0D1628]/80 p-3.5">
                    <span className="text-sm font-semibold text-[#F1F5FA]">
                      Summary Export Prompts
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.notification_preferences.email_summaries}
                      onChange={(e) =>
                        void handleSaveSettings({
                          notification_preferences: {
                            ...settings.notification_preferences,
                            email_summaries: e.target.checked,
                          },
                        })
                      }
                      className="h-4.5 w-4.5 accent-[#20BFD5]"
                    />
                  </label>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#24364D] pt-4">
                  <button
                    type="button"
                    onClick={() => setDeleteModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Account
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Your Account?"
        subtitle="This permanently removes your profile, prescriptions, and stored images."
      >
        <p className="text-sm text-[#A7B5C9]">
          This action cannot be undone. All prescriptions and private images
          linked to <strong className="text-[#F1F5FA]">{email}</strong> will
          be permanently deleted.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setDeleteModalOpen(false)}
            className="rounded-xl border border-[#24364D] bg-[#0D1628] px-4 py-2 text-sm font-semibold text-[#F1F5FA]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deletingAccount}
            onClick={() => void handleDeleteAccount()}
            className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
          >
            {deletingAccount ? "Deleting..." : "Permanently Delete Account"}
          </button>
        </div>
      </Modal>
    </DashboardShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080E1B] p-8 text-center text-sm text-[#A7B5C9]">
          Loading profile &amp; settings...
        </div>
      }
    >
      <ProfileSettingsContent />
    </Suspense>
  );
}
