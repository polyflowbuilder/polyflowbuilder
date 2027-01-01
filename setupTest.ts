// see https://github.com/davipon/svelte-component-test-recipes#setup

import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock Kit's generated public env module. In a real app these values are
// inlined from the declarations in src/env.ts at build time; the generated
// dev module also reads `globalThis.__sveltekit_dev`, which doesn't exist
// under vitest. Stub values are fine — no tests assert on them.
// Derived from src/env.ts so the mock can't drift when vars are added/removed
// there. The factory is async (dynamic import) because vi.mock is hoisted
// above static imports.
vi.mock('$app/env/public', async () => {
  const { variables } = await import('./src/env');
  return Object.fromEntries(
    Object.entries(variables)
      .filter(([, config]) => config.public)
      .map(([name]) => [name, ''])
  );
});

// Mock SvelteKit runtime module $app/navigation
vi.mock('$app/navigation', () => ({
  afterNavigate: () => {
    return;
  },
  beforeNavigate: () => {
    return;
  },
  disableScrollHandling: () => {
    return;
  },
  goto: () => Promise.resolve(),
  invalidate: () => Promise.resolve(),
  invalidateAll: () => Promise.resolve(),
  refreshAll: () => Promise.resolve(),
  onNavigate: () => {
    return;
  },
  preloadCode: () => Promise.resolve(),
  preloadData: () => Promise.resolve({}),
  pushState: () => {
    return;
  },
  replaceState: () => {
    return;
  }
}));

// TODO: jsdom (vitest runtime) doesn't support HTMLDialogElement yet,
// so this code is to mock HTMLDialogElement functions for tests to pass
// see https://github.com/jsdom/jsdom/issues/3294
// NEED to mock the 'open' attribute bc jsdom / jest-dom require this attribute
// to match the semantic visibility status
HTMLDialogElement.prototype.show = vi.fn(function mock(this: HTMLDialogElement) {
  this.open = true;
});
HTMLDialogElement.prototype.showModal = vi.fn(function mock(this: HTMLDialogElement) {
  this.open = true;
});
HTMLDialogElement.prototype.close = vi.fn(function mock(this: HTMLDialogElement) {
  this.open = false;
});

// mock out ResizeObserver as some components (eg. FlowEditorFooter) rely on this
const ResizeObserverMock = vi.fn(
  class {
    disconnect = vi.fn();
    observe = vi.fn();
    unobserve = vi.fn();
  }
);
vi.stubGlobal('ResizeObserver', ResizeObserverMock);
