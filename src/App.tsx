import { useState } from 'react';
import { Radio } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LevitationPanel } from './components/LevitationPanel';

export function App() {
  const [resetCounter, setResetCounter] = useState(0);

  return (
    <ErrorBoundary
      moduleName="Acoustic Levitation Crystallizer"
      onReset={() => setResetCounter((c) => c + 1)}
    >
      <div className="app-shell">
        <header className="app-header">
          <div className="header-inner">
            <div className="brand">
              <div className="brand-icon">
                <Radio size={21} />
              </div>
              <div>
                <h1 className="brand-title">Acoustic Levitation Drug Crystallization Lab</h1>
                <p className="brand-subtitle">
                  Containerless Gor&apos;kov ultrasonic standing-wave trapping, polymorph nucleation &amp; bioavailability kinetics
                </p>
              </div>
            </div>
            <div className="status-pill" title="100% client-side offline-ready workbench">
              <span className="status-dot" />
              24/7 OFFLINE READY
            </div>
          </div>
        </header>

        <main className="main-content">
          <ErrorBoundary
            key={resetCounter}
            moduleName="Acoustic Levitation Crystallizer"
            onReset={() => setResetCounter((c) => c + 1)}
          >
            <LevitationPanel />
          </ErrorBoundary>
        </main>

        <footer className="app-footer">
          Acoustic Levitation Drug Crystallization Lab · Deployed on GitHub Pages · 100% Client-Side Scientific Simulator
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
