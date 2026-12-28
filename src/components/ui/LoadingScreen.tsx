import { useGameStore } from '../../store/useGameStore';

export function LoadingScreen() {
  const phase = useGameStore((s) => s.phase);
  const progress = useGameStore((s) => s.loadingProgress);
  const status = useGameStore((s) => s.loadingStatus);

  if (phase !== 'loading') return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1f1829] px-6 text-center">
      {/* Rotating Sunflower Geometric Toy Mark */}
      <div className="mb-8 flex items-center justify-center">
        <svg
          width="74"
          height="74"
          viewBox="0 0 80 80"
          className="kg-spin-slow"
          aria-hidden="true"
        >
          {Array.from({ length: 10 }).map((_, i) => {
            const angle = i * 36;
            return (
              <ellipse
                key={i}
                cx="40"
                cy="14"
                rx="6.5"
                ry="12"
                fill={i % 2 === 0 ? '#E7C75B' : '#D99054'}
                opacity="0.92"
                transform={`rotate(${angle} 40 40)`}
              />
            );
          })}
          <circle cx="40" cy="40" r="15" fill="#30243D" stroke="#EFCB9A" strokeWidth="2" />
          <circle cx="35" cy="37" r="2.2" fill="#EFCB9A" />
          <circle cx="45" cy="37" r="2.2" fill="#EFCB9A" />
          <path d="M 33 45 Q 40 50 47 45" stroke="#E7C75B" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      <h1 className="font-display text-3xl sm:text-4xl tracking-wide text-[#EFCB9A] mb-2">
        The Kindergarten
      </h1>
      <p className="text-xs tracking-[0.28em] text-[#E7C75B]/80 uppercase mb-10">
        The Place That Never Forgot
      </p>

      {/* Real Progress Bar */}
      <div className="w-full max-w-sm">
        <div className="h-[3px] w-full bg-[#30243D] overflow-hidden mb-3">
          <div
            className="h-full bg-[#E7C75B] transition-all duration-200 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-[#EFCB9A]/70">
          <span className="truncate pr-4">{status}</span>
          <span className="font-mono-ui text-[#E7C75B] shrink-0">{progress}%</span>
        </div>
      </div>
    </div>
  );
}
