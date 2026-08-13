import { Component, type ReactNode } from 'react';

interface Props { children: ReactNode }
interface State { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: '#0f0f0f', color: '#e5e7eb', fontFamily: 'monospace', padding: '2rem',
        }}>
          <div style={{ maxWidth: 600, textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💥</div>
            <h2 style={{ color: '#ef4444', marginBottom: '1rem' }}>Erro na aplicação</h2>
            <pre style={{
              background: '#1f2937', color: '#fca5a5', padding: '1rem',
              borderRadius: '0.5rem', textAlign: 'left', overflow: 'auto',
              fontSize: '0.75rem', whiteSpace: 'pre-wrap',
            }}>
              {this.state.error.message}
              {'\n\n'}
              {this.state.error.stack}
            </pre>
            <button
              onClick={() => window.location.reload()}
              style={{
                marginTop: '1rem', padding: '0.75rem 2rem',
                background: '#3b82f6', color: 'white',
                border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '1rem',
              }}
            >
              Recarregar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
