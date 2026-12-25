// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// JSDOM (the DOM implementation Jest/CRA tests run against) doesn't implement
// window.matchMedia. Ant Design's Layout/Grid components call it to watch for
// responsive breakpoints, so without this shim every test that renders any
// antd component -- including the top-level App -- fails immediately with
// "window.matchMedia is not a function" before it ever gets to the actual
// assertion. This is the standard shim recommended for testing antd under Jest.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {}, // deprecated API, still called by some libraries
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});
