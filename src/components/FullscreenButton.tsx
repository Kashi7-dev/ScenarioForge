interface FullscreenButtonProps {
  isExpanded: boolean;
  onToggle: () => void;
}

export default function FullscreenButton({
  isExpanded,
  onToggle,
}: FullscreenButtonProps) {
  return (
    <button
      type="button"
      className="fullscreen-button"
      onClick={onToggle}
      title={isExpanded ? "Thoát toàn màn hình" : "Toàn màn hình"}
      aria-label={isExpanded ? "Thoát toàn màn hình" : "Toàn màn hình"}
      aria-pressed={isExpanded}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {isExpanded ? (
          <>
            <path d="M8 3v5H3" />
            <path d="M16 3v5h5" />
            <path d="M8 21v-5H3" />
            <path d="M16 21v-5h5" />
          </>
        ) : (
          <>
            <path d="M8 3H3v5" />
            <path d="M16 3h5v5" />
            <path d="M8 21H3v-5" />
            <path d="M16 21h5v-5" />
          </>
        )}
      </svg>
    </button>
  );
}
