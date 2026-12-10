import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface DishImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
}

export function DishImage({
  src,
  alt,
  title,
  className = '',
  aspectClass = 'aspect-[4/3]',
  priority = false,
}: DishImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#161513] border border-white/[0.08] ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, rgba(217,155,56,0.22), transparent 65%)',
          }}
        />
        <UtensilsCrossed className="w-7 h-7 text-[#D99B38]/70 mb-2.5" strokeWidth={1.5} />
        <span className="font-serif text-sm text-[#FFFCEC]/80 px-4 text-center">
          {title || alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#141312] ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
