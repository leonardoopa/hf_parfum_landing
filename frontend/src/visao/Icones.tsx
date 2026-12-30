const desenho = { viewBox: "0 0 24 24", "aria-hidden": true, focusable: false };
const traco = {
  ...desenho,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function IconeWhatsapp() {
  return (
    <svg {...desenho}>
      <path
        d="M3.2 20.8l1.35-4.7a9 9 0 1 1 3.4 3.35z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        transform="translate(6.6 6.4) scale(.45)"
        fill="currentColor"
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      />
    </svg>
  );
}

export function IconeInstagram() {
  return (
    <svg {...desenho} fill="none" stroke="currentColor" strokeWidth="1.7">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconeSacola() {
  return (
    <svg {...traco}>
      <path d="M5 8.5h14l1 12H4zM8.5 11.5V7a3.5 3.5 0 0 1 7 0v4.5" />
    </svg>
  );
}

const GIROS = { direita: 0, baixo: 90, esquerda: 180 };

export function IconeSeta({ para }: { para: keyof typeof GIROS }) {
  return (
    <svg {...traco}>
      <path d="M5 12h14M13 6l6 6-6 6" transform={`rotate(${GIROS[para]} 12 12)`} />
    </svg>
  );
}

export function IconeFechar() {
  return (
    <svg {...traco}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function IconeMais() {
  return (
    <svg {...traco}>
      <path d="M12 6v12M6 12h12" />
    </svg>
  );
}

export function IconeMenos() {
  return (
    <svg {...traco}>
      <path d="M6 12h12" />
    </svg>
  );
}

export function IconePausar() {
  return (
    <svg {...traco}>
      <path d="M9 6v12M15 6v12" />
    </svg>
  );
}

export function IconeContinuar() {
  return (
    <svg {...traco}>
      <path d="M8 5.5v13L18.5 12z" />
    </svg>
  );
}
