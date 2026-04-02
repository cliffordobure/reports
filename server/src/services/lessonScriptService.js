/**
 * AVLM: structured lesson for primary / high school + quiz + slide narrations.
 * videoUrl null until HeyGen/Synthesia integration.
 */

const LEVEL_GUIDE = {
  primary:
    "Learners are primary school age: use very clear, friendly language, short sentences, concrete examples, and avoid jargon unless explained simply.",
  highschool:
    "Learners are high school students: use accurate scientific vocabulary, structured reasoning, and exam-relevant depth while staying clear.",
};

function normalizeQuestions(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return list.slice(0, 6).map((q, i) => {
    const id = String(q.id || `q${i + 1}`);
    const type = q.type === "short" ? "short" : "mcq";
    const question = String(q.question || "").trim();
    const options = Array.isArray(q.options) ? q.options.map(String) : [];
    const correctAnswer = String(q.correctAnswer ?? "").trim();
    const explanation = String(q.explanation || "").trim();
    return { id, type, question, options, correctAnswer, explanation };
  });
}

function normalizeSlides(raw, topic) {
  const list = Array.isArray(raw) ? raw : [];
  if (list.length === 0) {
    return [
      {
        title: "Welcome",
        narration: `In this lesson we explore ${topic} step by step.`,
      },
    ];
  }
  return list.map((s, i) => ({
    title: String(s.title || `Part ${i + 1}`).slice(0, 200),
    narration: String(s.narration || s.text || "").slice(0, 4000),
  }));
}

function normalizeDiagrams(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return list.slice(0, 4).map((d, i) => ({
    title: String(d.title || `Visual ${i + 1}`).slice(0, 120),
    description: String(d.description || "").slice(0, 2000),
  }));
}

export async function generateLessonContent({ topic, educationLevel }) {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (key) {
    return generateWithOpenAI({ topic, educationLevel });
  }
  return fallbackLesson({ topic, educationLevel });
}

async function generateWithOpenAI({ topic, educationLevel }) {
  const { default: OpenAI } = await import("openai");
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const guide = LEVEL_GUIDE[educationLevel] || LEVEL_GUIDE.highschool;

  const system = `You are an expert science teacher creating a self-study lesson.
${guide}
Output valid JSON only (no markdown).
Schema:
{
  "introduction": string (2-4 sentences),
  "steps": [ { "title": string, "detail": string } ] (4-7 steps),
  "examples": [ string ] (2-3 short examples),
  "summary": string,
  "slides": [ { "title": string, "narration": string } ] (6-12 slides; narration is spoken aloud, 2-5 sentences each),
  "diagrams": [ { "title": string, "description": string } ] (2-3; description = visual to display, labels and parts),
  "questions": [ { "id": string, "type": "mcq"|"short", "question": string, "options": string[] (4 for mcq), "correctAnswer": string, "explanation": string } ]
}
Include 3-5 questions: at least 2 mcq and at least 1 short.
Topic: ${topic}`;

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.7,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      {
        role: "user",
        content: `Create the full lesson JSON for the topic: "${topic}". Education level: ${educationLevel}.`,
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content || "{}";
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("AI returned invalid lesson JSON");
  }

  const script = {
    introduction: String(parsed.introduction || "").trim(),
    steps: Array.isArray(parsed.steps)
      ? parsed.steps.map((s) => ({
          title: String(s.title || "").trim(),
          detail: String(s.detail || "").trim(),
        }))
      : [],
    examples: Array.isArray(parsed.examples) ? parsed.examples.map(String) : [],
    summary: String(parsed.summary || "").trim(),
  };

  return {
    script,
    slides: normalizeSlides(parsed.slides, topic),
    diagrams: normalizeDiagrams(parsed.diagrams),
    questions: normalizeQuestions(parsed.questions),
    videoUrl: null,
  };
}

function fallbackLesson({ topic, educationLevel }) {
  const simple = educationLevel === "primary";
  const script = {
    introduction: simple
      ? `Today we learn about ${topic}. We will go slowly so you can follow each idea.`
      : `This lesson introduces ${topic} with structured steps suitable for self-study and exam revision.`,
    steps: [
      {
        title: "What is it?",
        detail: simple
          ? `${topic} is an important idea in science. We start by picturing what happens in the real world.`
          : `Define ${topic} precisely and identify the core quantities or relationships involved.`,
      },
      {
        title: "Why it matters",
        detail: simple
          ? `Understanding ${topic} helps explain things you see around you.`
          : `${topic} connects to other topics; knowing it makes harder questions easier.`,
      },
      {
        title: "How it works",
        detail: simple
          ? `Think step by step: first one thing happens, then the next, like a short story.`
          : `Break the process into stages: inputs, mechanism, outputs, and common conditions.`,
      },
      {
        title: "Check yourself",
        detail: `Try to say ${topic} in your own words without looking at notes.`,
      },
    ],
    examples: simple
      ? [`A simple example of ${topic} in daily life.`, `A second short example you can picture.`]
      : [`Worked example for ${topic} (sketch).`, `Boundary case or common trap.`],
    summary: simple
      ? `Remember the main idea of ${topic} and one example you like.`
      : `Summarise definitions, key equations or rules, and typical exam prompts for ${topic}.`,
  };

  const slides = [
    { title: "Introduction", narration: script.introduction },
    ...script.steps.map((s) => ({
      title: s.title,
      narration: `${s.title}. ${s.detail}`,
    })),
    { title: "Examples", narration: script.examples.join(" ") },
    { title: "Summary", narration: script.summary },
  ];

  const diagrams = [
    {
      title: "Concept map",
      description: `Central label: ${topic}. Branch with 3 short keywords from the lesson.`,
    },
    {
      title: "Simple process",
      description: `Three boxes in a row: start, middle, end, with arrows, for ${topic}.`,
    },
  ];

  const questions = normalizeQuestions([
    {
      id: "q1",
      type: "mcq",
      question: `Which best describes ${topic}?`,
      options: [
        "A core idea we use to explain observations",
        "Only a historical story",
        "Something unrelated to experiments",
        "Only a name with no meaning",
      ],
      correctAnswer: "A core idea we use to explain observations",
      explanation: "Scientific topics explain patterns we can test or observe.",
    },
    {
      id: "q2",
      type: "mcq",
      question: "Why study step by step?",
      options: [
        "To skip hard ideas",
        "To build understanding safely",
        "To avoid practice",
        "To memorise without meaning",
      ],
      correctAnswer: "To build understanding safely",
      explanation: "Small steps reduce confusion and improve retention.",
    },
    {
      id: "q3",
      type: "short",
      question: `In one sentence, what is ${topic}?`,
      correctAnswer: topic,
      explanation: "Your answer should mention the main idea in your own words.",
    },
  ]);

  return { script, slides, diagrams, questions, videoUrl: null };
}
