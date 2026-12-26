import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { pianoAudio } from './engine/audio';

// Start fetching Salamander Grand Piano samples immediately so the first played note is real piano
pianoAudio.preloadGrandPiano();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
