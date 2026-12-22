import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

export default function ProtectedEmployeeRoute({ children }) {
  const [status, setStatus] = useState('checking'); // checking | authorized | unauthorized

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    fetch('/api/auth/me', { credentials: 'include', signal: controller.signal })
      .then((res) => {
        if (!active) return;
        setStatus(res.ok ? 'authorized' : 'unauthorized');
      })
      .catch(() => {
        if (active) setStatus('unauthorized');
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  if (status === 'checking') {
    return (
      <section className="section">
        <div className="container" style={{ textAlign: 'center', paddingBlock: '64px' }}>
          <p>Verifying employee session...</p>
        </div>
      </section>
    );
  }

  if (status === 'unauthorized') {
    return <Navigate to="/employee-login" replace />;
  }

  return children;
}
