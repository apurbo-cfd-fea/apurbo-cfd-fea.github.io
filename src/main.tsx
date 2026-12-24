import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import App from './App';

// Swapping fonts after the first paint would re-wrap the hero text, so wait for them briefly.
const fonts = Promise.all(
  ['Plus Jakarta Sans Variable', 'JetBrains Mono Variable'].map((family) =>
    document.fonts.load(`1rem "${family}"`),
  ),
).catch(() => {});
const patience = new Promise((resolve) => setTimeout(resolve, 800));

void Promise.race([fonts, patience]).then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
