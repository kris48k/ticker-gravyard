/** A glowing lantern sign: "Walk this way". Fades out after the first scroll. */
export function WalkHint({ visible }: { visible: boolean }) {
  return (
    <div className={`walk-hint${visible ? '' : ' walk-hint--gone'}`} aria-hidden="true">
      <svg viewBox="0 0 40 64" width="30" height="48">
        <circle cx="20" cy="36" r="22" fill="rgba(255,190,90,0.18)" />
        <path d="M12,15 Q20,0 28,15" fill="none" stroke="#8f9db8" strokeWidth="2" strokeLinecap="round" />
        <rect x="10" y="14" width="20" height="6" rx="2" fill="#4b576f" stroke="#141925" strokeWidth="1" />
        <path
          d="M11,20 L29,20 L27,50 L13,50 Z"
          fill="rgba(255,200,110,0.3)"
          stroke="#8f9db8"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <g className="flame">
          <path d="M20,26 Q25,35 20,43 Q15,35 20,26 Z" fill="#ffb347" />
          <path d="M20,32 Q22.5,37 20,42 Q17.5,37 20,32 Z" fill="#fff3c4" />
        </g>
        <rect x="9" y="50" width="22" height="5" rx="2" fill="#4b576f" stroke="#141925" strokeWidth="1" />
      </svg>
      <span className="walk-hint__text">
        Walk this way <span className="walk-hint__arrow">→</span>
      </span>
    </div>
  )
}
