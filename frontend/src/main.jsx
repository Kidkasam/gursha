import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { reloadOnceForStaleChunk } from './shared/utils/chunkRecovery';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    reloadOnceForStaleChunk();
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
