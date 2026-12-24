interface SpotButtonProps {
  id: string;
  label: string;
  /** Set for objects that lead straight to another page. */
  href?: string;
  /** Screen pixels, measured inside the section. */
  centre: number;
  top: number;
  width: number;
  height: number;
  /** Extra height for the label, so labels of close objects do not cover each other. */
  raise: number;
  /** Drops the second line of the label when space is tight. */
  short: boolean;
  /** The player is standing beside it. */
  near: boolean;
  /** Not opened yet, so it keeps asking for attention. */
  calling: boolean;
  onOpen: (id: string) => void;
}

export default function SpotButton({ id, label, href, centre, top, width, height, raise, short, near, calling, onOpen }: SpotButtonProps) {
  const inside = (
    <>
      <span
        aria-hidden="true"
        className={`absolute inset-0 border-4 border-accent-highlight group-hover:bg-accent-highlight/25 group-focus-visible:bg-accent-highlight/25 ${calling ? "motion-safe:animate-pulse" : ""}`}
      />
      {raise > 0 && <span aria-hidden="true" className="absolute bottom-full left-1/2 z-10 w-1 -translate-x-1/2 bg-accent-highlight" style={{ height: raise + 8 }} />}
      {/* Kept on screen when the object is close to the left edge. */}
      <span className="absolute left-1/2 z-20 -translate-x-1/2 group-hover:z-30 group-focus-visible:z-30" style={{ bottom: `calc(100% + ${raise + 8}px)`, marginLeft: Math.max(0, 70 - centre) }}>
        <span className={`block ${calling ? "motion-safe:animate-nudge" : ""}`}>
          <span
            className={`block whitespace-nowrap border-4 border-primary text-center font-bold leading-tight text-primary group-hover:bg-accent-highlight group-focus-visible:bg-accent-highlight ${short ? "px-1.5 py-0.5 text-sm" : "px-3 py-1"} ${near ? "bg-accent-highlight" : "bg-card"}`}
          >
            {label}
            {!short && (
              <>
                <span className="block text-sm font-normal [@media(hover:none)]:hidden">{near ? "Press E or click" : "Click to open"}</span>
                <span className="hidden text-sm font-normal [@media(hover:none)]:block">Tap to open</span>
              </>
            )}
          </span>
        </span>
      </span>
    </>
  );
  const shared = {
    className: "group absolute block focus-visible:outline-none",
    style: { left: centre - width / 2, top, width, height },
  };
  if (href)
    return (
      <a href={href} {...(href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })} {...shared}>
        {inside}
      </a>
    );
  return (
    <button type="button" onClick={() => onOpen(id)} {...shared}>
      {inside}
    </button>
  );
}
