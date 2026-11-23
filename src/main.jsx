import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

// The access gate in app/index.html sets __KZ_LOCKED until the password is entered.
if (!window.__KZ_LOCKED) createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
