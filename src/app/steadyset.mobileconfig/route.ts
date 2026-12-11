import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { iphoneProfile } from "@/lib/pwa/iphoneProfile";

// The iPhone download, made once at build time. The content type is what makes Safari offer to
// install it as a profile instead of showing or saving a text file.
export const dynamic = "force-static";

export async function GET() {
  const icon = await readFile(join(process.cwd(), "public/icons/apple-touch-icon.png"));
  return new Response(iphoneProfile(icon.toString("base64")), { headers: { "Content-Type": "application/x-apple-aspen-config" } });
}
