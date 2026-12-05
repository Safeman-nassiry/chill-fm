import { useState } from 'react';
import { cn, generateGradientFromString, getInitials } from '@/utils';

interface StationArtworkProps {
  stationuuid: string;
  name: string;
  favicon?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isPlaying?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StationArtworkProps['size']>, string> = {
  xs: 'h-9 w-9 rounded-lg text-[11px]',
  sm: 'h-11 w-11 rounded-xl text-xs',
  md: 'h-12 w-12 rounded-xl text-sm',
  lg: 'h-16 w-16 rounded-2xl text-base',
  xl: 'h-20 w-20 rounded-2xl text-lg',
};

export function StationArtwork({
  stationuuid,
  name,
  favicon,
  size = 'md',
  isPlaying = false,
  className,
}: StationArtworkProps) {
  const [imgState, setImgState] = useState<'idle' | 'loaded' | 'error'>('idle');
  const validFavicon = Boolean(favicon && /^https?:\/\//i.test(favicon) && imgState !== 'error');

  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden flex items-center justify-center font-bold tracking-tight text-white shadow-studio-sm',
        SIZE_CLASSES[size],
        className
      )}
      style={{
        background: generateGradientFromString(stationuuid || name),
        border: '1px solid var(--chill-border-strong)',
      }}
    >
      {/* Always render crisp monogram underneath until favicon confirms loaded */}
      <span className="select-none drop-shadow-sm">{getInitials(name)}</span>

      {validFavicon && (
        <img
          src={favicon ?? ''}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-opacity duration-200',
            imgState === 'loaded' ? 'opacity-100' : 'opacity-0'
          )}
          style={{ backgroundColor: 'var(--chill-surface-soft)' }}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth > 1 && img.naturalHeight > 1) {
              setImgState('loaded');
            } else {
              setImgState('error');
            }
          }}
          onError={() => setImgState('error')}
        />
      )}

      {/* Subtle top glass sheen */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'linear-gradient(155deg, rgba(255,255,255,0.18) 0%, transparent 45%)',
        }}
      />

      {/* Animated live 3-bar equalizer overlay */}
      {isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-[1px]">
          <div className="flex items-end gap-[2.5px] h-4">
            {[
              { dur: '0.68s', delay: '0s' },
              { dur: '0.52s', delay: '0.16s' },
              { dur: '0.76s', delay: '0.08s' },
            ].map((bar, i) => (
              <span
                key={i}
                className="eq-bar w-[3px] h-full rounded-full"
                style={
                  {
                    backgroundColor: 'var(--chill-live)',
                    '--eq-dur': bar.dur,
                    '--eq-delay': bar.delay,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
