import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import './theme.css';
import App from './App';
import { seedIfEmpty } from './seed';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Elemen root aplikasi tidak ditemukan.');
}

const root = ReactDOM.createRoot(rootElement);

const renderApp = () => {
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  );
};

seedIfEmpty().then(renderApp).catch((error: unknown) => {
  console.error('Gagal menginisialisasi database POS.', error);
  const message = error instanceof Error
    ? error.message
    : 'Silakan muat ulang aplikasi atau periksa penyimpanan browser.';

  root.render(
    <div className="startup-error" role="alert">
      <h1>Aplikasi gagal dimulai</h1>
      <p>{message}</p>
      <button onClick={() => window.location.reload()}>
        Muat ulang
      </button>
    </div>
  );
});