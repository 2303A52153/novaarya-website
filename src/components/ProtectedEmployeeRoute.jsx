import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

export default function ProtectedEmployeeRoute({ children }) {
  const [status, setStatus] = useState('checking'); // checking | authorized | unauthorized

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => {
        if (!active) return;
        setStatus(res.ok ? 'authorized' : 'unauthorized');
      })
      .catch(() => {
        if (active) setStatus('unauthorized');
      });
    return () => {
      active = false;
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
