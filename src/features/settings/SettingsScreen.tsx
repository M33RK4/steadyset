"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useApp } from "@/lib/store/AppStore";
import { THEMES } from "@/lib/themes";
import { REST_PRESETS } from "@/lib/timer/restTimer";
import { notificationPermission, playChime, requestNotificationPermission, unlockAudio } from "@/lib/audio/alerts";
import { deleteAccount, requestPasswordReset } from "@/lib/auth/auth";
import { BUILT_IN_EXERCISES } from "@/lib/data/exercises";
import { Button, Field, NumberStepper, PageHeader, Segmented, Switch, buttonClass, cx } from "@/components/ui/primitives";
import { Dialog, useToast } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { LilyFlower, Ridge } from "@/components/ui/ThemeArt";
import type { ThemeId } from "@/lib/domain/types";
import { APK_URL, IPHONE_URL, useInstallState } from "@/lib/pwa/install";
import { nativeApp } from "@/lib/pwa/native";

function Section({ id, title, children, description }: { id?: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section id={id} className="card p-5 scroll-mt-24" aria-labelledby={`${id ?? title}-h`}>
      <h2 id={`${id ?? title}-h`} className="text-2xl">
        {title}
      </h2>
      {description && <p className="text-sm text-muted mt-1">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function SettingsScreen() {
  const app = useApp();
  const { prefs, setPrefs, mode, user, sync, configured, data } = app;
  const toast = useToast();
  const router = useRouter();
  const [perm, setPerm] = useState<string>("default");
  const [customRest, setCustomRest] = useState<number | null>(prefs.defaultRestSeconds);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [resetSending, setResetSending] = useState(false);
  useEffect(() => setPerm(notificationPermission()), []);

  const exportData = () => {
    const payload = {
      app: "Steadyset",
      exportedAt: new Date().toISOString(),
      account: user?.email ?? "guest",
      ...data,
      builtInExercises: BUILT_IN_EXERCISES.map((e) => ({ id: e.id, slug: e.slug, name: e.name })),
    };
    const name = `steadyset-export-${new Date().toISOString().slice(0, 10)}.json`;
    const native = nativeApp();
    if (native) {
      native.saveFile(name, "application/json", JSON.stringify(payload, null, 2)); // it confirms by itself
      return;
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Export downloaded", { tone: "success" });
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader eyebrow="Make it yours" title="Settings" />

      <Section title="Appearance" description="Both themes have every feature, in a light and a dark version.">
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" role="radiogroup" aria-label="Theme">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={prefs.theme === t.id}
                onClick={() => setPrefs({ theme: t.id })}
                className={cx("rounded-card border-2 p-2 text-left transition-colors", prefs.theme === t.id ? "border-accent" : "border-line hover:border-muted")}
              >
                <ThemePreview theme={t.id} />
                <span className="flex items-center gap-2 px-2 pt-3 pb-1">
                  <span className="flex-1">
                    <span className="block font-bold">{t.name}</span>
                    <span className="block text-sm text-muted">{t.description}</span>
                  </span>
                  {prefs.theme === t.id && (
                    <span className="h-7 w-7 rounded-pill bg-accent text-accent-ink grid place-items-center shrink-0">
                      <Icon name="check" size={16} strokeWidth={2.6} />
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              <span className="font-semibold block">Dark mode</span>
              <span className="text-sm text-muted">Turns your theme into its dark version.</span>
            </span>
            <Segmented
              label="Dark mode"
              value={prefs.colorMode}
              onChange={(v) => setPrefs({ colorMode: v })}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
                { value: "system", label: "Match device" },
              ]}
            />
          </div>
        </div>
      </Section>

      <InstallSection />

      <Section title="Workout">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium">Weight units</span>
            <Segmented label="Weight units" value={prefs.units} onChange={(u) => setPrefs({ units: u })} options={[{ value: "kg", label: "Kilograms" }, { value: "lb", label: "Pounds" }]} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              <span className="font-semibold block">Exercise body</span>
              <span className="text-sm text-muted">The body shown in exercise animations and muscle maps.</span>
            </span>
            <Segmented label="Exercise body" value={prefs.bodyType} onChange={(v) => setPrefs({ bodyType: v })} options={[{ value: "female", label: "Female" }, { value: "male", label: "Male" }]} />
          </div>
          <div className="space-y-2">
            <p className="font-medium">Default rest timer</p>
            <p className="text-sm text-muted">Used for exercises you add yourself. Each exercise in a plan can have its own rest time.</p>
            <div className="flex flex-wrap items-end gap-2">
              {REST_PRESETS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={prefs.defaultRestSeconds === s}
                  onClick={() => {
                    setPrefs({ defaultRestSeconds: s });
                    setCustomRest(s);
                  }}
                  className={cx("h-10 px-4 rounded-pill border text-sm font-semibold num", prefs.defaultRestSeconds === s ? "bg-accent text-accent-ink border-accent" : "border-line hover:bg-raised")}
                >
                  {s}s
                </button>
              ))}
              <div className="w-44">
                <NumberStepper label="Custom (seconds)" value={customRest} min={5} max={900} step={5} onChange={(v) => {
                  setCustomRest(v);
                  if (v) setPrefs({ defaultRestSeconds: v });
                }} />
              </div>
            </div>
          </div>
          <div className="divide-y divide-line">
            <Switch label="Timer sound" description="A short three-note chime when rest is over. With sound off you still get the on-screen alert." checked={prefs.soundEnabled} onChange={(v) => setPrefs({ soundEnabled: v })} />
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-sm text-muted">Check your volume — the chime follows your device's media volume and silent mode.</span>
              <Button
                variant="secondary"
                size="sm"
                icon="volume"
                onClick={() => {
                  unlockAudio();
                  const ok = playChime();
                  if (!ok) toast("Sound was blocked — tap again or check your sound settings.", { tone: "error" });
                }}
              >
                Test sound
              </Button>
            </div>
            <Switch
              label="Notifications"
              description={
                perm === "unsupported"
                  ? "Notifications aren't supported here."
                  : perm === "denied"
                    ? "Notifications are blocked. Allow them for Steadyset in your settings, then turn this on."
                    : "Notify you when rest ends while Steadyset is in the background."
              }
              disabled={perm === "unsupported"}
              checked={prefs.notificationsEnabled && perm === "granted"}
              onChange={async (v) => {
                if (!v) return setPrefs({ notificationsEnabled: false });
                const p = await requestNotificationPermission();
                setPerm(p);
                if (p === "granted") setPrefs({ notificationsEnabled: true });
                else toast("Notifications weren't allowed.", { tone: "error" });
              }}
            />
            <Switch label="Workout reminders" description="A reminder on scheduled training days that aren't done yet (while Steadyset is open)." checked={prefs.remindersEnabled} onChange={(v) => setPrefs({ remindersEnabled: v })} />
            {prefs.remindersEnabled && (
              <label className="py-3 flex items-center justify-between gap-3">
                <span className="font-medium">Remind me at</span>
                <input type="time" className="field w-auto" value={prefs.reminderTime} onChange={(e) => e.target.value && setPrefs({ reminderTime: e.target.value })} />
              </label>
            )}
          </div>
        </div>
      </Section>

      <Section id="display" title="Display">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium">First day of the week</span>
            <Segmented label="First day of the week" value={prefs.weekStartsOn} onChange={(v) => setPrefs({ weekStartsOn: v })} options={[{ value: 1, label: "Monday" }, { value: 0, label: "Sunday" }]} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium">Motion</span>
            <Segmented
              label="Motion"
              value={prefs.reducedMotion}
              onChange={(v) => setPrefs({ reducedMotion: v })}
              options={[
                { value: "system", label: "Match device" },
                { value: "reduce", label: "Reduce" },
                { value: "allow", label: "Full" },
              ]}
            />
          </div>
          <Switch label="Mark missed workouts in the calendar" checked={prefs.showMissed} onChange={(v) => setPrefs({ showMissed: v })} />
          <Field label="Your name" hint="Used in your greeting and shown to your buddies.">
            {(id) => <input id={id} className="field" value={prefs.displayName} maxLength={40} onChange={(e) => setPrefs({ displayName: e.target.value })} />}
          </Field>
        </div>
      </Section>

      <Section id="account" title="Account and sync">
        {mode === "user" && user ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{user.email}</p>
                <p className="text-sm text-muted flex items-center gap-1.5">
                  <Icon name={sync.online ? "cloud" : "cloudOff"} size={16} />
                  {!sync.online ? "Offline — changes are kept on this device" : sync.pending ? `${sync.pending} change(s) waiting to sync` : sync.lastSyncedAt ? `Synced ${new Date(sync.lastSyncedAt).toLocaleTimeString()}` : "Synced"}
                </p>
                {sync.error && sync.online && <p className="text-sm text-danger mt-1">{sync.error}</p>}
              </div>
              <Button variant="secondary" size="sm" icon="restore" onClick={() => void app.reload()}>
                Sync now
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                icon="lock"
                loading={resetSending}
                onClick={async () => {
                  setResetSending(true);
                  const r = await requestPasswordReset(user.email ?? "");
                  setResetSending(false);
                  toast(r.ok ? `Password reset link sent to ${user.email}` : r.message, { tone: r.ok ? "success" : "error" });
                }}
              >
                Reset password
              </Button>
              <Button
                variant="secondary"
                icon="logout"
                onClick={async () => {
                  await app.signOut();
                  toast("Signed out");
                  router.push("/");
                }}
              >
                Sign out
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-muted">
              {configured
                ? "You're using guest mode: data stays on this device. Create an account to sync your plans, history, calendar and settings across devices. Your guest data can be imported when you sign in."
                : "Accounts aren't configured on this deployment. Add your Supabase settings (see README) to enable sign-in and sync."}
            </p>
            {configured && (
              <div className="flex flex-wrap gap-2">
                <Link href="/auth/signup" className="inline-flex items-center h-11 px-4 rounded-ctl bg-accent text-accent-ink font-semibold">
                  Create account
                </Link>
                <Link href="/auth/login" className="inline-flex items-center h-11 px-4 rounded-ctl border border-line font-semibold hover:bg-raised">
                  Sign in
                </Link>
              </div>
            )}
          </div>
        )}
      </Section>

      <Section title="Your data">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted flex-1 min-w-[200px]">Download everything — plans, workouts, sets, measurements and settings — as a JSON file.</p>
            <Button variant="secondary" icon="download" onClick={exportData}>
              Export data
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-sm text-muted flex-1 min-w-[200px]">
              {mode === "user" ? "Permanently delete your account and all of its data from the server and this device." : "Delete all guest data stored on this device."}
            </p>
            <Button variant="danger" icon="trash" onClick={() => setDeleteOpen(true)}>
              {mode === "user" ? "Delete account" : "Delete guest data"}
            </Button>
          </div>
        </div>
      </Section>

      <DeleteDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </div>
  );
}

function DeleteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp();
  const toast = useToast();
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isUser = app.mode === "user";
  const ok = text.trim().toUpperCase() === "DELETE";
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={isUser ? "Delete your account?" : "Delete guest data?"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} data-autofocus>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={!ok}
            loading={busy}
            onClick={async () => {
              setError(null);
              if (isUser) {
                setBusy(true);
                const r = await deleteAccount();
                setBusy(false);
                if (!r.ok) return setError(r.message);
                app.clearLocalAccountData();
                await app.signOut();
              } else {
                app.clearLocalAccountData();
                window.location.assign("/");
                return;
              }
              toast("Your account and data were deleted.");
              onClose();
              router.push("/");
            }}
          >
            Delete permanently
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-muted">
          {isUser
            ? "This removes your login, plans, workout history, measurements and settings from our database. It can't be undone. Consider exporting your data first."
            : "This removes all plans, workouts and settings saved on this device. It can't be undone."}
        </p>
        <Field label='Type "DELETE" to confirm' error={error}>
          {(id) => <input id={id} className="field" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />}
        </Field>
      </div>
    </Dialog>
  );
}

