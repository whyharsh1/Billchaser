
"use client";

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
        "Africa/Cairo", "Africa/Johannesburg",
        "America/Los_Angeles", "America/New_York",
        "America/Chicago", "America/Toronto",
        "America/Sao_Paulo", "Asia/Dubai",
        "Asia/Kolkata", "Asia/Singapore",
        "Asia/Tokyo", "Asia/Shanghai",
        "Asia/Seoul", "Australia/Sydney",
        "Europe/London", "Europe/Paris",
        "Europe/Berlin", "Pacific/Auckland",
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
  const [beforeDays, setBeforeDays] = useState<number[]>([1, 3]);
  const [onDueDate, setOnDueDate] = useState(true);
  const [afterDays, setAfterDays] = useState<number[]>([1, 3, 7]);

  const [timezone, setTimezone] = useState("UTC");
  const [detectedTimezone, setDetectedTimezone] = useState("UTC");
  const [timeZones, setTimeZones] = useState<string[]>([]);
  const [reminderTime, setReminderTime] = useState("09:00");

  const [businessName, setBusinessName] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessWebsite, setBusinessWebsite] = useState("");
  const [businessTaxId, setBusinessTaxId] = useState("");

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
        setError("Please log in to manage your settings.");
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
        setBeforeDays(data.days_before_due ?? [1, 3]);
        setOnDueDate(data.on_due_date ?? true);
        setAfterDays(data.days_after_due ?? [1, 3, 7]);

        setTimezone(data.timezone || detected);
        setReminderTime(
          String(data.reminder_time || "09:00").slice(0, 5)
        );

        setBusinessName(data.business_name || "");
        setBusinessEmail(data.business_email || "");
        setBusinessPhone(data.business_phone || "");
        setBusinessAddress(data.business_address || "");
        setBusinessWebsite(data.business_website || "");
        setBusinessTaxId(data.business_tax_id || "");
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

    if (
      businessEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessEmail)
    ) {
      setError("Please enter a valid business email address.");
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
            business_name: businessName.trim(),
            business_email: businessEmail.trim(),
            business_phone: businessPhone.trim(),
            business_address: businessAddress.trim(),
            business_website: businessWebsite.trim(),
            business_tax_id: businessTaxId.trim(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (saveError) {
        setError("Could not save settings: " + saveError.message);
      } else {
        setMessage("Your business profile and reminder settings were saved successfully!");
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

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-8">
        <p className="text-slate-700">Loading settings...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard"
          className="mb-6 inline-block text-blue-600 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-bold text-slate-900">
            BillChaser Settings
          </h1>

          <p className="mt-2 text-slate-600">
            Manage your business information and automatic payment reminders.
          </p>

          {error && (
            <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div className="mt-6 rounded-lg bg-green-50 p-4 text-green-700">
              {message}
            </div>
          )}

          {/* BUSINESS PROFILE */}
          <section className="mt-8 rounded-xl border border-slate-200 p-5">
            <h2 className="text-xl font-bold text-slate-900">
              Business Profile — Invoice Issuer
            </h2>

            <p className="mt-1 text-sm text-slate-600">
              Enter your business details once. BillChaser will use these as
              the default sender details when you create invoices.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Business / Your Name
                </label>
                <input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Example: ABC Consulting"
                  className="w-full rounded-lg border border-slate-300 p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Business Email
                </label>
                <input
                  type="email"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="business@example.com"
                  className="w-full rounded-lg border border-slate-300 p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Phone Number
                </label>
                <input
                  value={businessPhone}
                  onChange={(e) => setBusinessPhone(e.target.value)}
                  placeholder="Enter business phone number"
                  className="w-full rounded-lg border border-slate-300 p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Business Address
                </label>
                <textarea
                  rows={3}
                  value={businessAddress}
                  onChange={(e) => setBusinessAddress(e.target.value)}
                  placeholder="Street, city, state, postal code, country"
                  className="w-full rounded-lg border border-slate-300 p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Website (Optional)
                </label>
                <input
                  type="url"
                  value={businessWebsite}
                  onChange={(e) => setBusinessWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-lg border border-slate-300 p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Tax / GST / VAT Number (Optional)
                </label>
                <input
                  value={businessTaxId}
                  onChange={(e) => setBusinessTaxId(e.target.value)}
                  placeholder="Enter your tax registration number"
                  className="w-full rounded-lg border border-slate-300 p-3"
                />
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              These details are private to your account. You can change them
              for an individual invoice when creating it.
            </p>
          </section>

          {/* TIME ZONE */}
          <section className="mt-6 rounded-xl border border-slate-200 p-5">
            <h2 className="font-semibold text-slate-900">
              Worldwide Time Zone Settings
            </h2>

            <p className="mt-1 text-sm text-slate-600">
              Choose any supported time zone around the world.
            </p>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Automatically detected time zone
              </label>
              <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-800">
                {detectedTimezone}
              </div>
            </div>

            <div className="mt-5">
              <label htmlFor="timezone" className="mb-2 block text-sm font-medium text-slate-700">
                Select your time zone
              </label>
              <input
                id="timezone"
                type="text"
                list="world-timezones"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Search a city or time zone..."
                className="w-full rounded-lg border border-slate-300 px-4 py-3"
              />
              <datalist id="world-timezones">
                {timeZones.map((zone) => (
                  <option key={zone} value={zone} />
                ))}
              </datalist>
              <p className="mt-2 text-xs text-slate-500">
                Examples: Asia/Kolkata, Europe/London, America/New_York or UTC.
              </p>
            </div>

            <div className="mt-5">
              <label htmlFor="reminderTime" className="mb-2 block text-sm font-medium text-slate-700">
                Reminder delivery time
              </label>
              <input
                id="reminderTime"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3"
              />
              <p className="mt-2 text-xs text-slate-500">
                Default: 9:00 AM in your selected time zone.
              </p>
            </div>
          </section>

          {/* REMINDER SETTINGS */}
          <div className="mt-6 rounded-xl border border-slate-200 p-5">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Automatic reminders
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Enable or disable your reminder preferences.
                </p>
              </div>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-5 w-5 accent-blue-600"
              />
            </label>
          </div>

          <fieldset disabled={!enabled} className="mt-6 space-y-6 disabled:opacity-50">
            <section className="rounded-xl border border-slate-200 p-5">
              <h2 className="font-semibold text-slate-900">
                1. Before the due date
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Send reminders this many days before payment is due.
              </p>
              <div className="mt-4 flex flex-wrap gap-4">
                {BEFORE_OPTIONS.map((day) => (
                  <label key={day} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={beforeDays.includes(day)}
                      onChange={() => toggleDay(day, beforeDays, setBeforeDays)}
                      className="h-4 w-4 accent-blue-600"
                    />
                    <span className="text-sm text-slate-700">
                      {day} {day === 1 ? "day" : "days"} before
                    </span>
                  </label>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 p-5">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={onDueDate}
                  onChange={(e) => setOnDueDate(e.target.checked)}
                  className="h-4 w-4 accent-blue-600"
                />
                <span className="font-semibold text-slate-900">
                  2. Send a reminder on the due date
                </span>
              </label>
              <p className="ml-7 mt-1 text-sm text-slate-600">
                Remind the customer on the invoice's due date.
              </p>
            </section>

            <section className="rounded-xl border border-slate-200 p-5">
              <h2 className="font-semibold text-slate-900">
                3. After the due date
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Send follow-up reminders if payment is still outstanding.
              </p>
              <div className="mt-4 flex flex-wrap gap-4">
                {AFTER_OPTIONS.map((day) => (
                  <label key={day} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={afterDays.includes(day)}
                      onChange={() => toggleDay(day, afterDays, setAfterDays)}
                      className="h-4 w-4 accent-blue-600"
                    />
                    <span className="text-sm text-slate-700">
                      {day} {day === 1 ? "day" : "days"} after
                    </span>
                  </label>
                ))}
              </div>
            </section>
          </fieldset>

          <button
            onClick={saveSettings}
            disabled={saving}
            className="mt-8 w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save All Settings"}
          </button>
        </div>
      </div>
    </main>
  );
}
