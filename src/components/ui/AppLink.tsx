"use client";

import { APK_URL, IPHONE_URL, useInstallState } from "@/lib/pwa/install";
import { Icon } from "./Icon";

const link = "inline-flex items-center gap-1.5 font-semibold text-ink underline underline-offset-2";

/** A small link to the phone app for places outside Settings. Hidden where it's already installed. */
export function AppLink() {
  const state = useInstallState();
  if (state === "installed") return null;
  if (state === "ios")
    return (
      <>
        {/* no `download` here: Safari would save it as a file instead of offering to install it */}
        <a href={IPHONE_URL} className={link}>
          <Icon name="download" size={16} />
          Download for iPhone
        </a>
        <p className="text-muted mt-1.5">Then open the Settings app and tap Profile Downloaded.</p>
      </>
    );
  return (
    <a href={APK_URL} download="Steadyset.apk" className={link}>
      <Icon name="download" size={16} />
      Download for Android: APK
    </a>
  );
}
