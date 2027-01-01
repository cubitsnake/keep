export const KEEP_NEW_CARD_ID = 'keep-new-card';

const RETURN_MS = 340;

// Where the blank card sits relative to the dialog, as a transform of the dialog.
function cardTransform(popup: HTMLElement, card: HTMLElement) {
  const from = card.getBoundingClientRect();
  const to = popup.getBoundingClientRect();
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  const scaleX = card.offsetWidth / popup.offsetWidth;
  const scaleY = card.offsetHeight / popup.offsetHeight;
  return `translate(${x}px, ${y}px) rotate(-3deg) scale(${scaleX}, ${scaleY})`;
}

// Without a card on the page, or with reduced motion, the dialog keeps its
// default fade.
function findCard() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  return document.getElementById(KEEP_NEW_CARD_ID);
}

// Grows the dialog out of the card, then lets its contents surface one by one.
export function growFromCard(popup: HTMLElement) {
  const card = findCard();
  if (!card) return;

  const contents = [...popup.children]
    .flatMap((child) => child instanceof HTMLFormElement ? [...child.children] : [child]);

  const animations = [
    card.animate({ opacity: [0, 0] }, { duration: 1, fill: 'forwards' }),
    popup.animate(
      [
        { transform: cardTransform(popup, card), opacity: 1 },
        { transform: 'none', opacity: 1 },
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

// Tucks the dialog back into the card. Base UI waits for this before unmounting.
export function shrinkToCard(popup: HTMLElement) {
  const card = findCard();
  if (!card) return;

  // Read first: closing may interrupt the opening animation midway.
  const current = getComputedStyle(popup).transform;
  popup.getAnimations().forEach((animation) => animation.cancel());
  const target = cardTransform(popup, card);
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
      { transform: target, opacity: 0 },
    ],
    { ...options, easing: 'cubic-bezier(.5, 0, .2, 1)' },
  );
  card.animate({ opacity: [0, 1] }, { duration: 80, delay: RETURN_MS - 80, fill: 'both' });
}
