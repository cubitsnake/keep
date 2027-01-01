// Lengths are percentages of the way around the border.
const LAP = 100;
const GAP_BETWEEN_HEADS = LAP / 2;
const TAIL = 24;
const LAYERS = 24;

// Two soft lights chasing each other around the 2px border of the parent, which
// must be positioned and use `rounded-lg`. A stroke cannot fade along its own
// path, so the tail is built from strokes that share a head and get shorter.
export default function BorderBeam() {
  return (
    <svg
      aria-hidden
      data-slot="border-beam"
      // In each theme, the token halfway between background and foreground.
      className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] animate-border-beam overflow-visible fill-none stroke-muted-foreground stroke-2 motion-reduce:hidden dark:stroke-ring"
    >
      {Array.from({ length: LAYERS }, (_, index) => {
        const length = TAIL * (1 - index / LAYERS);
        return (
          <rect
            key={index}
            width="100%"
            height="100%"
            rx="7"
            pathLength={LAP}
            strokeDasharray={`0 ${GAP_BETWEEN_HEADS - length} ${length} 0`}
            // Stacks up to an even fade, from clear at the tail to solid at the head.
            strokeOpacity={1 / (LAYERS - index)}
          />
        );
      })}
    </svg>
  );
}
