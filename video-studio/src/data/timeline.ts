export const FPS = 30;
export const TOTAL_DURATION_FRAMES = 4080; // 136.00s

export const COLORS = {
  navy: '#0F172A',
  navyLight: '#1E293B',
  amber: '#F59E0B',
  amberLight: '#FEF3C7',
  amberTint: '#FFEEDE',
  bg: '#F8FAFC',
  white: '#FFFFFF',
  success: '#16A34A',
  successTint: '#DCFCE7',
  error: '#DC2626',
  errorTint: '#FEE2E2',
  border: '#E2E8F0',
  textMuted: '#64748B',
  textSecondary: '#334155',
} as const;

export const SCENES = {
  intro: { from: 0, duration: 333 }, // 0.00s - 11.10s
  problem: { from: 333, duration: 573 }, // 11.10s - 30.20s
  solution: { from: 906, duration: 510 }, // 30.20s - 47.20s
  demo1: { from: 1416, duration: 357 }, // 47.20s - 59.10s
  demo2: { from: 1773, duration: 516 }, // 59.10s - 76.30s
  history: { from: 2289, duration: 273 }, // 76.30s - 85.40s
  errorHandling: { from: 2562, duration: 556 }, // 85.40s - 103.93s
  impact: { from: 3118, duration: 554 }, // 103.93s - 122.40s
  outro: { from: 3672, duration: 408 }, // 122.40s - 136.00s
} as const;

export interface SubtitleCue {
  startSec: number;
  endSec: number;
  text: string;
  translation?: string;
  highlights?: string[];
}

export const SUBTITLES: SubtitleCue[] = [
  {
    startSec: 0.0,
    endSec: 5.2,
    text: 'Hello everyone, today I am presenting Haajari Voice AI,',
    highlights: ['Haajari Voice AI'],
  },
  {
    startSec: 5.7,
    endSec: 10.65,
    text: 'a voice-first construction workforce management platform designed for Bharat.',
    highlights: ['voice-first', 'Bharat'],
  },
  {
    startSec: 11.6,
    endSec: 19.48,
    text: "Problem: Across India, many construction contractors still use paper registers to manage workers'",
    highlights: ['Problem:', 'paper registers'],
  },
  {
    startSec: 19.48,
    endSec: 22.25,
    text: 'attendance, wage, and advance payments.',
    highlights: ['attendance', 'wage', 'advance payments'],
  },
  {
    startSec: 22.25,
    endSec: 29.95,
    text: 'This can lead to inaccurate records, payment disputes, and unnecessary administrative work.',
    highlights: ['inaccurate records', 'payment disputes'],
  },
  {
    startSec: 30.54,
    endSec: 37.88,
    text: 'The solution is that Haajari Voice AI simplifies the process by allowing contractors to manage',
    highlights: ['solution', 'Haajari Voice AI'],
  },
  {
    startSec: 37.88,
    endSec: 42.5,
    text: 'their workforce using natural voice commands in Hindi, Marathi, and English.',
    highlights: ['Hindi', 'Marathi', 'English'],
  },
  {
    startSec: 43.18,
    endSec: 46.7,
    text: 'Let me show how it works. Live demonstration.',
    highlights: ['Live demonstration'],
  },
  {
    startSec: 47.92,
    endSec: 54.8,
    text: 'So I will open the Haajari Voice AI dashboard and activate the microphone.',
    highlights: ['dashboard', 'microphone'],
  },
  {
    startSec: 55.14,
    endSec: 59.0,
    text: '“आज रमेश की हाजिरी लगाओ और 500 रुपये एडवांस दर्ज करो।”',
    translation: "Mark Ramesh's attendance today and record ₹500 advance.",
    highlights: ['रमेश', 'हाजिरी', '500 रुपये एडवांस'],
  },
  {
    startSec: 59.18,
    endSec: 66.86,
    text: 'The system understands the command and identifies the worker, exact attendance status, and advance',
    highlights: ['worker', 'attendance status', 'advance'],
  },
  {
    startSec: 66.86,
    endSec: 70.04,
    text: 'amount displayed on the confirmation screen.',
    highlights: ['confirmation screen'],
  },
  {
    startSec: 70.04,
    endSec: 75.85,
    text: 'After that, the record is saved and the dashboard is updated.',
    highlights: ['saved', 'dashboard is updated'],
  },
  {
    startSec: 76.8,
    endSec: 85.35,
    text: 'The contractor can also review the attendance and payment history without maintaining paper registers.',
    highlights: ['attendance', 'payment history'],
  },
  {
    startSec: 85.38,
    endSec: 87.6,
    text: 'Error handling.',
    highlights: ['Error handling'],
  },
  {
    startSec: 87.86,
    endSec: 91.7,
    text: 'Construction sites are often noisy. When a command is unclear,',
    highlights: ['noisy', 'unclear'],
  },
  {
    startSec: 91.9,
    endSec: 96.25,
    text: 'the system requests clarification instead of saving incorrect information.',
    highlights: ['requests clarification'],
  },
  {
    startSec: 96.5,
    endSec: 103.65,
    text: 'If multiple workers have the same name, the system will ask the contractor to select the correct worker.',
    highlights: ['multiple workers', 'select the correct worker'],
  },
  {
    startSec: 104.28,
    endSec: 115.25,
    text: 'Our goal is to reduce administrative work, improve attendance accuracy, and create transparent wage records for construction workers.',
    highlights: ['attendance accuracy', 'transparent wage records'],
  },
  {
    startSec: 115.46,
    endSec: 121.95,
    text: 'By making voice the primary interface, we aim to make digital workforce management more accessible.',
    highlights: ['voice', 'accessible'],
  },
  {
    startSec: 122.88,
    endSec: 128.3,
    text: 'Now Haajari Voice AI is more than a workforce management platform.',
    highlights: ['Haajari Voice AI'],
  },
  {
    startSec: 128.66,
    endSec: 132.4,
    text: 'It is a step toward accessible digital transformation of Bharat.',
    highlights: ['digital transformation of Bharat'],
  },
  {
    startSec: 132.82,
    endSec: 134.2,
    text: 'Thank you.',
    highlights: ['Thank you'],
  },
];
