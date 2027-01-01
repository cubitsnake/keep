export const KEEP_NEW_TRIGGER_ID = 'keep-new-trigger';

const RETURN_MS = 340;

// Where the trigger sits relative to the dialog, as a transform of the dialog.
function triggerTransform(popup: HTMLElement, trigger: HTMLElement) {
  const from = trigger.getBoundingClientRect();
  const to = popup.getBoundingClientRect();
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  const scaleX = trigger.offsetWidth / popup.offsetWidth;
  const scaleY = trigger.offsetHeight / popup.offsetHeight;
  return `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`;
}

const surface = (element: HTMLElement) => getComputedStyle(element).backgroundColor;

// Without a trigger on the page, or with reduced motion, the dialog keeps its
// default fade.
function findTrigger() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  return document.getElementById(KEEP_NEW_TRIGGER_ID);
}

// Grows the dialog out of the trigger, then lets its contents surface one by one.
export function growFromTrigger(popup: HTMLElement) {
  const trigger = findTrigger();
  if (!trigger) return;

  const contents = [...popup.children]
    .flatMap((child) => child instanceof HTMLFormElement ? [...child.children] : [child]);

  const animations = [
    trigger.animate({ opacity: [0, 0] }, { duration: 1, fill: 'forwards' }),
    popup.animate(
      [
        { transform: triggerTransform(popup, trigger), opacity: 1, backgroundColor: surface(trigger) },
        { transform: 'none', opacity: 1, backgroundColor: surface(popup) },
      ],
      { duration: 560, easing: 'cubic-bezier(.2, 1.2, .3, 1)' },
    ),
    ...contents.map((element, index) => element.animate(
      [
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 320, delay: 180 + index * 45, easing: 'ease-out', fill: 'backwards' },
    )),
  ];

  return () => animations.forEach((animation) => animation.cancel());
}

// Tucks the dialog back into the trigger. Base UI waits for this before unmounting.
export function shrinkToTrigger(popup: HTMLElement) {
  const trigger = findTrigger();
  if (!trigger) return;

  // Read first: closing may interrupt the opening animation midway.
  const current = getComputedStyle(popup).transform;
  popup.getAnimations().forEach((animation) => animation.cancel());
  const target = triggerTransform(popup, trigger);
  const overlay = popup.parentElement?.querySelector('[data-slot="dialog-overlay"]');
  const options = { duration: RETURN_MS, fill: 'forwards' } as const;

  for (const child of popup.children) {
    child.animate({ opacity: 0 }, { duration: 120, fill: 'forwards' });
  }
  overlay?.animate({ opacity: [1, 0] }, options);
  popup.animate(
    [
      { transform: current, opacity: 1 },
      { opacity: 1, offset: 0.8 },
      { transform: target, opacity: 0, backgroundColor: surface(trigger) },
    ],
    { ...options, easing: 'cubic-bezier(.5, 0, .2, 1)' },
  );
  trigger.animate({ opacity: [0, 1] }, { duration: 80, delay: RETURN_MS - 80, fill: 'both' });
}
