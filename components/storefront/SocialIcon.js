export const SOCIAL_NETWORKS = ["instagram", "facebook", "youtube", "tiktok"];

export function SocialIcon({ network }) {
  const shared = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    className: "h-4 w-4",
    "aria-hidden": "true",
  };

  switch (network) {
    case "instagram":
      return (
        <svg {...shared}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "facebook":
      return (
        <svg {...shared}>
          <path
            d="M15 3.5h-2.2A3.8 3.8 0 0 0 9 7.3V10H6.5v3H9v7.5h3V13h2.5l.5-3H12V7.3c0-.6.3-1 1-1h2V3.5Z"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "youtube":
      return (
        <svg {...shared}>
          <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
          <path d="m10 9.5 5 2.5-5 2.5v-5Z" strokeLinejoin="round" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...shared}>
          <path d="M14 3.5v10.7a3.3 3.3 0 1 1-3-3.3" strokeLinecap="round" />
          <path d="M14 3.5c.3 2.2 1.8 3.7 4 4" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}
