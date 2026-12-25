import { FormEvent, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface TimerPreset {
  label: string;
  seconds: number;
}

const SPEAKING_PRESETS: TimerPreset[] = [
  { label: '2 min', seconds: 120 },
  { label: '3 min', seconds: 180 },
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
];

function formatClock(totalSeconds: number): string {
  const abs = Math.abs(totalSeconds);
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  const prefix = totalSeconds < 0 ? '+' : '';
  return `${prefix}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playSubtleChime(frequency: number, durationMs: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Ignore audio context restrictions
  }
}

interface SpeakingCountdownTimerProps {
  scriptWordCount?: number;
}

export function SpeakingCountdownTimer({
  scriptWordCount = 0,
}: SpeakingCountdownTimerProps) {
  const [targetSeconds, setTargetSeconds] = useState(180);
  const [customMinutes, setCustomMinutes] = useState('3');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const warnedThirtyRef = useRef(false);
  const warnedZeroRef = useRef(false);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const remainingSeconds = targetSeconds - elapsedSeconds;
  const isOvertime = remainingSeconds < 0;
  const isWarningWindow = !isOvertime && remainingSeconds <= 30 && elapsedSeconds > 0;
  const progressPercent = Math.min(100, Math.round((elapsedSeconds / targetSeconds) * 100));

  useEffect(() => {
    if (!isRunning || !soundEnabled) return;
    if (remainingSeconds === 30 && !warnedThirtyRef.current) {
      warnedThirtyRef.current = true;
      playSubtleChime(587.33, 220);
    }
    if (remainingSeconds === 0 && !warnedZeroRef.current) {
      warnedZeroRef.current = true;
      playSubtleChime(440, 380);
    }
  }, [remainingSeconds, isRunning, soundEnabled]);

  const resetFlags = () => {
    warnedThirtyRef.current = false;
    warnedZeroRef.current = false;
  };

  const handleSelectPreset = (seconds: number) => {
    setIsRunning(false);
    setTargetSeconds(seconds);
    setCustomMinutes(String(Math.round(seconds / 60)));
    setElapsedSeconds(0);
    resetFlags();
  };

  const handleApplyCustom = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(customMinutes);
    if (Number.isNaN(parsed) || parsed <= 0) return;
    const clampedMinutes = Math.min(60, Math.max(0.5, parsed));
    const nextSeconds = Math.round(clampedMinutes * 60);
    setIsRunning(false);
    setTargetSeconds(nextSeconds);
    setCustomMinutes(String(clampedMinutes));
    setElapsedSeconds(0);
    resetFlags();
  };

  const handleReset = () => {
    setIsRunning(false);
    setElapsedSeconds(0);
    resetFlags();
  };

  const statusMeta = isOvertime
    ? { text: 'Time limit exceeded — conclude with orders sought', tone: 'text-red-700' }
    : isWarningWindow
    ? { text: 'Final 30 seconds — state exact orders sought', tone: 'text-amber-700' }
    : isRunning
    ? { text: 'Speaking timer active — steady courtroom pace', tone: 'text-emerald-700' }
    : elapsedSeconds > 0
    ? { text: 'Timer paused', tone: 'text-slate-600' }
    : { text: 'Ready to track speaking time', tone: 'text-slate-600' };

  return (
    <aside
      aria-labelledby="speaking-timer-heading"
      className="lg:col-span-4 bg-white border border-slate-200 rounded-md p-6 space-y-5 no-print"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div className="space-y-1">
          <h2 id="speaking-timer-heading" className="text-base font-semibold text-slate-900">
            Speaking Time Countdown
          </h2>
          <p className="text-xs text-slate-500">
            Track bench time limits for mentions, openings, and replies.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute rehearsal chime' : 'Enable rehearsal chime'}
          title={soundEnabled ? 'Rehearsal chime on' : 'Muted for courtroom use'}
          className="p-2 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-md transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-blue-900" aria-hidden="true" />
          ) : (
            <VolumeX className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Quick Speaking Limit Presets */}
      <div
        role="group"
        aria-label="Select speaking time limit"
        className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md"
      >
        {SPEAKING_PRESETS.map((preset) => (
          <button
            key={preset.seconds}
            type="button"
            onClick={() => handleSelectPreset(preset.seconds)}
            className={`px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              targetSeconds === preset.seconds
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Custom Minute Limit */}
      <form onSubmit={handleApplyCustom} className="flex items-end gap-2">
        <div className="flex-1">
          <label htmlFor="custom-speaking-mins" className="block text-xs font-medium text-slate-600 mb-1">
            Custom Limit (minutes)
          </label>
          <input
            id="custom-speaking-mins"
            type="number"
            min={0.5}
            max={60}
            step={0.5}
            value={customMinutes}
            onChange={(e) => setCustomMinutes(e.target.value)}
            className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
          />
        </div>
        <button
          type="submit"
          className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Set Limit
        </button>
      </form>

      {/* Live Countdown Display */}
      <div
        aria-live="polite"
        className="py-5 px-4 text-center space-y-2 bg-slate-50 border border-slate-200 rounded-md"
      >
        <p className="text-xs font-medium text-slate-500">
          {isOvertime ? 'Overtime Elapsed' : 'Time Remaining'}
        </p>
        <p
          className={`text-4xl font-mono font-semibold tabular-nums tracking-tight ${
            isOvertime
              ? 'text-red-700'
              : isWarningWindow
              ? 'text-amber-700'
              : 'text-slate-900'
          }`}
        >
          {formatClock(remainingSeconds)}
        </p>
        <p className={`text-xs font-medium ${statusMeta.tone}`}>{statusMeta.text}</p>
        <p className="text-[11px] font-mono text-slate-500 tabular-nums pt-1">
          Allotted {formatClock(targetSeconds)} · Elapsed {formatClock(elapsedSeconds)}
        </p>
      </div>

      {/* Progress Bar */}
      <div
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Speaking time elapsed"
        className="w-full h-1.5 bg-slate-100 rounded-sm overflow-hidden"
      >
        <div
          className={`h-full transition-all duration-300 ${
            isOvertime ? 'bg-red-700' : isWarningWindow ? 'bg-amber-600' : 'bg-blue-900'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Primary Timer Controls */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setIsRunning((running) => !running)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2"
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>{elapsedSeconds > 0 ? 'Resume' : 'Start Timer'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {scriptWordCount > 0 && (() => {
        const estimatedScriptSeconds = Math.round((scriptWordCount / 130) * 60);
        const exceedsLimit = estimatedScriptSeconds > targetSeconds;
        return (
          <div className="pt-3 border-t border-slate-200 space-y-1 text-xs tabular-nums">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-slate-600 font-medium">Oral Script Pacing (130 wpm)</span>
              <span
                className={`font-mono font-semibold ${
                  exceedsLimit ? 'text-amber-800' : 'text-emerald-700'
                }`}
              >
                ~{formatClock(estimatedScriptSeconds)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {scriptWordCount.toLocaleString()} words drafted ·{' '}
              {exceedsLimit
                ? `Runs ~${formatClock(estimatedScriptSeconds - targetSeconds)} over your ${formatClock(targetSeconds)} limit — trim or extend limit.`
                : `Fits comfortably within your ${formatClock(targetSeconds)} limit.`}
            </p>
          </div>
        );
      })()}

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Sound alerts remain muted by default so you can safely keep this countdown visible at the
        Bar table.
      </p>
    </aside>
  );
}
