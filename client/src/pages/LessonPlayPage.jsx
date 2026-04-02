import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";

function useSpeechCleanup() {
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);
}

export default function LessonPlayPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState(null);
  const [error, setError] = useState("");
  const [genLoading, setGenLoading] = useState(false);
  const [idx, setIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [videoRefreshing, setVideoRefreshing] = useState(false);
  const [integrConfig, setIntegrConfig] = useState(null);

  useSpeechCleanup();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [l, cfg] = await Promise.all([api.getLesson(id), api.paymentsConfig()]);
        if (!cancelled) {
          setLesson(l);
          setIntegrConfig(cfg);
          if (l.paymentStatus !== "success") {
            navigate(`/learn/${id}/payment`, { replace: true });
          }
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  const load = useCallback(async () => {
    const l = await api.getLesson(id);
    setLesson(l);
    return l;
  }, [id]);

  function stopSpeech() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  function speakText(text) {
    if (!window.speechSynthesis) {
      setError("This browser cannot read aloud. Read the text on screen.");
      return;
    }
    stopSpeech();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.88;
    u.pitch = 1;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  }

  function speakSlide(i) {
    const slides = lesson?.slides || [];
    const s = slides[i];
    if (!s) return;
    speakText(`${s.title}. ${s.narration}`);
  }

  function playAllFromHere() {
    const slides = lesson?.slides || [];
    if (!window.speechSynthesis || slides.length === 0) return;
    stopSpeech();
    let j = idx;
    const playNext = () => {
      if (j >= slides.length) {
        setSpeaking(false);
        return;
      }
      setIdx(j);
      const s = slides[j];
      const u = new SpeechSynthesisUtterance(`${s.title}. ${s.narration}`);
      u.rate = 0.88;
      j += 1;
      u.onend = () => playNext();
      u.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(u);
    };
    playNext();
  }

  async function refreshHeyGenVideo() {
    setVideoRefreshing(true);
    setError("");
    try {
      const st = await api.lessonVideoStatus(id);
      setLesson((prev) =>
        prev
          ? {
              ...prev,
              videoUrl: st.videoUrl ?? prev.videoUrl,
              videoThumbnailUrl: st.videoThumbnailUrl ?? prev.videoThumbnailUrl,
              videoStatus: st.videoStatus ?? prev.videoStatus,
              videoError: st.videoError ?? prev.videoError,
            }
          : prev
      );
    } catch (e) {
      setError(e.message || "Could not refresh video status");
    } finally {
      setVideoRefreshing(false);
    }
  }

  async function generate() {
    setGenLoading(true);
    setError("");
    try {
      const l = await api.generateLesson(id);
      setLesson(l);
      setIdx(0);
      try {
        setIntegrConfig(await api.paymentsConfig());
      } catch {
        /* ignore */
      }
    } catch (e) {
      setError(e.message || "Generation failed");
      try {
        await load();
      } catch {
        /* ignore */
      }
    } finally {
      setGenLoading(false);
    }
  }

  async function regenerateLesson() {
    if (
      !window.confirm(
        "Regenerate this lesson? This will call OpenAI and HeyGen/ConceptViz again (usage charges may apply) and replace slides, quiz, video, and diagrams."
      )
    ) {
      return;
    }
    await generate();
  }

  if (error && !lesson) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <p className="text-red-600">{error}</p>
        <Link to="/learn" className="text-violet-600 mt-4 inline-block">
          Back
        </Link>
      </div>
    );
  }

  if (!lesson) {
    return <div className="max-w-5xl mx-auto px-4 py-16 text-slate-500">Loading…</div>;
  }

  const slides = lesson.slides || [];
  const diagrams = lesson.diagrams || [];
  const slide = slides[idx];
  const dlen = Math.max(diagrams.length, 1);
  const diagram = diagrams[idx % dlen];
  const videoStatus = lesson.videoStatus || "none";
  const heygenOn = integrConfig?.heygenEnabled === true;

  if (lesson.generationStatus !== "complete") {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-xl font-bold text-ink">{lesson.topic}</h1>
        {lesson.generationStatus === "pending" && (
          <p className="mt-4 text-slate-600">Generating your lesson… please wait.</p>
        )}
        {lesson.generationStatus === "failed" && (
          <p className="mt-4 text-red-600">{lesson.generationError || "Generation failed."}</p>
        )}
        {(lesson.generationStatus === "idle" || lesson.generationStatus === "failed") && (
          <button
            type="button"
            onClick={generate}
            disabled={genLoading}
            className="mt-6 rounded-xl bg-violet-600 px-6 py-3 text-white font-semibold hover:bg-violet-700 disabled:opacity-60"
          >
            {genLoading ? "Generating…" : "Generate AI lesson"}
          </button>
        )}
        <Link to="/learn" className="block mt-8 text-violet-600 text-sm">
          ← All lessons
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">{lesson.topic}</h1>
          <p className="text-xs text-slate-500 capitalize">{lesson.educationLevel}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/learn/${id}/quiz`}
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
          >
            Take quiz
          </Link>
          <button
            type="button"
            onClick={regenerateLesson}
            disabled={genLoading}
            className="rounded-lg border border-violet-300 bg-violet-50 px-4 py-2 text-sm font-medium text-violet-800 hover:bg-violet-100 disabled:opacity-60"
          >
            {genLoading ? "Working…" : "Regenerate lesson"}
          </button>
          <Link
            to="/learn"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Dashboard
          </Link>
        </div>
      </div>

      {lesson.videoUrl ? (
        <div className="mb-6 rounded-xl overflow-hidden border border-slate-200 bg-black aspect-video max-h-[480px]">
          <video
            src={lesson.videoUrl}
            controls
            playsInline
            poster={lesson.videoThumbnailUrl || undefined}
            className="w-full h-full object-contain bg-black"
            title="HeyGen instructor video"
          />
        </div>
      ) : videoStatus === "processing" ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
          <p className="font-medium">Instructor video is still rendering…</p>
          <p className="mt-1 text-amber-800/90">
            HeyGen can take a few minutes. Use the slides and browser voice below while you wait,
            then check again.
          </p>
          <button
            type="button"
            onClick={refreshHeyGenVideo}
            disabled={videoRefreshing}
            className="mt-3 rounded-lg bg-amber-700 px-4 py-2 text-white text-sm font-medium hover:bg-amber-800 disabled:opacity-60"
          >
            {videoRefreshing ? "Checking…" : "Check video status"}
          </button>
        </div>
      ) : videoStatus === "failed" && lesson.videoError ? (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-800">
          <p className="font-medium">Video generation failed</p>
          <p className="mt-1">{lesson.videoError}</p>
          <p className="mt-2 text-xs text-red-700">
            You can still use slide playback with your browser voice. Verify HeyGen API keys and
            avatar/voice IDs in server settings.
          </p>
        </div>
      ) : !heygenOn ? (
        <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-medium text-ink">HeyGen is not active on the server</p>
          <p className="mt-2">
            The API needs <code className="bg-white px-1 rounded text-xs">HEYGEN_API_KEY</code>,{" "}
            plus a real{" "}
            <code className="bg-white px-1 rounded text-xs">HEYGEN_AVATAR_ID</code> and{" "}
            <code className="bg-white px-1 rounded text-xs">HEYGEN_VOICE_ID</code> from HeyGen’s
            API (not the same value as the API key). Restart the Node server after editing{" "}
            <code className="bg-white px-1 rounded text-xs">.env</code>, then check the server
            console for{" "}
            <code className="bg-white px-1 rounded text-xs">[HeyGen] Instructor video enabled</code>
            .
          </p>
        </div>
      ) : (
        <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-medium text-ink">No instructor video on this lesson yet</p>
          <p className="mt-2">
            This usually means the lesson was generated <strong>before</strong> HeyGen was
            configured correctly, or avatar/voice IDs were invalid so the run was skipped/failed.
          </p>
          <p className="mt-2">
            Confirm <code className="bg-white px-1 rounded text-xs">HEYGEN_AVATAR_ID</code> and{" "}
            <code className="bg-white px-1 rounded text-xs">HEYGEN_VOICE_ID</code> come from{" "}
            <code className="bg-white px-1 rounded text-xs">GET /v2/avatars</code> and{" "}
            <code className="bg-white px-1 rounded text-xs">GET /v2/voices</code> (see HeyGen API
            docs). They must be <strong>different</strong> strings from each other and from the API
            key.
          </p>
          <button
            type="button"
            onClick={regenerateLesson}
            disabled={genLoading}
            className="mt-3 rounded-lg bg-violet-600 px-4 py-2 text-white text-sm font-medium hover:bg-violet-700 disabled:opacity-60"
          >
            {genLoading ? "Regenerating…" : "Regenerate lesson (create video)"}
          </button>
          <p className="mt-3 text-xs text-slate-600">
            Until then, use <strong>Play slide</strong> for spoken playback in the browser.
          </p>
        </div>
      )}

      <div className="grid md:grid-cols-5 gap-6">
        <div className="md:col-span-3 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm min-h-[220px]">
            <p className="text-xs font-medium text-violet-600 uppercase tracking-wide">
              Slide {idx + 1} / {slides.length}
            </p>
            <h2 className="font-display text-lg font-semibold text-ink mt-2">{slide?.title}</h2>
            <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-wrap">
              {slide?.narration}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              disabled={idx === 0}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setIdx((i) => Math.min(slides.length - 1, i + 1))}
              disabled={idx >= slides.length - 1}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
            <button
              type="button"
              onClick={() => speakSlide(idx)}
              disabled={speaking}
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {speaking ? "Playing…" : "Play slide"}
            </button>
            <button
              type="button"
              onClick={playAllFromHere}
              disabled={speaking}
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-60"
            >
              Play from here
            </button>
            <button
              type="button"
              onClick={stopSpeech}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
            >
              Stop
            </button>
          </div>
        </div>

        <div className="md:col-span-2 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-violet-50/50 p-4">
            <h3 className="text-sm font-semibold text-ink">Visual aid</h3>
            {diagrams.length === 0 ? (
              <p className="text-sm text-slate-600 mt-2">No diagrams for this lesson.</p>
            ) : (
              <>
                <p className="text-xs text-violet-700 font-medium mt-2">{diagram?.title}</p>
                {diagram?.imageUrl ? (
                  <img
                    src={diagram.imageUrl}
                    alt={diagram.title || "Lesson diagram"}
                    className="mt-3 w-full rounded-lg border border-slate-200 bg-white object-contain max-h-64"
                    loading="lazy"
                  />
                ) : null}
                <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap">
                  {diagram?.description}
                </p>
                {diagram?.imageError ? (
                  <p className="text-xs text-amber-700 mt-2">Image: {diagram.imageError}</p>
                ) : null}
                {!diagram?.imageUrl && !diagram?.imageError ? (
                  <p className="text-xs text-slate-500 mt-2">
                    Add <code className="bg-white/80 px-1 rounded">CONCEPTVIZ_API_KEY</code> to
                    generate labelled diagrams automatically.
                  </p>
                ) : null}
              </>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
            <p className="font-medium text-ink text-sm mb-2">Outline</p>
            <ul className="space-y-1 text-xs">
              {lesson.script?.introduction && (
                <li>
                  <strong>Intro:</strong> {lesson.script.introduction.slice(0, 120)}…
                </li>
              )}
              {(lesson.script?.steps || []).map((s, i) => (
                <li key={i}>
                  {s.title}: {s.detail.slice(0, 80)}
                  {s.detail.length > 80 ? "…" : ""}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
