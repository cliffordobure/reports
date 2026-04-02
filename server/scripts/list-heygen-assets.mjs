/**
 * Lists HeyGen avatar_id and voice_id values for your account.
 * Usage (from server folder): node scripts/list-heygen-assets.mjs
 * Requires HEYGEN_API_KEY in .env or pass as first argument.
 */
import "dotenv/config";

const key = process.argv[2]?.trim() || process.env.HEYGEN_API_KEY?.trim();
if (!key) {
  console.error("Set HEYGEN_API_KEY in server/.env or run:");
  console.error("  node scripts/list-heygen-assets.mjs YOUR_API_KEY");
  process.exit(1);
}

const headers = { "x-api-key": key };

async function main() {
  console.log("--- Avatars (use avatar_id as HEYGEN_AVATAR_ID) ---\n");
  const avRes = await fetch("https://api.heygen.com/v2/avatars", { headers });
  const avJson = await avRes.json().catch(() => ({}));
  if (!avRes.ok) {
    console.error("Avatars error:", avJson.error || avJson.message || avRes.status);
  } else {
    const data = avJson.data || avJson;
    const list = data.avatars || [];
    const photos = data.talking_photos || [];
    if (!list.length && !photos.length) {
      console.log("Raw keys:", Object.keys(avJson), data && Object.keys(data));
    }
    for (const a of list.slice(0, 30)) {
      const id = a.avatar_id;
      const name = a.avatar_name || "?";
      const dv = a.default_voice_id ? `  default_voice: ${a.default_voice_id}` : "";
      console.log(`  ${id}\t${name}${dv}`);
    }
    if (list.length > 30) console.log(`  ... and ${list.length - 30} more avatars`);
    if (photos.length) {
      console.log("\n  (Talking photos — use talking_photo_id + different video API body; this app uses studio avatars above.)");
      for (const p of photos.slice(0, 5)) {
        console.log(`  ${p.talking_photo_id}\t${p.talking_photo_name} (photo avatar)`);
      }
    }
  }

  console.log("\n--- Voices (use voice_id as HEYGEN_VOICE_ID) ---\n");
  const vRes = await fetch("https://api.heygen.com/v2/voices", { headers });
  const vJson = await vRes.json().catch(() => ({}));
  if (!vRes.ok) {
    console.error("Voices error:", vJson.error || vJson.message || vRes.status);
  } else {
    const data = vJson.data || vJson;
    const list = data.voices || [];
    if (!list.length) {
      console.log("Raw keys:", Object.keys(vJson), data && Object.keys(data));
    }
    for (const v of list.slice(0, 40)) {
      const id = v.voice_id;
      const name = v.name || v.display_name || "?";
      const lang = v.language || v.locale || "";
      console.log(`  ${id}\t${name}\t${lang}`);
    }
    if (list.length > 40) console.log(`  ... and ${list.length - 40} more`);
  }

  console.log("\nCopy one avatar_id into HEYGEN_AVATAR_ID and one voice_id into HEYGEN_VOICE_ID in server/.env, then restart the API server.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
