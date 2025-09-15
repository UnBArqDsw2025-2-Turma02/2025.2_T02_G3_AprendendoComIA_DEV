import OpenAI from 'openai';
import { connectToDatabase } from '@/lib/db';
import { z } from 'zod';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import type { NextRequest } from 'next/server';

const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

const TutorSchema = z.object({
  userText: z.string().min(1).max(4000),
  userLevel: z.enum(['A1','A2','B1','B2','C1']).default('B1'),
  mode: z.enum(['conversation','writing']).default('conversation'),
  sessionId: z.string().uuid().optional(),
});

const ResponseSchema = z.object({
  reply: z.string(),
  corrections: z.array(z.object({
    original: z.string(),
    corrected: z.string(),
    explanation: z.string(),
    rule: z.string().optional(),
  })).max(3).default([]),
  miniExercise: z.object({
    type: z.string(),
    question: z.string(),
    options: z.array(z.string()).optional(),
    correct: z.number().optional(),
    explanation: z.string().optional(),
  }).nullable().optional(),
});

const getTutorPrompt = (userLevel: string) => `You are an English tutor for Brazilian Portuguese speakers learning English.

User Level: ${userLevel} (CEFR)
Your role:
1. Respond naturally in English first
2. Provide up to 3 corrections with brief explanations in Portuguese
3. Create 1 quick exercise based on the user's input
4. Be encouraging and motivating
5. Adapt vocabulary and complexity to the user's CEFR level

Format your response as JSON:
{
  "reply": "Natural English response",
  "corrections": [
    {
      "original": "user's text",
      "corrected": "corrected version", 
      "explanation": "Brief explanation in Portuguese",
      "rule": "Grammar rule name"
    }
  ],
  "miniExercise": {
    "type": "multiple_choice",
    "question": "Question text",
    "options": ["option1", "option2", "option3", "option4"],
    "correct": 0,
    "explanation": "Why this answer is correct"
  }
}

Keep corrections to maximum 3 items. Be gentle and encouraging.`;

function getMockTutorResponse(userText: string, userLevel: string) {
  const mockReplies: Record<string, string> = {
    A1: "That's a great start! Let me help you improve this sentence.",
    A2: "Good effort! I can see you're making progress with your English.",
    B1: "Nice work! Your English is developing well. Let me give you some feedback.",
    B2: "Excellent! You're expressing yourself clearly. Here are a few suggestions.",
    C1: "Very well articulated! Your English is quite advanced. Let me offer some refinements.",
  };
  return {
    reply: mockReplies[userLevel] || mockReplies.B1,
    corrections: [
      {
        original: 'I go to school yesterday',
        corrected: 'I went to school yesterday',
        explanation: "Use past tense 'went' for actions that happened in the past",
        rule: 'Past Simple Tense',
      }
    ],
    miniExercise: {
      type: 'multiple_choice',
      question: 'Choose the correct past tense:',
      options: ['I go','I went','I going','I goes'],
      correct: 1,
      explanation: "Past tense of 'go' is 'went'",
    }
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userText, userLevel, mode, sessionId } = TutorSchema.parse(body);

    const token = cookies().get('auth_token')?.value;
    const secret = process.env.JWT_SECRET || 'change-me';
    let userId: string | null = null;
    if (token) {
      try { userId = (jwt.verify(token, secret) as any).sub as string; } catch {}
    }

    if (process.env.AI_TUTOR_MOCK === '1' || !process.env.OPENAI_API_KEY) {
      const mockResponse = getMockTutorResponse(userText, userLevel);
      return Response.json(mockResponse);
    }

    try {
      const prompt = getTutorPrompt(userLevel);
      const completion = await openai!.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: userText },
        ],
        temperature: 0.7,
      });

      const responseText = completion.choices[0].message.content!;
      try {
        const parsed = ResponseSchema.parse(JSON.parse(responseText));
        if (userId && sessionId) {
          const { db } = await connectToDatabase();
          await db.collection('chatTurns').insertMany([
            { _id: `${sessionId}:u:${Date.now()}`, sessionId: sessionId as string, userId: userId as string, role: 'user', text: userText, createdAt: new Date() } as any,
            { _id: `${sessionId}:t:${Date.now()}`, sessionId: sessionId as string, userId: userId as string, role: 'tutor', text: parsed.reply, corrections: parsed.corrections, exercise: parsed.miniExercise, createdAt: new Date() } as any,
          ]);
        }
        return Response.json(parsed);
      } catch {
        const fallback = { reply: responseText, corrections: [], miniExercise: null };
        if (userId && sessionId) {
          const { db } = await connectToDatabase();
          await db.collection('chatTurns').insertMany([
            { _id: `${sessionId}:u:${Date.now()}`, sessionId: sessionId as string, userId: userId as string, role: 'user', text: userText, createdAt: new Date() } as any,
            { _id: `${sessionId}:t:${Date.now()}`, sessionId: sessionId as string, userId: userId as string, role: 'tutor', text: fallback.reply, corrections: [], exercise: null, createdAt: new Date() } as any,
          ]);
        }
        return Response.json(fallback);
      }
    } catch (error) {
      console.error('OpenAI Error:', error);
      const mockResponse = getMockTutorResponse(userText, userLevel);
      return Response.json(mockResponse);
    }
  } catch (error) {
    console.error('API Error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}


