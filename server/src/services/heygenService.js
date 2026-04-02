/**
 * HeyGen — avatar teaching video (https://docs.heygen.com)
 */

const HEYGEN_BASE = "https://api.heygen.com";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getApiKey() {
  return String(process.env.HEYGEN_API_KEY || "").trim();
}

export function isHeyGenConfigured() {
  const key = getApiKey();
  const avatar = String(process.env.HEYGEN_AVATAR_ID || "").trim();
  const voice = String(process.env.HEYGEN_VOICE_ID || "").trim();
  return Boolean(key && avatar && voice);
}

function heygenHeaders() {
  return {
    "x-api-key": getApiKey(),
    "Content-Type": "application/json",
  };
}

/**
 * Create avatar video from narration text (max ~5000 chars per HeyGen limits).
 * @returns {Promise<string>} video_id
 */
export async function createTeachingVideo({ title, narrationText }) {
  if (!isHeyGenConfigured()) {
    throw new Error("HeyGen is not configured (HEYGEN_API_KEY, HEYGEN_AVATAR_ID, HEYGEN_VOICE_ID)");
  }

  const avatarId = String(process.env.HEYGEN_AVATAR_ID).trim();
  const voiceId = String(process.env.HEYGEN_VOICE_ID).trim();
  const speed = Math.min(
    1.5,
    Math.max(0.5, Number(process.env.HEYGEN_VOICE_SPEED || 0.92))
  );

  const text = String(narrationText || "").trim().slice(0, 5000);
  if (text.length < 20) {
    throw new Error("Narration too short for video generation");
  }

  const body = {
    title: String(title || "Lesson").slice(0, 200),
    video_inputs: [
      {
        character: {
          type: "avatar",
          avatar_id: avatarId,
        },
        voice: {
          type: "text",
          voice_id: voiceId,
          input_text: text,
          speed,
        },
      },
    ],
  };

  const res = await fetch(`${HEYGEN_BASE}/v2/video/generate`, {
    method: "POST",
    headers: heygenHeaders(),
    body: JSON.stringify(body),
  });

  const json = await res.json().catch(() => ({}));
  if (json.error) {
    const msg =
      json.error?.message ||
      json.error?.detail ||
      (typeof json.error === "string" ? json.error : JSON.stringify(json.error));
    throw new Error(msg || "HeyGen create video failed");
  }

  const videoId = json.data?.video_id;
  if (!videoId) {
    throw new Error("HeyGen did not return video_id");
  }
  return String(videoId);
}

/**
 * @returns {Promise<{ status: string, videoUrl?: string, thumbnailUrl?: string, error?: string }>}
 */
export async function getVideoStatus(videoId) {
  const key = getApiKey();
  if (!key || !videoId) {
    return { status: "unknown" };
  }

  const url = `${HEYGEN_BASE}/v1/video_status.get?video_id=${encodeURIComponent(videoId)}`;
  const res = await fetch(url, { headers: { "x-api-key": key } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      status: "unknown",
      error: json.message || `HeyGen status HTTP ${res.status}`,
    };
  }
  const d = json.data;
  if (!d) {
    return { status: "unknown", error: json.message || "No data" };
  }

  const status = String(d.status || "unknown");
  if (status === "completed") {
    return {
      status: "completed",
      videoUrl: d.video_url || null,
      thumbnailUrl: d.thumbnail_url || null,
    };
  }
  if (status === "failed") {
    const err = d.error;
    const msg =
      typeof err === "object" && err?.message
        ? err.message
        : typeof err === "string"
          ? err
          : "Video rendering failed";
    return { status: "failed", error: msg };
  }
  return { status };
}

/**
 * Poll until completed, failed, or max attempts.
 * @returns {Promise<{ videoUrl?: string, thumbnailUrl?: string, pending?: boolean, error?: string }>}
 */
export async function pollVideoUntilDone(videoId, options = {}) {
  const maxAttempts = Number(options.maxAttempts ?? process.env.HEYGEN_POLL_ATTEMPTS ?? 55);
  const intervalMs = Number(options.intervalMs ?? process.env.HEYGEN_POLL_INTERVAL_MS ?? 3000);

  for (let i = 0; i < maxAttempts; i++) {
    if (i > 0) await sleep(intervalMs);
    const r = await getVideoStatus(videoId);
    if (r.status === "completed") {
      return { videoUrl: r.videoUrl, thumbnailUrl: r.thumbnailUrl };
    }
    if (r.status === "failed") {
      return { error: r.error || "failed" };
    }
  }
  return { pending: true };
}
