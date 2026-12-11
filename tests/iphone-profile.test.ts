import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { iphoneProfile } from "../src/lib/pwa/iphoneProfile";

const icon = readFileSync("public/icons/apple-touch-icon.png");
const profile = iphoneProfile(icon.toString("base64"));
const value = (key: string) => [...profile.matchAll(new RegExp(`<key>${key}</key>\\s*<(\\w+)(?:/>|>([^<]*)</)`, "g"))].map((m) => m[2] ?? m[1]);

test("the iPhone download holds one web clip that opens the live site full-screen", () => {
  assert.deepEqual(value("PayloadType"), ["com.apple.webClip.managed", "Configuration"]);
  assert.deepEqual(value("URL"), ["https://steadyset.vercel.app/"]);
  assert.deepEqual(value("FullScreen"), ["true"]);
});

test("it can always be removed and carries the app's icon", () => {
  assert.deepEqual(value("IsRemovable"), ["true"]);
  assert.deepEqual(value("PayloadRemovalDisallowed"), ["false"]);
  assert.ok(Buffer.from(value("Icon")[0], "base64").equals(icon));
});

test("its ids are valid, different and never change, so a new download replaces the old one", () => {
  const ids = value("PayloadUUID");
  assert.deepEqual(ids, ["E2C1A7F4-3D7B-4C56-A1B9-0D4E8F6B92C7", "6B0B1D0E-8C55-4B0E-9D0B-5F0C7E2A41D3"]);
  assert.equal(new Set(value("PayloadIdentifier")).size, 2);
});
