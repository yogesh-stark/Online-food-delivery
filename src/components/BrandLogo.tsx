interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'w-9 h-9' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="12" fill="#0B192C" />
      <path
        d="M15 16C15 13.5 17 12.5 17 10.5M24 15C24 12.5 26 11.5 26 9.5M33 16C33 13.5 35 12.5 35 10.5"
        stroke="#FFB703"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M10 23H38C38 30.732 31.732 37 24 37C16.268 37 10 30.732 10 23Z"
        fill="#E85D04"
      />
      <path
        d="M13 23C16.5 20.5 20.5 20.5 24 23C27.5 20.5 31.5 20.5 35 23"
        stroke="#FFB703"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="17" y="38.5" width="14" height="3" rx="1.5" fill="#FFB703" />
    </svg>
  );
}
