import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  GraduationCap,
  Zap,
  BookOpen,
  Sliders,
  BarChart3,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../components/AuthContext';
import Navbar from '../components/Navbar';

const HIGHLIGHTS = [
  {
    icon: Zap,
    title: 'Real-Time WebSocket Tutoring',
    desc: 'Instant bi-directional conversations powered by Socket.io with live typing indicators.',
  },
  {
    icon: BookOpen,
    title: '6 Specialized Study Modes',
    desc: 'Switch between Concept Guide, Step-by-Step Solver, Practice Quiz, Exam Prep, and Coding Tutor.',
  },
  {
    icon: Sliders,
    title: 'Adaptive Personalization',
    desc: 'Customize your tutor name, difficulty level, Socratic or visual learning style, and theme.',
  },
  {
    icon: BarChart3,
    title: 'History & Learning Analytics',
    desc: 'All study sessions are persisted in MongoDB with response ratings and admin performance insights.',
  },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace('/chat');
    }
  }, [loading, user, router]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto px-4 py-12 sm:py-20 flex flex-col justify-center">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
            <GraduationCap className="w-4 h-4" />
            Purpose-Built Educational AI Tutor
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            Master Any Subject with Your{' '}
            <span className="text-indigo-600 dark:text-indigo-400">Personal AI Study Tutor</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            EduMentor AI adapts to your difficulty level and learning style—breaking down tough STEM
            problems, generating practice quizzes, and saving every study session in real time.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md shadow-indigo-600/20 transition"
            >
              Start Learning Free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold transition"
            >
              Sign In
            </Link>
          </div>

          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 pt-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              JWT Secure Auth
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              OpenAI + Built-in Tutor Mode
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              MongoDB Chat History
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-14">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-semibold text-slate-900 dark:text-white text-sm">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