/** A tiny picture of each theme in both light and dark, drawn with that theme's own tokens. */
function ThemePreview({ theme }: { theme: ThemeId }) {
  return (
    <span className="grid grid-cols-2 gap-1.5" aria-hidden="true">
      {(["light", "dark"] as const).map((m) => (
        <span key={m} data-theme={theme} data-mode={m} className="relative block h-28 overflow-hidden rounded-ctl" style={{ background: "var(--bg)" }}>
          <span className="absolute left-2.5 top-2.5 right-8 h-3 rounded-pill" style={{ background: "var(--ink)", opacity: 0.85 }} />
          <span className="absolute left-2.5 top-7 w-10 h-2 rounded-pill" style={{ background: "var(--muted)", opacity: 0.6 }} />
          <span className="absolute z-10 left-2.5 bottom-2.5 h-6 w-16 rounded-btn" style={{ background: "var(--accent)", boxShadow: "0 0 0 2px var(--bg)" }} />
          {theme === "lily" ? (
            <svg viewBox="-60 -60 120 120" className="absolute -right-5 -bottom-5 w-24">
              <LilyFlower rotate={14} />
            </svg>
          ) : (
            <Ridge className="absolute inset-x-0 bottom-0 h-12 w-full" />
          )}
        </span>
      ))}
    </span>
  );
}

