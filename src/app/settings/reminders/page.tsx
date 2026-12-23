
"use client";


import SponsorBar from "../../components/SponsorBar";
import BrandMark from "../../components/BrandMark";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase";

const BEFORE_OPTIONS = [1, 2, 3, 5, 7];
const AFTER_OPTIONS = [1, 2, 3, 5, 7, 14];

function getDeviceTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function getAllTimeZones(): string[] {
  const intlWithTimeZones = Intl as typeof Intl & {
    supportedValuesOf?: (key: "timeZone") => string[];
  };

  const zones = intlWithTimeZones.supportedValuesOf
    ? intlWithTimeZones.supportedValuesOf("timeZone")
    : [
        "Africa/Cairo",
        "Africa/Johannesburg",
        "America/Los_Angeles",
        "America/New_York",
        "America/Chicago",
        "America/Toronto",
        "America/Sao_Paulo",
        "Asia/Dubai",
        "Asia/Kolkata",
        "Asia/Singapore",
        "Asia/Tokyo",
        "Asia/Shanghai",
        "Asia/Seoul",
        "Australia/Sydney",
        "Europe/London",
        "Europe/Paris",
        "Europe/Berlin",
        "Pacific/Auckland",
      ];

  return [...new Set(["UTC", ...zones])].sort();
}

