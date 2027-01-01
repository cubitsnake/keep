// @vitest-environment jsdom
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import KeepNewLink from './keep-new-link';

function href(signedIn: boolean) {
  const container = document.createElement('div');
  container.innerHTML = renderToString(<KeepNewLink signedIn={signedIn} />);
  return container.querySelector('a')!.getAttribute('href');
}

it('opens the form when signed in', () => {
  expect(href(true)).toBe('/keep/new');
});

it('goes to sign-in and back to the form when signed out', () => {
  expect(href(false)).toBe('/auth/signin?callbackUrl=%2Fkeep%2Fnew');
});
