// Simple inline icons so the prototype has no image or emoji dependencies.
type P = { size?: number; color?: string };

export const CoinIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <circle cx="12" cy="12" r="11" fill="#f7c948" stroke="#a36b00" strokeWidth="2" />
    <text x="12" y="16" textAnchor="middle" fontSize="9" fontWeight="900" fill="#7a4d00" fontFamily="Nunito, sans-serif">RM</text>
  </svg>
);

export const CapitalIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M12 1l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.1 5.6 20.6 7 13.5 1.7 8.5l7.2-.9z" fill="#5fd3ff" stroke="#156a91" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export const OilIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M12 2C9 7 6 10 6 14a6 6 0 0012 0c0-4-3-7-6-12z" fill="#2b2b2b" stroke="#000" strokeWidth="1.5" />
    <ellipse cx="10" cy="14" rx="1.6" ry="2.6" fill="#777" />
  </svg>
);

export const BuilderIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M3 15a9 9 0 0118 0z" fill="#ffb627" stroke="#8a5a00" strokeWidth="1.8" />
    <rect x="2" y="15" width="20" height="3.5" rx="1.5" fill="#ffd166" stroke="#8a5a00" strokeWidth="1.8" />
    <rect x="11" y="5" width="2" height="6" fill="#8a5a00" />
  </svg>
);

export const LockIcon = ({ size = 16, color = '#fff' }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M7 10V7a5 5 0 0110 0v3" fill="none" stroke={color} strokeWidth="3" />
    <rect x="4" y="10" width="16" height="12" rx="3" fill={color} />
  </svg>
);

export const DropIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M12 2C9 7 5 10 5 15a7 7 0 0014 0c0-5-4-8-7-13z" fill="#3ba4ff" stroke="#0b4f8a" strokeWidth="1.8" />
    <path d="M9 15a3 3 0 003 3" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
  </svg>
);

export const MegaphoneIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M3 10v4h3l9 5V5L6 10z" fill="#ff3d6e" stroke="#5c0019" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M18 9a4 4 0 010 6" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
  </svg>
);

export const BriefcaseIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <rect x="3" y="7" width="18" height="13" rx="2" fill="#b0773b" stroke="#4d2c0b" strokeWidth="1.8" />
    <path d="M9 7V5h6v2" fill="none" stroke="#4d2c0b" strokeWidth="1.8" />
    <rect x="10.5" y="12" width="3" height="3" fill="#f7c948" />
  </svg>
);

export const CraneIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M6 22V4h2v18M4 4h16v2H4zM18 6v5" stroke="#1d1d1d" strokeWidth="1.5" fill="#ffb627" />
    <rect x="16" y="11" width="4" height="3" fill="#ffb627" stroke="#1d1d1d" strokeWidth="1.2" />
  </svg>
);

export const DomeIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M5 13a7 7 0 0114 0z" fill="#f2e6c9" stroke="#5c4a1e" strokeWidth="1.5" />
    <rect x="11.2" y="2" width="1.6" height="4" fill="#5c4a1e" />
    <rect x="4" y="13" width="16" height="7" fill="#f2e6c9" stroke="#5c4a1e" strokeWidth="1.5" />
    <path d="M8 14v6M12 14v6M16 14v6" stroke="#5c4a1e" strokeWidth="1.3" />
  </svg>
);

export const ScrollIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <rect x="5" y="3" width="14" height="18" rx="2" fill="#fff4d6" stroke="#6b4c12" strokeWidth="1.8" />
    <path d="M8 8h8M8 12h8M8 16h5" stroke="#6b4c12" strokeWidth="1.6" />
  </svg>
);

export const HandshakeIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M2 11l5-4 5 3 5-3 5 4-6 6-4-3-4 3z" fill="#ffd8a8" stroke="#7a4b17" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

export const BallotIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <rect x="3" y="10" width="18" height="11" rx="2" fill="#4c6ef5" stroke="#1b2f8a" strokeWidth="1.6" />
    <rect x="8" y="3" width="8" height="9" fill="#fff" stroke="#1b2f8a" strokeWidth="1.6" />
    <path d="M10 7l1.5 1.5L14 6" stroke="#2b8a3e" strokeWidth="1.6" fill="none" />
  </svg>
);

export const HqIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M2 10l10-7 10 7z" fill="#ff6b6b" stroke="#5c1111" strokeWidth="1.6" strokeLinejoin="round" />
    <rect x="4" y="10" width="16" height="11" fill="#fff0d1" stroke="#5c1111" strokeWidth="1.6" />
    <rect x="10" y="14" width="4" height="7" fill="#8a5a00" />
  </svg>
);

export const MailIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <rect x="2" y="5" width="20" height="14" rx="2" fill="#fff" stroke="#1b3f8a" strokeWidth="1.8" />
    <path d="M3 6l9 7 9-7" fill="none" stroke="#1b3f8a" strokeWidth="1.8" />
  </svg>
);
