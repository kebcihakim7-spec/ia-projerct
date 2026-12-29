export function EtudeLabMark({ className = "w-8 h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 56" className={`${className} shrink-0`} aria-hidden="true">
      <path d="M32 30 C30 16, 17 9, 8 10 C8 22, 18 30, 32 30 Z" fill="#3D7E4A" />
      <path
        d="M32 30 C32 19, 23 13, 12 12"
        fill="none"
        stroke="#A4D1A2"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path d="M32 28 C34 14, 47 5, 58 6 C57 19, 46 28, 32 28 Z" fill="#63AA4D" />
      <path
        d="M32 28 C34 17, 44 10, 54 8"
        fill="none"
        stroke="#CBE8B8"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d="M6 34 C16 32, 26 35, 32 41 C38 35, 48 32, 58 34 L55 50 C45 48, 37 50, 32 54 C27 50, 19 48, 9 50 Z"
        fill="#1E4D31"
      />
      <path d="M10 31 C19 29, 27 32, 32 38 L32 49 C26 45, 18 44, 10 46 Z" fill="#F4F0E5" />
      <path d="M54 31 C45 29, 37 32, 32 38 L32 49 C38 45, 46 44, 54 46 Z" fill="#E9E3D3" />
    </svg>
  );
}
