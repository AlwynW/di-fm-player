interface StarButtonProps {
  starred: boolean;
  onToggle: () => void;
}

export function StarButton({ starred, onToggle }: StarButtonProps) {
  return (
    <button
      type="button"
      title={starred ? "Remove from favorites" : "Add to favorites"}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`grid h-7 w-7 shrink-0 place-items-center rounded transition hover:bg-hover ${
        starred ? "text-accent" : "text-faint hover:text-muted"
      }`}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill={starred ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.77 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" />
      </svg>
    </button>
  );
}
