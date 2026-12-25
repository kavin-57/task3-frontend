import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

// This replaces the default Create React App test, which asserted the
// boilerplate "learn react" link was present -- that link was removed when
// App.tsx was rewritten into the actual Task Manager UI, so the stock test
// was failing on every run (including in CI) regardless of whether the real
// app worked correctly.
test('renders the Task Manager header', () => {
  render(<App />);
  const heading = screen.getByText(/task manager/i);
  expect(heading).toBeInTheDocument();
});
