import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';

const SNOW_SESSION_START = Date.now();

// Subtle snow accumulation that builds up slowly over time on the top-left corner
const SemesterLeftSnow: React.FC<{ variant: number }> = ({ variant }) => {
  // Slight organic variation across buttons so each snow drift looks natural
  const topWidth = variant % 2 === 0 ? 'w-9 sm:w-11' : 'w-8 sm:w-10';
  const elapsedSec = (Date.now() - SNOW_SESSION_START) / 1000;
  const staggerSec = (variant % 4) * 1.4;
  const delaySec = Math.max(-50, staggerSec - elapsedSec);

  return (
    <span
      className="pointer-events-none select-none absolute top-0 left-0 z-10 overflow-visible"
      aria-hidden="true"
    >
      {/* Top-left snow cap */}
      <svg
        viewBox="0 0 56 44"
        fill="none"
        style={{ animationDelay: `${delaySec.toFixed(2)}s` }}
        className={`animate-snow-accumulate absolute -top-[3px] -left-[3px] ${topWidth} h-7 sm:h-9 drop-shadow-[0_1px_2px_rgba(22,75,120,0.18)]`}
      >
        <defs>
          <linearGradient id={`snowCapGrad-${variant}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#F0F8FF" />
            <stop offset="100%" stopColor="#D6EAFA" />
          </linearGradient>
        </defs>
        <path
          d={
            variant % 2 === 0
              ? 'M2 28 C1.5 14 2.5 5 11 2.5 C21 0.5 34 1.5 47 2.5 C51 2.8 53 4.2 50 5.5 C43 7.5 33 5.2 24 7 C15 8.8 9.5 13 7.5 21 C6.2 26.5 5.5 33 3.8 36.5 C2.6 38.5 2 34 2 28 Z'
              : 'M2 25 C1.5 13 3 4.8 12 2.4 C22 0.8 31 2 41 2.6 C45 3 46 4.4 43 5.4 C36 7 28 5.5 20 7.2 C12.5 8.8 8.5 13.5 6.8 20.5 C5.6 25.5 5 30.5 3.6 33.5 C2.5 35.2 2 30 2 25 Z'
          }
          fill={`url(#snowCapGrad-${variant})`}
          stroke="rgba(125, 168, 206, 0.55)"
          strokeWidth="0.9"
        />
      </svg>
    </span>
  );
};

export const HomePage: React.FC = () => {
  const navigate = useNavigate();

  // Dynamic time-based greeting for students
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  // Exactly Semester 1 through Semester 8
  const semesters = [1, 2, 3, 4, 5, 6, 7, 8];

  return (
    <div className="max-w-5xl mx-auto space-y-12 sm:space-y-16 py-4">
      {/* Minimal, Professional Civil Engineering Hero */}
      <section className="text-center space-y-4 pt-4 sm:pt-8">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blueprint-100/80 dark:bg-blueprint-950/70 text-blueprint-800 dark:text-blueprint-200 font-mono text-xs font-semibold border border-blueprint-300 dark:border-blueprint-800 shadow-xs">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{getGreeting()}, Engineer 👋</span>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-concrete-200/80 dark:bg-concrete-800 text-concrete-700 dark:text-concrete-300 font-mono text-xs font-semibold uppercase tracking-wider border border-concrete-300 dark:border-concrete-700">
            <Compass className="w-3.5 h-3.5 text-blueprint-600 dark:text-blueprint-400" />
            <span>Department of Civil Engineering</span>
          </div>
        </div>

        <h1 className="font-heading font-extrabold text-3xl sm:text-5xl lg:text-6xl text-concrete-900 dark:text-white tracking-tight">
          Elcivilo Academic Portal
        </h1>

        <p className="text-sm sm:text-base text-concrete-600 dark:text-concrete-400 max-w-2xl mx-auto font-sans leading-relaxed">
          Open repository for civil engineering students. Select your semester below to view subjects, syllabus, lecture notes, textbooks, assignments, and previous year examination papers.
        </p>
      </section>

      {/* Clean, Modern Grid of Semesters as Solid Buttons with Minimal Text */}
      <section className="space-y-4">
        <div className="text-center">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-concrete-500">
            Select Academic Semester
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {semesters.map((sem) => (
            <button
              key={sem}
              onClick={() => navigate(`/semester/${sem}`)}
              className="group relative flex items-center justify-between p-3.5 sm:p-7 rounded-xl sm:rounded-2xl bg-white dark:bg-concrete-900 border-2 border-concrete-300 dark:border-concrete-800 hover:border-blueprint-600 dark:hover:border-blueprint-400 hover:bg-blueprint-700 dark:hover:bg-blueprint-700 transition-all duration-200 cursor-pointer shadow-xs hover:shadow-blueprint text-left"
            >
              <SemesterLeftSnow variant={sem} />

              <div className="min-w-0">
                <span className="font-mono text-[10px] sm:text-xs text-concrete-400 dark:text-concrete-500 group-hover:text-blueprint-200 uppercase font-semibold block mb-0.5 sm:mb-1">
                  Term 0{sem}
                </span>
                <span className="font-heading font-bold sm:font-extrabold text-sm sm:text-2xl text-concrete-900 dark:text-white group-hover:text-white transition-colors truncate block">
                  Semester {sem}
                </span>
              </div>

              <div className="w-6 h-6 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-concrete-100 dark:bg-concrete-800 group-hover:bg-white/20 text-concrete-600 dark:text-concrete-300 group-hover:text-white flex items-center justify-center transition-colors shrink-0 ml-1 sm:ml-0">
                <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
