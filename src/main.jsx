import React from 'react';
import { createRoot } from 'react-dom/client';
import MidnightBloomsApp from './components/MidnightBloomsApp.jsx';
import './styles/midnight.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MidnightBloomsApp />
  </React.StrictMode>
);
