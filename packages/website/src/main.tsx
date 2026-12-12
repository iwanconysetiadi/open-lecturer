import React from 'react';
import { createRoot } from 'react-dom/client';
import '@arco-design/web-react/es/Button/style/css.js';
import '@arco-design/web-react/es/Modal/style/css.js';
import '@arco-design/web-react/es/Carousel/style/css.js';
import App from './App';
import './styles.css';
import './experience.css';
import './premium.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing website root');
createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
