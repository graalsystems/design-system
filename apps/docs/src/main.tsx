// SPDX-License-Identifier: Apache-2.0
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app.js';
import { applyState, parseState } from './state.js';
import './styles.css';

// Select the theme before the first paint: no flash, and the page is styled when the tests look.
applyState(parseState(window.location.search));

const root = document.getElementById('root');
if (!root) throw new Error('The #root element is missing from index.html.');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
