import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { NextRequest } from 'next/server';

const BodySchema = z.object({
  text: z.string().min(1),
  level: z.enum(['A1','A2','B1','B2','C1']).optional().default('A2'),
});

type Correction = { from: string; to: string; explanation: string };
type GradeResult = { corrected: string; score: number; corrections: Correction[]; tips: string[] };

function mockGrade(text: string): GradeResult {
  let corrected = text;
  const corrections: Correction[] = [];

  // regras bobas mas úteis
  const rules: Array<[RegExp, string, string]> = [
    [/\bi go\b/gi, 'I went', "Use past tense 'went' when talking about yesterday or past events."],
    [/\bmeet\b/gi, 'met', "Past tense of 'meet' is 'met'."],
    [/\binformations\b/gi, 'information', "'Information' is uncountable in English."],
    [/\bpeoples\b/gi, 'people', "'People' is already plural."],
    [/\badvices\b/gi, 'advice', "'Advice' is uncountable in English."],
    [/\bi\b/g, 'I', "Pronoun 'I' is capitalized."],
    [/(\benglish\b)/g, 'English', "Languages and nationalities are capitalized."],
    [/\bi have a difficult\b/gi, 'I have difficulty', "Use the noun 'difficulty' instead of adjective 'difficult' after 'have'."],
  ];

  for (const [re, to, explanation] of rules) {
    if (re.test(corrected)) {
      const before = corrected;
      corrected = corrected.replace(re, to);
      if (before !== corrected) {
        corrections.push({ from: 'match', to, explanation });
      }
    }
  }

  // heuristic: se tiver 'yesterday' com 'go', reforça
  if (/yesterday/i.test(text) && /\bgo\b/i.test(text) && !/went/i.test(corrected)) {
    corrected = corrected.replace(/\bgo\b/gi, 'went');
    corrections.push({ from: 'go', to: 'went', explanation: "Use 'went' in the past tense with 'yesterday'." });
  }

  // score simples
  const penalty = Math.min(10, corrections.length) * 5; // 0..50
  const score = Math.max(40, 100 - penalty);

  // dicas
  const tips: string[] = [
    "Read your text out loud to catch awkward phrasing.",
    "Focus on consistent past tense when describing past events.",
    "Capitalize 'I' and language names like 'English'.",
  ];

  return { corrected: corrected.trim(), score, corrections, tips };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, level } = BodySchema.parse(body);

    const useMock = process.env.AI_TUTOR_MOCK === '1' || !process.env.OPENAI_API_KEY;

    if (useMock) {
      return NextResponse.json(mockGrade(text));
    }

    // ====== OpenAI (opcional) ======
    try {
      // @ts-ignore - lib `openai` no package.json
      const OpenAI = (await import('openai')).default;
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

      const sys = `You are an English tutor. Return a STRICT JSON with keys: corrected (string), score (0-100), corrections (array of {from,to,explanation}), tips (array of strings). Tailor difficulty for CEFR ${level}.`;
      const user = `Original:\n"""${text}"""`;

      const resp = await client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: sys },
          { role: 'user', content: user }
        ],
        temperature: 0.2,
        response_format: { type: 'json_object' },
      });

      const content = resp.choices?.[0]?.message?.content ?? '{}';
      const parsed = JSON.parse(content);
      // sanity check + fallback
      const result: GradeResult = {
        corrected: String(parsed.corrected ?? '').trim() || text,
        score: Math.max(0, Math.min(100, Number(parsed.score ?? 70))),
        corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
        tips: Array.isArray(parsed.tips) ? parsed.tips : [],
      };

      // última linha de defesa: se não veio nada, usa mock
      if (!result.corrected) return NextResponse.json(mockGrade(text));
      return NextResponse.json(result);
    } catch (e) {
      // fallback total
      return NextResponse.json(mockGrade(text));
    }
  } catch (err) {
    return NextResponse.json({ error: 'Bad Request' }, { status: 400 });
  }
}