const Strong = ({ children }: { children: ReactNode }) => <span className="font-bold text-ink">{children}</span>;

function InstallSection() {
  const state = useInstallState();
  return (
    <Section id="app" title="Get the app" description="Install Steadyset on your phone: it gets its own icon, opens full-screen and works without a connection.">
      {state === "installed" ? (
        <p className="flex items-center gap-2 font-semibold text-done">
          <Icon name="check" size={20} /> Steadyset is installed on this device.
        </p>
      ) : state === "ios" ? (
        <div className="space-y-3 text-sm text-muted">
          {/* no `download` here: Safari would save it as a file instead of offering to install it */}
          <a href={IPHONE_URL} className={buttonClass()}>
            <Icon name="download" size={20} />
            Download for iPhone
          </a>
          <ol className="list-decimal pl-5 space-y-1">
            <li>
              In Safari, tap the button above, then <Strong>Allow</Strong>.
            </li>
            <li>
              Open the iPhone&apos;s Settings app and tap <Strong>Profile Downloaded</Strong>.
            </li>
            <li>
              Tap <Strong>Install</Strong>. Steadyset is now on your Home Screen.
            </li>
          </ol>
          <p>Your iPhone may warn that the profile isn&apos;t signed, because Steadyset isn&apos;t in the App Store. It only adds the app&apos;s icon.</p>
          <p>
            Without a download: in Safari, tap <Strong>Share</Strong>, then <Strong>Add to Home Screen</Strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <a href={APK_URL} download="Steadyset.apk" className={buttonClass()}>
            <Icon name="download" size={20} />
            Install app
          </a>
          <p className="text-sm text-muted">This one is for Android. Your phone may ask you to allow the install. On an iPhone, open this page in Safari to get the iPhone version.</p>
        </div>
      )}
    </Section>
  );
}
