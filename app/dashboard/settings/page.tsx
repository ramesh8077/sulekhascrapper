"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Camera,
  Loader2,
  LogOut,
  Mail,
  Save,
  Shield,
  Trash2,
  UserRound,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

type Banner = {
  type: "success" | "error";
  message: string;
} | null;

export default function SettingsPage() {
  const router = useRouter();
  const { user, token, logout, setAuth } = useAuthStore();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteText, setConfirmDeleteText] = useState("");
  const [banner, setBanner] = useState<Banner>(null);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedImage = window.localStorage.getItem("profile-image-data");
    if (savedImage) {
      setProfileImage(savedImage);
    }
  }, []);

  useEffect(() => {
    setName(user?.name ?? "");
    setEmail(user?.email ?? "");
  }, [user?.email, user?.name]);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 3500);
    return () => window.clearTimeout(timer);
  }, [banner]);

  const profileInitial = useMemo(() => {
    return {
      name: user?.name ?? "",
      email: user?.email ?? "",
    };
  }, [user?.email, user?.name]);

  const hasProfileChanges =
    name.trim() !== profileInitial.name.trim() ||
    email.trim() !== profileInitial.email.trim() ||
    (currentPassword.trim().length > 0 && newPassword.trim().length > 0);

  const isPasswordUpdateRequested =
    currentPassword.trim().length > 0 || newPassword.trim().length > 0;

  const isPasswordSectionValid =
    !isPasswordUpdateRequested ||
    (currentPassword.trim().length > 0 && newPassword.trim().length > 0);

  const profileCompletion = useMemo(() => {
    let score = 0;
    if (name.trim()) score += 40;
    if (email.trim()) score += 40;
    if (profileImage) score += 20;
    return score;
  }, [email, name, profileImage]);

  const passwordStrength = useMemo(() => {
    const value = newPassword.trim();
    if (!value) return { label: "Not set", color: "bg-slate-200", width: "w-0" };
    let score = 0;
    if (value.length >= 8) score += 1;
    if (/[A-Z]/.test(value)) score += 1;
    if (/[0-9]/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;
    if (score <= 1) return { label: "Weak", color: "bg-rose-500", width: "w-1/4" };
    if (score === 2) return { label: "Medium", color: "bg-amber-500", width: "w-2/4" };
    if (score === 3) return { label: "Strong", color: "bg-indigo-500", width: "w-3/4" };
    return { label: "Very strong", color: "bg-emerald-500", width: "w-full" };
  }, [newPassword]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!hasProfileChanges) return;

    setSaving(true);
    setBanner(null);
    try {
      const payload: { name?: string; email?: string; currentPassword?: string; newPassword?: string } = {};
      if (name.trim() && name.trim() !== profileInitial.name.trim()) payload.name = name.trim();
      if (email.trim() && email.trim() !== profileInitial.email.trim()) payload.email = email.trim();
      if (currentPassword.trim() && newPassword.trim()) {
        payload.currentPassword = currentPassword.trim();
        payload.newPassword = newPassword.trim();
      }

      const res = await api.patch("/user/profile", payload);
      const updatedUser = res?.data?.user;
      if (updatedUser && token) {
        setAuth(
          {
            name: updatedUser.name ?? name.trim(),
            email: updatedUser.email ?? email.trim(),
            role: updatedUser.role ?? user?.role ?? "Administrator",
          },
          token
        );
      }

      setCurrentPassword("");
      setNewPassword("");
      setShowPasswordField(false);
      setBanner({ type: "success", message: "Profile updated successfully." });
    } catch (error: any) {
      const message = error?.response?.data?.error || "Unable to update profile.";
      if (message === "Current password is incorrect") {
        setCurrentPassword("");
        setNewPassword("");
      }
      setBanner({ type: "error", message });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    setBanner(null);
    try {
      await api.post("/auth/logout");
    } catch (e) {
      console.warn("Logout API failed, proceeding with local sign out.");
    } finally {
      logout();
      window.location.assign("/");
      setLoggingOut(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmDeleteText.trim().toUpperCase() !== "DELETE") return;

    setDeleting(true);
    setBanner(null);
    try {
      await api.delete("/user/profile");
      logout();
      router.push("/register");
    } catch (error: any) {
      const message =
        error?.response?.data?.error ||
        "Delete account API is not available yet. Please contact support.";
      setBanner({ type: "error", message });
    } finally {
      setDeleting(false);
    }
  };

  const handleProfileImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setBanner({ type: "error", message: "Please select a valid image file." });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setBanner({ type: "error", message: "Image size should be less than 2MB." });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      if (!result) return;
      setProfileImage(result);
      window.localStorage.setItem("profile-image-data", result);
      setBanner({ type: "success", message: "Profile image updated." });
    };
    reader.readAsDataURL(file);

    if (event.target) {
      event.target.value = "";
    }
  };

  const handleRemoveProfileImage = () => {
    setProfileImage(null);
    window.localStorage.removeItem("profile-image-data");
    setBanner({ type: "success", message: "Profile image removed." });
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-white via-indigo-50/60 to-fuchsia-50/50 px-6 py-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              <span className="text-indigo-600">Profile Management</span>
            </h1>
            <p className="text-slate-600 mt-2">Manage your profile, security preferences, and account actions.</p>
          </div>
          <div className="rounded-2xl border border-indigo-200/80 bg-white/80 px-4 py-3 min-w-[220px]">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Profile completion</span>
              <span className="font-semibold text-slate-700">{profileCompletion}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 transition-all duration-500"
                style={{ width: `${profileCompletion}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {banner && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm shadow-sm animate-in fade-in duration-300 ${
            banner.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {banner.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span>{banner.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-300">
          <h2 className="text-lg font-semibold text-slate-900">Profile Details</h2>
          <p className="text-sm text-slate-500 mt-1">Keep your account information up to date.</p>

          <form className="mt-5 space-y-4" onSubmit={handleSaveProfile}>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 md:p-5 hover:bg-slate-100/80 transition-colors duration-300">
                  <p className="text-sm font-medium text-slate-700 mb-3">Profile Image</p>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="w-20 h-20 rounded-full border border-slate-300 bg-white overflow-hidden flex items-center justify-center shrink-0 hover:ring-4 hover:ring-indigo-100 transition-all duration-300">
                      {profileImage ? (
                        <img src={profileImage} alt="Profile preview" className="w-full h-full object-cover" />
                      ) : (
                        <UserRound className="w-8 h-8 text-slate-400" />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:border-slate-400 hover:-translate-y-0.5 transition-all"
                      >
                        <Camera className="w-4 h-4" />
                        {profileImage ? "Change Photo" : "Upload Photo"}
                      </button>
                      {profileImage && (
                        <button
                          type="button"
                          onClick={handleRemoveProfileImage}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-200 text-sm font-medium text-rose-600 hover:bg-rose-50 hover:border-rose-300 hover:-translate-y-0.5 transition-all"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleProfileImageChange}
                    className="hidden"
                  />
                </div>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">Full Name</span>
                  <div className="relative">
                    <UserRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition"
                      placeholder="Enter your name"
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">Email Address</span>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition"
                      placeholder="name@company.com"
                      readOnly={true}
                      title="Email cannot be changed"
                    />
                  </div>
                </label>

                {!showPasswordField ? null : (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 hover:border-indigo-200 transition-colors">
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium text-slate-700">Current Password</span>
                      <div className="relative">
                        <Shield className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition"
                          placeholder="Enter old password"
                        />
                      </div>
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium text-slate-700">New Password</span>
                      <div className="relative">
                        <Shield className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition"
                          placeholder="Enter new password"
                        />
                      </div>
                    </label>
                    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Password strength</span>
                        <span className="font-medium text-slate-700">{passwordStrength.label}</span>
                      </div>
                      <div className="mt-2 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${passwordStrength.color} ${passwordStrength.width}`}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPassword("");
                        setNewPassword("");
                        setShowPasswordField(false);
                      }}
                      className="text-sm text-indigo-600 hover:text-indigo-700 transition-colors"
                    >
                      Cancel password update
                    </button>
                  </div>
                )}

                <div
                  className={`flex items-center gap-3 flex-wrap ${
                    showPasswordField ? "justify-center" : "justify-between"
                  }`}
                >
                  {!showPasswordField && (
                    <button
                      type="button"
                      onClick={() => setShowPasswordField(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 hover:border-slate-400 hover:-translate-y-0.5 transition-all"
                    >
                      <Shield className="w-4 h-4" />
                      Update Password
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={saving || !hasProfileChanges || !isPasswordSectionValid}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 text-white text-sm font-semibold hover:from-indigo-700 hover:to-indigo-600 hover:-translate-y-0.5 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                  </button>
                </div>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-300">
          <h3 className="text-lg font-semibold text-slate-900">Account Overview</h3>
          <div className="mt-4 space-y-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 hover:bg-slate-100 transition-colors">
              <p className="text-slate-500">Name</p>
              <p className="font-medium text-slate-900">{user?.name || "Not set"}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 hover:bg-slate-100 transition-colors">
              <p className="text-slate-500">Email</p>
              <p className="font-medium text-slate-900 break-all">{user?.email || "Not set"}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 hover:bg-slate-100 transition-colors">
              <p className="text-slate-500">Role</p>
              <p className="font-medium text-slate-900 capitalize">{user?.role || "Administrator"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 hover:border-slate-400 hover:-translate-y-0.5 disabled:opacity-70 transition-all"
          >
            {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
            Logout
          </button>
        </section>
      </div>

      {/* <section className="rounded-2xl border border-rose-200 bg-white shadow-sm overflow-hidden">
        <div className="px-6 md:px-8 py-4 bg-rose-50 border-b border-rose-200">
          <h2 className="text-lg font-semibold text-rose-700">Danger Zone</h2>
          <p className="text-sm text-rose-600">Deleting your account is irreversible.</p>
        </div>

        <div className="p-6 md:p-8">
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
            <p className="text-sm text-rose-700">
              Type <span className="font-semibold">DELETE</span> to confirm account deletion.
            </p>
            <div className="mt-3 flex flex-col sm:flex-row gap-3">
              <input
                value={confirmDeleteText}
                onChange={(e) => setConfirmDeleteText(e.target.value)}
                className="flex-1 rounded-xl border border-rose-300 bg-white px-3 py-2.5 text-sm text-rose-900 placeholder:text-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500 transition"
                placeholder="Type DELETE"
              />
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting || confirmDeleteText.trim().toUpperCase() !== "DELETE"}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 disabled:bg-rose-300 disabled:cursor-not-allowed transition-colors"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </section> */}
    </div>
  );
}