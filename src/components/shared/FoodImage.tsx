import { useState } from 'react';
import { Coffee } from 'lucide-react';

interface FoodImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function FoodImage({ src, alt, className = '' }: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFE6D8] to-[#DFCEB8] text-[#7B5D43] ${className}`}
        aria-label={alt}
      >
        <Coffee className="h-7 w-7 opacity-70" />
        <span className="mt-1.5 px-2 text-center font-serif text-xs font-medium tracking-wide opacity-80 line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
