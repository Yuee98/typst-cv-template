/**
 * Crisp geometric two-star sparkle mark used for AI polish entry buttons.
 * Uses filled concave four-point stars so the tips stay razor-sharp at 16px,
 * pairing a full-opacity primary star with a softer secondary glint.
 */
export function AiPolishIcon() {
  return (
    <svg
      aria-hidden="true"
      className="ai-polish-icon"
      fill="currentColor"
      focusable="false"
      viewBox="0 0 24 24"
    >
      <path
        className="ai-polish-icon__spark ai-polish-icon__spark--primary"
        d="M10 5.5Q11.4 11.6 17.5 13Q11.4 14.4 10 20.5Q8.6 14.4 2.5 13Q8.6 11.6 10 5.5Z"
      />
      <path
        className="ai-polish-icon__spark ai-polish-icon__spark--secondary"
        d="M18.5 2Q19.2 4.8 22 5.5Q19.2 6.2 18.5 9Q17.8 6.2 15 5.5Q17.8 4.8 18.5 2Z"
      />
    </svg>
  );
}
