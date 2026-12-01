import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Pause,
  Pencil,
  Play,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ChristmasStarCanvas } from './components/ChristmasStarCanvas';
import {
  LightPattern,
  PATTERN_OPTIONS,
  PaletteId,
  STAR_PALETTES,
} from './types/starlight';
import { playStarChime, playWishChord } from './utils/chimes';

interface ChristmasCountdown {
  isChristmasDay: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getChristmasCountdown(now: Date): ChristmasCountdown {
  const month = now.getMonth();
  const date = now.getDate();

  if (month === 11 && date === 25) {
    return { isChristmasDay: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  let targetYear = now.getFullYear();
  if (month === 11 && date > 25) {
    targetYear += 1;
  }

  const christmas = new Date(targetYear, 11, 25, 0, 0, 0, 0);
  const diffMs = Math.max(0, christmas.getTime() - now.getTime());

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { isChristmasDay: false, days, hours, minutes, seconds };
}

export default function App() {
  const [pattern, setPattern] = useState<LightPattern>('tree');
  const [paletteId, setPaletteId] = useState<PaletteId>('classic');
  const [speed, setSpeed] = useState<number>(1.0);
  const [showSnow, setShowSnow] = useState<boolean>(true);
  const [chimesEnabled, setChimesEnabled] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [hideControls, setHideControls] = useState<boolean>(false);
  const [burstCounter, setBurstCounter] = useState<number>(0);

  const [greetingTitle, setGreetingTitle] = useState<string>('Merry Christmas');
  const [greetingSubtitle, setGreetingSubtitle] = useState<string>(
    'Multi-colored stars illuminate the winter night sky in celebration of Christmas Day.'
  );
  const [isEditingGreeting, setIsEditingGreeting] = useState<boolean>(false);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const countdown = useMemo(() => getChristmasCountdown(now), [now]);

  const handleTriggerBurst = useCallback(() => {
    setBurstCounter((c) => c + 1);
    if (chimesEnabled) {
      playWishChord();
    }
  }, [chimesEnabled]);

  const handleCanvasStarBurst = useCallback(() => {
    if (chimesEnabled) {
      playStarChime();
    }
  }, [chimesEnabled]);

  const handleToggleChimes = () => {
    const next = !chimesEnabled;
    setChimesEnabled(next);
    if (next) {
      playWishChord();
    }
  };

  const pad = (val: number) => String(val).padStart(2, '0');

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#050811] text-slate-100 select-none">
      {/* Full-viewport interactive animated star canvas */}
      <ChristmasStarCanvas
        pattern={pattern}
        paletteId={paletteId}
        speed={speed}
        showSnow={showSnow}
        isPaused={isPaused}
        burstCounter={burstCounter}
        onStarBurst={handleCanvasStarBurst}
      />

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      {!hideControls && (
        <header className="relative z-20 flex items-center justify-between gap-8 px-5 sm:px-8 py-4 border-b border-white/10 bg-[#050811]/45 backdrop-blur-sm">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setPattern('tree');
            }}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-amber-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 rounded"
          >
            Noël Starlight
          </a>

          {/* Zone 2: Clean single-line text mode links */}
          <nav
            aria-label="Starlight Patterns"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {PATTERN_OPTIONS.map((opt) => {
              const active = pattern === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPattern(opt.id)}
                  className={`relative py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 rounded ${
                    active
                      ? 'text-amber-300'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-amber-400 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleTriggerBurst}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-amber-400 text-slate-950 text-xs sm:text-sm font-semibold hover:bg-amber-300 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Light a Star</span>
            </button>
          </div>
        </header>
      )}

      {/* Main Christmas Day Hero Content */}
      <main className="relative z-10 pointer-events-none flex flex-col justify-end md:justify-center min-h-[calc(100dvh-73px)] px-6 sm:px-10 lg:px-14 pb-36 md:pb-24 pt-6 max-w-7xl mx-auto">
        <div className="max-w-xl pointer-events-auto md:pointer-events-none">
          {/* Unboxed metadata with subtle typographic separators */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-amber-200/90 tracking-wide mb-3">
            <span>December 25</span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span>Christmas Day</span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            {countdown.isChristmasDay ? (
              <span className="font-mono-tabular text-emerald-300">
                Celebrating Today
              </span>
            ) : (
              <span className="font-mono-tabular text-slate-300">
                {countdown.days}d {pad(countdown.hours)}h {pad(countdown.minutes)}m{' '}
                {pad(countdown.seconds)}s until Christmas
              </span>
            )}
          </div>

          {/* Primary Display Title */}
          <h1
            className="font-display font-semibold tracking-tight text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.65)]"
            style={{
              fontSize: 'clamp(2.5rem, 5.2vw, 4.5rem)',
              lineHeight: 1.06,
              textWrap: 'balance',
            }}
          >
            {greetingTitle || 'Merry Christmas'}
          </h1>

          {/* Subtitle */}
          <p className="mt-4 text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-md drop-shadow-[0_1px_12px_rgba(0,0,0,0.8)]">
            {greetingSubtitle}
          </p>

          {/* Quiet interactive guidance */}
          {!hideControls && (
            <p className="mt-4 text-xs text-slate-400 tracking-wide">
              Click anywhere in the sky to burst multi-colored Christmas stars
            </p>
          )}
        </div>
      </main>

      {/* Edit Greeting Modal / Panel */}
      {isEditingGreeting && !hideControls && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-greeting-heading"
          className="fixed inset-x-4 bottom-24 sm:inset-x-auto sm:right-8 sm:bottom-24 z-30 w-auto sm:w-96 rounded-xl bg-[#0a1122]/95 backdrop-blur-md border border-white/15 p-5 shadow-2xl"
        >
          <div className="flex items-center justify-between mb-4">
            <h2
              id="edit-greeting-heading"
              className="text-sm font-semibold text-white"
            >
              Customize Christmas Greeting
            </h2>
            <button
              type="button"
              onClick={() => setIsEditingGreeting(false)}
              aria-label="Close greeting editor"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3">
            <div>
              <label
                htmlFor="greeting-title-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Headline
              </label>
              <input
                id="greeting-title-input"
                type="text"
                maxLength={48}
                value={greetingTitle}
                onChange={(e) => setGreetingTitle(e.target.value)}
                className="w-full rounded-lg bg-slate-900/90 border border-white/15 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                placeholder="Merry Christmas"
              />
            </div>
            <div>
              <label
                htmlFor="greeting-subtitle-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Message
              </label>
              <textarea
                id="greeting-subtitle-input"
                rows={2}
                maxLength={140}
                value={greetingSubtitle}
                onChange={(e) => setGreetingSubtitle(e.target.value)}
                className="w-full rounded-lg bg-slate-900/90 border border-white/15 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none"
                placeholder="Warm wishes under the Christmas stars."
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setGreetingTitle('Merry Christmas');
                  setGreetingSubtitle(
                    'Multi-colored stars illuminate the winter night sky in celebration of Christmas Day.'
                  );
                }}
                className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsEditingGreeting(false)}
                className="px-4 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Starlight Controls Dock */}
      {!hideControls ? (
        <footer className="fixed inset-x-0 bottom-0 z-20 px-4 sm:px-8 pb-4 pt-2 pointer-events-none">
          <div className="pointer-events-auto max-w-6xl mx-auto rounded-xl bg-[#070d1b]/82 backdrop-blur-md border border-white/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3 sm:gap-5">
            {/* Mobile Pattern Switcher (hidden on md+ since it's in the top bar) */}
            <div className="flex md:hidden items-center gap-1 overflow-x-auto w-full pb-1">
              {PATTERN_OPTIONS.map((opt) => {
                const active = pattern === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPattern(opt.id)}
                    className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Color Palette Segmented Selector */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Star color palette">
              {(Object.keys(STAR_PALETTES) as PaletteId[]).map((id) => {
                const pal = STAR_PALETTES[id];
                const active = paletteId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaletteId(id)}
                    className={`inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'bg-white/14 text-white border border-white/20'
                        : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-0.5" aria-hidden="true">
                      {pal.colors.slice(0, 3).map((hex) => (
                        <span
                          key={hex}
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <span>{pal.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Twinkle Speed Control */}
            <div className="flex items-center gap-3">
              <label
                htmlFor="speed-slider"
                className="text-xs text-slate-300 whitespace-nowrap"
              >
                Speed
              </label>
              <input
                id="speed-slider"
                type="range"
                min={0.4}
                max={2.2}
                step={0.1}
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                className="star-slider w-24 sm:w-28"
              />
              <span className="font-mono-tabular text-xs text-amber-300 w-9 text-right">
                {speed.toFixed(1)}x
              </span>
            </div>

            {/* Utility Toggles */}
            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => setShowSnow((s) => !s)}
                aria-pressed={showSnow}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  showSnow
                    ? 'bg-sky-400/15 text-sky-200 border border-sky-400/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Snow</span>
              </button>

              <button
                type="button"
                onClick={handleToggleChimes}
                aria-pressed={chimesEnabled}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  chimesEnabled
                    ? 'bg-emerald-400/15 text-emerald-200 border border-emerald-400/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                {chimesEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Chimes</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-pressed={isPaused}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Play</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsEditingGreeting((v) => !v)}
                aria-expanded={isEditingGreeting}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  isEditingGreeting
                    ? 'bg-white/15 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Greeting</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setHideControls(true);
                  setIsEditingGreeting(false);
                }}
                aria-label="Hide controls"
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Hide UI</span>
              </button>
            </div>
          </div>
        </footer>
      ) : (
        <div className="fixed bottom-5 right-5 z-20">
          <button
            type="button"
            onClick={() => setHideControls(false)}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#070d1b]/75 backdrop-blur-md border border-white/15 text-xs font-medium text-slate-200 hover:text-white hover:bg-[#070d1b] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Show Controls</span>
          </button>
        </div>
      )}
    </div>
  );
}
