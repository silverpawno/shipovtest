import type { SVGProps } from 'react';

interface VectorMarkProps extends Omit<SVGProps<SVGSVGElement>, 'width' | 'height'> {
  size?: number;
}

/**
 * Абстрактный компас-вектор: ромб + стрелка направления.
 * Рисуется currentColor, поэтому одинаково работает на тёмном и светлом.
 */
export function VectorMark({ size = 26, className = '', ...props }: VectorMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M16 2.25 29.75 16 16 29.75 2.25 16Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="miter"
      />
      <path
        d="M16 24.5V7.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="square"
      />
      <path
        d="M10.25 13.25 16 7.5l5.75 5.75"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="square"
      />
      <path
        d="M7.5 16h3.25M21.25 16h3.25"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="square"
        opacity="0.55"
      />
    </svg>
  );
}

interface VectorLogoProps {
  className?: string;
  markSize?: number;
  showWordmark?: boolean;
  wordmarkClassName?: string;
  markClassName?: string;
}

export default function VectorLogo({
  className = '',
  markSize = 24,
  showWordmark = true,
  wordmarkClassName = '',
  markClassName = '',
}: VectorLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 text-ink ${className}`}>
      <VectorMark size={markSize} className={markClassName} />
      {showWordmark && (
        <span
          className={`font-display text-[15px] font-bold uppercase leading-none tracking-[-0.055em] ${wordmarkClassName}`}
        >
          VECTOR<span className="text-ink">.</span>
        </span>
      )}
    </span>
  );
}