function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export default function ReminderSettingsPage() {
  const [enabled, setEnabled] = useState(true);
  const [beforeDays, setBeforeDays] = useState<number[]>([3, 1]);
  const [onDueDate, setOnDueDate] = useState(true);
  const [afterDays, setAfterDays] = useState<number[]>([1, 3, 7]);

  const [timezone, setTimezone] = useState("UTC");
  const [detectedTimezone, setDetectedTimezone] = useState("UTC");
  const [timeZones, setTimeZones] = useState<string[]>([]);
  const [reminderTime, setReminderTime] = useState("09:00");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const supabase = createClient();

  useEffect(() => {
    async function loadSettings() {
      setLoading(true);
      setError("");

      const detected = getDeviceTimeZone();

      setDetectedTimezone(detected);
      setTimeZones(getAllTimeZones());
      setTimezone(detected);

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setError("Please log in to manage reminder settings.");
        setLoading(false);
        return;
      }

      const { data, error: settingsError } = await supabase
        .from("reminder_settings")
        .select("*")
        .eq("user_id", authData.user.id)
        .maybeSingle();

      if (settingsError) {
        setError(settingsError.message);
        setLoading(false);
        return;
      }

      if (data) {
        setEnabled(data.enabled ?? true);
        setBeforeDays(data.days_before_due ?? [3, 1]);
        setOnDueDate(data.on_due_date ?? true);
        setAfterDays(data.days_after_due ?? [1, 3, 7]);

        const savedTimeZone = data.timezone || detected;

        setTimezone(
          savedTimeZone === "UTC" ? detected : savedTimeZone
        );

        setReminderTime(
          String(data.reminder_time || "09:00").slice(0, 5)
        );
      }

      setLoading(false);
    }

    loadSettings();
  }, []);

  function toggleDay(
    day: number,
    selectedDays: number[],
    setSelectedDays: (days: number[]) => void
  ) {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter((item) => item !== day));
    } else {
      setSelectedDays([...selectedDays, day].sort((a, b) => a - b));
    }
  }

  async function saveSettings() {
    setSaving(true);
    setMessage("");
    setError("");

    if (!isValidTimeZone(timezone)) {
      setError("Please select a valid time zone.");
      setSaving(false);
      return;
    }

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setError("Please log in before saving your settings.");
        setSaving(false);
        return;
      }

      const { error: saveError } = await supabase
        .from("reminder_settings")
        .upsert(
          {
            user_id: authData.user.id,
            enabled,
            days_before_due: beforeDays,
            on_due_date: onDueDate,
            days_after_due: afterDays,
            timezone,
            reminder_time: reminderTime,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (saveError) {
        setError("Could not save settings: " + saveError.message);
      } else {
        setMessage("Reminder settings saved successfully!");
      }
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Something went wrong while saving settings."
      );
    }

    setSaving(false);
  }

  const navClass =
    "rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-violet-500/15 hover:text-white";

  if (loading) {
    return (
      <main className="bc-workspace relative flex min-h-screen items-center justify-center overflow-hidden bg-[#16072f] text-white">
        <div className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-violet-600/30 blur-[140px]" />
        <p className="relative text-sm font-medium text-violet-100/70">
          Loading your settings...
        </p>
      </main>
    );
  }

  return (
    <main className="bc-workspace relative min-h-screen overflow-hidden bg-[#16072f] px-4 py-7 text-white sm:px-7 lg:px-10">
      {/* Homepage-style violet lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-72 left-[10%] h-[650px] w-[850px] rounded-full bg-violet-600/30 blur-[150px]" />
        <div className="absolute top-[10%] left-[-20%] h-[700px] w-[650px] rounded-full bg-purple-600/25 blur-[160px]" />
        <div className="absolute top-[5%] right-[-20%] h-[700px] w-[650px] rounded-full bg-fuchsia-600/20 blur-[160px]" />
        <div className="absolute bottom-[-350px] left-[25%] h-[750px] w-[900px] rounded-full bg-indigo-600/30 blur-[170px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#35106b]/35 via-transparent to-[#250743]/45" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px]">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-violet-200/15 pb-7">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <BrandMark size="md" />
              <span className="text-3xl font-extrabold tracking-tight text-white">
                BillChaser<span className="text-violet-300">.</span>
              </span>
            </Link>

            <p className="mt-2 text-sm text-violet-100/55">
              Your business payments, under control.
            </p>
          </div>

          <nav className="flex flex-wrap gap-2">
            <Link href="/dashboard" className={navClass}>Dashboard</Link>
            <Link href="/invoices" className={navClass}>My Invoices</Link>
            <Link href="/customers" className={navClass}>Clients</Link>
            <Link
              href="/settings/reminders"
              className="rounded-xl border border-violet-400/40 bg-violet-500/20 px-4 py-3 text-sm font-semibold text-white"
            >
              Reminder Settings
            </Link>
            <Link href="/settings/payments" className={navClass}>Payment Integrations</Link>
            <Link href="/account" className={navClass}>My Account</Link>
            <Link href="/pricing" className={navClass}>Pricing</Link>
          </nav>
        </header>

        <SponsorBar />

        {/* Page heading */}
        <section className="mb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-violet-200">
            Personalise your workflow
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight">
            Reminder Settings
          </h1>
          <p className="mt-3 max-w-2xl text-violet-100/60">
            Decide when BillChaser automatically follows up with your
            customers about unpaid invoices.
          </p>
        </section>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-400/25 bg-rose-500/10 px-5 py-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-5 py-4 text-sm text-emerald-200">
            {message}
          </div>
        )}

        {/* Time zone */}
        <section className="mb-6 rounded-2xl border border-violet-200/15 bg-[#190d2c]/85 p-6 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-500/15 text-xl">
              ◷
            </div>
            <div>
              <h2 className="text-xl font-bold">Worldwide time zone</h2>
              <p className="mt-1 text-sm text-violet-100/50">
                Schedule reminders according to your local time.
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-violet-100/75">
                Detected time zone
              </label>
              <div className="rounded-xl border border-violet-300/15 bg-white/[0.04] px-4 py-3 text-sm text-violet-100/70">
                {detectedTimezone}
              </div>
            </div>

            <div>
              <label
                htmlFor="timezone"
                className="mb-2 block text-sm font-semibold text-violet-100/75"
              >
                Select your time zone
              </label>
              <input
                id="timezone"
                type="text"
                list="world-timezones"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Search a city or time zone..."
                className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none placeholder:text-violet-100/30 focus:border-violet-400"
              />

              <datalist id="world-timezones">
                {timeZones.map((zone) => (
                  <option key={zone} value={zone} />
                ))}
              </datalist>

              <p className="mt-2 text-xs text-violet-100/40">
                Example: Asia/Kolkata, Europe/London, America/New_York.
              </p>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="reminderTime"
                className="mb-2 block text-sm font-semibold text-violet-100/75"
              >
                Reminder delivery time
              </label>
              <input
                id="reminderTime"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none focus:border-violet-400 md:max-w-sm"
              />
              <p className="mt-2 text-xs text-violet-100/40">
                Default: 9:00 AM in your selected time zone.
              </p>
            </div>
          </div>
        </section>

        {/* Automatic reminders toggle */}
        <section className="mb-6 rounded-2xl border border-violet-200/15 bg-[#190d2c]/85 p-6 shadow-xl shadow-black/20 backdrop-blur-xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-500/15 text-xl">
                ✦
              </div>
              <div>
                <h2 className="text-lg font-bold">Automatic reminders</h2>
                <p className="mt-1 text-sm text-violet-100/50">
                  Turn automatic customer follow-ups on or off.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => setEnabled(!enabled)}
              className={`relative h-8 w-14 rounded-full transition ${
                enabled ? "bg-violet-600" : "bg-white/20"
              }`}
            >
              <span
                className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
                  enabled ? "left-7" : "left-1"
                }`}
              />
            </button>
          </div>

          <p className={`mt-4 text-xs font-semibold ${enabled ? "text-emerald-300" : "text-amber-300"}`}>
            {enabled ? "Automatic reminders are enabled" : "Automatic reminders are paused"}
          </p>
        </section>

        {/* Reminder schedule */}
        <fieldset
          disabled={!enabled}
          className="space-y-6 disabled:opacity-45"
        >
          <section className="rounded-2xl border border-violet-200/15 bg-[#190d2c]/85 p-6 shadow-xl shadow-black/20 backdrop-blur-xl sm:p-8">
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-500/15 text-xl">
                01
              </div>
              <div>
                <h2 className="text-xl font-bold">Before the due date</h2>
                <p className="mt-1 text-sm text-violet-100/50">
                  Remind customers before payment is due.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {BEFORE_OPTIONS.map((day) => {
                const selected = beforeDays.includes(day);

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day, beforeDays, setBeforeDays)}
                    className={`rounded-xl border px-5 py-3 text-sm font-semibold transition ${
                      selected
                        ? "border-violet-400/50 bg-violet-500/25 text-white shadow-lg shadow-violet-900/20"
                        : "border-violet-200/15 bg-white/[0.035] text-violet-100/55 hover:border-violet-300/30"
                    }`}
                  >
                    {day} {day === 1 ? "day" : "days"} before
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-violet-200/15 bg-[#190d2c]/85 p-6 shadow-xl shadow-black/20 backdrop-blur-xl sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-500/15 text-xl">
                  02
                </div>
                <div>
                  <h2 className="text-xl font-bold">On the due date</h2>
                  <p className="mt-1 text-sm text-violet-100/50">
                    Send a reminder on the invoice due date.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={onDueDate}
                onClick={() => setOnDueDate(!onDueDate)}
                className={`relative h-8 w-14 rounded-full transition ${
                  onDueDate ? "bg-violet-600" : "bg-white/20"
                }`}
              >
                <span
                  className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
                    onDueDate ? "left-7" : "left-1"
                  }`}
                />
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-violet-200/15 bg-[#190d2c]/85 p-6 shadow-xl shadow-black/20 backdrop-blur-xl sm:p-8">
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-500/15 text-xl">
                03
              </div>
              <div>
                <h2 className="text-xl font-bold">After the due date</h2>
                <p className="mt-1 text-sm text-violet-100/50">
                  Follow up when an invoice remains unpaid.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {AFTER_OPTIONS.map((day) => {
                const selected = afterDays.includes(day);

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day, afterDays, setAfterDays)}
                    className={`rounded-xl border px-5 py-3 text-sm font-semibold transition ${
                      selected
                        ? "border-violet-400/50 bg-violet-500/25 text-white shadow-lg shadow-violet-900/20"
                        : "border-violet-200/15 bg-white/[0.035] text-violet-100/55 hover:border-violet-300/30"
                    }`}
                  >
                    {day} {day === 1 ? "day" : "days"} after
                  </button>
                );
              })}
            </div>
          </section>
        </fieldset>

        {/* Save */}
        <section className="mt-8 rounded-2xl border border-violet-300/20 bg-gradient-to-r from-violet-600/20 to-fuchsia-600/10 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <h2 className="text-lg font-bold">Save your preferences</h2>
              <p className="mt-1 text-sm text-violet-100/55">
                Your reminder schedule will be saved to your account.
              </p>
            </div>

            <button
              onClick={saveSettings}
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-600/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving settings..." : "Save Settings →"}
            </button>
          </div>
        </section>

        <footer className="py-8 text-center text-sm text-violet-100/35">
          BillChaser — Stop Chasing Payments. Start Getting Paid.
        </footer>
      </div>
    </main>
  );
}
