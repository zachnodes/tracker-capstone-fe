// Runs before every test file.
import "@testing-library/jest-dom/vitest"; // adds checks like toBeInTheDocument()
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(function () {
  cleanup();               // remove whatever the last test rendered
  vi.restoreAllMocks();
  vi.unstubAllGlobals();   // undo any fake fetch
});

// The pretend browser (jsdom) is missing a few things the UI libraries expect
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (!("ResizeObserver" in globalThis)) {
  (globalThis as unknown as { ResizeObserver: typeof ResizeObserverStub }).ResizeObserver = ResizeObserverStub;
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function () {};
}
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = function () { return false; };
}
if (!window.matchMedia) {
  window.matchMedia = function (query: string) {
    return {
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() { return false; },
    } as MediaQueryList;
  };
}
