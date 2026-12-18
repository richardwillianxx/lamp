/** Logo do app. A chama tremula de leve (animação em CSS). */
export function Lantern({ size = 24, glow = false }: { size?: number; glow?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="30 10 60 88" aria-hidden="true" className={glow ? "lantern glow" : "lantern"}>
      <defs>
        <linearGradient id="lf" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#F08A24" />
          <stop offset="1" stopColor="#FFC155" />
        </linearGradient>
        <radialGradient id="lg" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFC155" stopOpacity=".45" />
          <stop offset="1" stopColor="#FFC155" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M60,16 a8,8 0 0 1 8,8 M60,16 a8,8 0 0 0 -8,8" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M44,30 L76,30 L70,24 L50,24 Z" fill="currentColor" />
      <rect x="42" y="30" width="36" height="52" rx="8" fill="none" stroke="currentColor" strokeWidth="6" />
      <circle cx="60" cy="58" r="20" fill="url(#lg)" />
      <g className="flame"><path transform="translate(60,62) scale(.6)" d="M0,-30 C10,-16 16,-8 16,4 C16,14 9,22 0,22 C-9,22 -16,14 -16,4 C-16,-4 -10,-10 -6,-18 C-4,-10 0,-6 3,-6 C3,-14 2,-22 0,-30 Z" fill="url(#lf)" /></g>
      <path d="M40,84 L80,84 L76,92 L44,92 Z" fill="currentColor" />
    </svg>
  );
}

export const VERSE = "“Lâmpada para os meus pés é tua palavra e luz, para o meu caminho.”";
export const VERSE_REF = "Salmos 119:105";
