/** The few line icons the shop needs. 1em square, inherits the text colour. */
const PATHS = {
  close: "M5 5l14 14M19 5L5 19",
  check: "M4 12.5l5.5 5.5L20 6.5",
  minus: "M5 12h14",
  plus: "M12 5v14M5 12h14",
  left: "M20 12H4M10 6l-6 6 6 6",
  right: "M4 12h16M14 6l6 6-6 6",
  out: "M7 17L17 7M9 7h8v8",
  search: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L21 21",
  down: "M6 9l6 6 6-6",
  instagram: "M7.5 3h9A4.5 4.5 0 0121 7.5v9a4.5 4.5 0 01-4.5 4.5h-9A4.5 4.5 0 013 16.5v-9A4.5 4.5 0 017.5 3zM12 8a4 4 0 100 8 4 4 0 000-8zM17.2 6.8h.01",
  facebook: "M14.4 21v-7.4h2.7l.5-3.2h-3.2V8.5c0-1 .5-1.7 1.8-1.7h1.5V4.1c-.6-.1-1.4-.2-2.2-.2-2.7 0-4.3 1.6-4.3 4.3v2.2H8.3v3.2h2.9V21z"
};

export default function Icon({ name, size = "1em", className = "" }) {
  return (
    <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
