import { generateEducationalDiagram, isConceptVizConfigured } from "./conceptVizService.js";
import {
  createTeachingVideo,
  isHeyGenConfigured,
  pollVideoUntilDone,
} from "./heygenService.js";

function buildNarrationScript(topic, slides, script) {
  const parts = [];
  parts.push(`Hello. In this lesson we study ${topic}.`);
  if (script?.introduction) parts.push(script.introduction);
  for (const s of slides || []) {
    if (s?.title && s?.narration) {
      parts.push(`${s.title}. ${s.narration}`);
    }
  }
  if (script?.summary) parts.push(`To summarize: ${script.summary}`);
  let text = parts.join("\n\n");
  if (text.length > 4900) {
    text = `${text.slice(0, 4850)}\n\n… (lesson continues in the on-screen slides.)`;
  }
  return text;
}

/**
 * Adds ConceptViz image URLs to diagrams; starts HeyGen video and polls when configured.
 */
export async function enrichLessonMedia({
  topic,
  educationLevel,
  diagrams,
  slides,
  script,
}) {
  const levelLabel =
    educationLevel === "primary" ? "primary school" : "high school";

  let nextDiagrams = (diagrams || []).map((d) => ({
    title: d.title,
    description: d.description,
    imageUrl: d.imageUrl,
    source: d.source,
  }));

  if (isConceptVizConfigured() && nextDiagrams.length > 0) {
    const max = Math.min(3, nextDiagrams.length, Number(process.env.CONCEPTVIZ_MAX_PER_LESSON || 3));
    for (let i = 0; i < max; i++) {
      const d = nextDiagrams[i];
      const prompt = [
        `Clean educational science diagram for ${levelLabel} students.`,
        `Topic: ${topic}.`,
        `Figure: ${d.title}.`,
        d.description,
        "Use clear labels, accurate proportions, light background, suitable for a textbook.",
      ].join(" ");
      try {
        const imageUrl = await generateEducationalDiagram(prompt);
        if (imageUrl) {
          nextDiagrams[i] = {
            ...d,
            imageUrl,
            source: "conceptviz",
          };
        }
      } catch (e) {
        nextDiagrams[i] = {
          ...d,
          imageError: e.message || "ConceptViz error",
        };
      }
    }
  }

  const media = {
    diagrams: nextDiagrams,
    videoUrl: null,
    videoJobId: null,
    videoStatus: "none",
    videoError: null,
    videoThumbnailUrl: null,
  };

  if (!isHeyGenConfigured()) {
    return media;
  }

  try {
    const narration = buildNarrationScript(topic, slides, script);
    const videoId = await createTeachingVideo({
      title: `Lesson: ${topic}`,
      narrationText: narration,
    });
    media.videoJobId = videoId;
    media.videoStatus = "processing";

    const poll = await pollVideoUntilDone(videoId);
    if (poll.pending) {
      media.videoStatus = "processing";
    } else if (poll.error) {
      media.videoStatus = "failed";
      media.videoError = poll.error;
    } else {
      media.videoUrl = poll.videoUrl || null;
      media.videoThumbnailUrl = poll.thumbnailUrl || null;
      media.videoStatus = media.videoUrl ? "completed" : "failed";
      if (!media.videoUrl) {
        media.videoError = "HeyGen completed without a video URL";
      }
    }
  } catch (e) {
    media.videoStatus = "failed";
    media.videoError = e.message || "HeyGen error";
  }

  return media;
}
