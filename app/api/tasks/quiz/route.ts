import { NextResponse } from 'next/server';

export async function GET() {
  const questions = [
    {
      id: 'q1',
      prompt: 'Choose the correct past form: "Yesterday I ___ to the store."',
      options: ['go', 'goes', 'gone', 'went'],
      answerIndex: 3,
      explanation: 'Past simple of "go" is "went".',
    },
    {
      id: 'q2',
      prompt: 'Select the correct sentence:',
      options: [
        'She don’t like coffee.',
        'She doesn’t likes coffee.',
        'She doesn’t like coffee.',
        'She not like coffee.',
      ],
      answerIndex: 2,
      explanation: '"She doesn’t like" is the correct negative form in present simple.',
    },
    {
      id: 'q3',
      prompt: 'Fill the gap: "I have a lot of ___ with English grammar."',
      options: ['difficult', 'difficulty', 'difficulties', 'difficultly'],
      answerIndex: 1,
      explanation: 'Use the noun "difficulty" after "have".',
    },
    {
      id: 'q4',
      prompt: 'Choose the uncountable noun:',
      options: ['advices', 'information', 'peoples', 'furnitures'],
      answerIndex: 1,
      explanation: '"Information" is uncountable (no plural form).',
    },
    {
      id: 'q5',
      prompt: 'Capitalize correctly: "i speak english."',
      options: [
        'I speak english.',
        'I speak English.',
        'i speak English.',
        'I Speak English.',
      ],
      answerIndex: 1,
      explanation: 'Capitalize "I" and "English".',
    },
  ];

  return NextResponse.json({ questions });
}

