// The iPhone download. iPhones can't open an APK, and an iPhone app file only installs from the App
// Store or with a paid Apple developer account. What a website may hand out is a configuration
// profile holding a "web clip": it puts Steadyset's icon on the Home Screen and opens the live site
// full-screen, so like the Android app it updates with every deploy.

const SITE = "https://steadyset.vercel.app/";

/** Fixed on purpose: downloading again then replaces the installed profile instead of adding a second icon. */
const PROFILE_UUID = "6B0B1D0E-8C55-4B0E-9D0B-5F0C7E2A41D3";
const CLIP_UUID = "E2C1A7F4-3D7B-4C56-A1B9-0D4E8F6B92C7";

/** The .mobileconfig file. `iconBase64` is the Home Screen icon, a PNG. */
export function iphoneProfile(iconBase64: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>Icon</key>
      <data>${iconBase64}</data>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>Steadyset</string>
      <key>PayloadDescription</key>
      <string>Adds the Steadyset icon to the Home Screen.</string>
      <key>PayloadDisplayName</key>
      <string>Steadyset</string>
      <key>PayloadIdentifier</key>
      <string>app.vercel.steadyset.iphone.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>${CLIP_UUID}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${SITE}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Puts Steadyset on your Home Screen. It only adds the app's icon and changes no settings on your iPhone.</string>
  <key>PayloadDisplayName</key>
  <string>Steadyset</string>
  <key>PayloadIdentifier</key>
  <string>app.vercel.steadyset.iphone</string>
  <key>PayloadOrganization</key>
  <string>Steadyset</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>${PROFILE_UUID}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;
}
