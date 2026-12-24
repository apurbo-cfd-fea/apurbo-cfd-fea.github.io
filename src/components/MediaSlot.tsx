import { UserRound } from 'lucide-react';
import { useState } from 'react';
import { resolveAssetUrl } from '../lib/assets';
import { Isotherm } from './motion/IsothermCard';

/**
 * 1:1 profile photo, the only photo slot on the site. The photo has no background of its
 * own: `.portrait-backdrop` and the contour rings behind it follow the theme.
 * The frame is a rounded bluff body, to suit the flow that parts around it (Streamlines.tsx).
 */
export function ProfilePhoto({ image, name }: { image: string; name: string }) {
  const src = resolveAssetUrl(image);
  const [failedSrc, setFailedSrc] = useState('');
  const node = 'absolute size-1 rounded-full bg-flow';

  return (
    <div className="relative aspect-square w-full overflow-clip rounded-[34%] border border-line-strong bg-slot">
      {src && src !== failedSrc ? (
        <div className="portrait-backdrop relative size-full">
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 size-full text-flow"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
            aria-hidden
          >
            {[50, 63, 77, 92, 108].map((radius, index) => (
              <circle key={radius} cx="100" cy="74" r={radius} strokeOpacity={0.5 - index * 0.09} />
            ))}
          </svg>
          <Isotherm />
          <img
            src={src}
            alt={`Portrait of ${name}`}
            width={960}
            height={960}
            onError={() => setFailedSrc(src)}
            className="relative size-full object-cover"
          />
        </div>
      ) : (
        <div className="relative flex size-full flex-col items-center justify-center text-center">
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 size-full text-flow"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
            aria-hidden
          >
            {[30, 42, 55, 69, 84].map((radius, index) => (
              <circle key={radius} cx="100" cy="74" r={radius} strokeOpacity={0.6 - index * 0.12} />
            ))}
          </svg>
          <Isotherm />
          <span aria-hidden className="pointer-events-none absolute inset-[14%]">
            <span className={`${node} top-0 left-0`} />
            <span className={`${node} top-0 right-0`} />
            <span className={`${node} bottom-0 left-0`} />
            <span className={`${node} right-0 bottom-0`} />
          </span>
          <UserRound className="relative -mt-[26%] size-11 text-accent" strokeWidth={1.2} aria-hidden />
          <div className="absolute inset-x-[12%] bottom-[12%]">
            <p className="text-sm font-semibold text-ink">Profile Photo (1:1)</p>
            <p className="mt-0.5 font-mono text-[0.625rem] break-words text-muted sm:text-[0.6875rem]">
              public/assets/images/profile.webp
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
