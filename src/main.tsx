import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CurrencyProvider } from './utils/currency';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <CurrencyProvider>
      <App />
    </CurrencyProvider>
  </ErrorBoundary>
);
