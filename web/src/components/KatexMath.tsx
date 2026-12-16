import { useMemo } from 'react';
import katex from 'katex';

interface KatexMathProps {
  math: string;
  display?: boolean;
  className?: string;
}

export function KatexMath({ math, display = false, className = '' }: KatexMathProps) {
  const html = useMemo(
    () =>
      katex.renderToString(math, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      }),
    [math, display],
  );

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
