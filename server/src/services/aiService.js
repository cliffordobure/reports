/**
 * Generates lab report sections. Preserves results & observations verbatim.
 * Uses OpenAI when OPENAI_API_KEY is set; otherwise a deterministic fallback for dev.
 */

const LAB_SECTIONS = [
  "aim",
  "apparatus",
  "procedure",
  "discussion",
  "conclusion",
];

export async function generateLabReportChemistry({ inputData }) {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (key) {
    return generateWithOpenAI({ inputData });
  }
  return fallbackLabReport({ inputData });
}

async function generateWithOpenAI({ inputData }) {
  const { default: OpenAI } = await import("openai");
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const system = `You are an academic writing assistant for chemistry lab reports.
Rules:
- Output valid JSON only, no markdown fences.
- Keys: aim, apparatus, procedure, discussion, conclusion (strings).
- Do NOT paraphrase or alter the user's "results" or "observations" — you will include them only in discussion/conclusion by reference, never replace their text.
- Vary phrasing across runs (professional tone).
- Use the student's name where appropriate in conclusion.`;

  const userPayload = JSON.stringify(inputData);

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.85,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      {
        role: "user",
        content: `Generate lab report sections for this input (keep results/observations intact in the real report; do not copy them into aim/apparatus/procedure unless needed as one short quote):\n${userPayload}`,
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content || "{}";
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("AI returned invalid JSON");
  }
  for (const k of LAB_SECTIONS) {
    if (typeof parsed[k] !== "string") {
      parsed[k] = String(parsed[k] ?? "");
    }
  }
  return {
    sections: parsed,
    preserved: {
      results: inputData.results,
      observations: inputData.observations,
    },
  };
}

function fallbackLabReport({ inputData }) {
  const name = inputData.studentName || "the student";
  const exp = inputData.experiment || "the experiment";
  const seed = Date.now() % 3;
  const intros = [
    "To determine key quantitative relationships",
    "To investigate the chemical behaviour described in the experiment brief",
    "To apply titration principles to obtain reliable measurements",
  ];
  return {
    sections: {
      aim: `${intros[seed]} for: ${exp}.`,
      apparatus:
        "Burette, pipette, conical flask, funnel, standard solutions, indicator, wash bottle, retort stand and clamp, safety equipment as per lab policy.",
      procedure:
        "Calibrate glassware where required. Prepare solutions per lab manual. Titrate slowly with swirling until endpoint. Record all volumes and repeat for concordant titre values.",
      discussion: `Results and observations supplied by ${name} are reported without modification in the results section. The endpoint and titre values should be interpreted against expected stoichiometry for ${exp}. Discuss precision (concordant titres), possible systematic errors (overshooting endpoint, CO₂ absorption), and consistency with theory.`,
      conclusion: `${name} completed ${exp}. Conclusions must follow directly from the submitted results and observations; recommend confirming calculations and noting any anomalies for instructor review.`,
    },
    preserved: {
      results: inputData.results,
      observations: inputData.observations,
    },
  };
}
