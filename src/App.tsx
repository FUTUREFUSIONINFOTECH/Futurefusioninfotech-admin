import React, { useEffect, useState } from 'react';
import { AdminPortal } from './pages/AdminPortal';
import { CustomerPortal } from './pages/CustomerPortal';
import { PublicWebsite } from './pages/PublicWebsite';
import { testConnection } from './lib/firebase';

type WorkspaceMode = 'public' | 'admin' | 'client';

function resolveInitialWorkspace(): WorkspaceMode {
  const params = new URLSearchParams(window.location.search);
  const portalParam = params.get('portal');
  if (portalParam === 'admin' || portalParam === 'client' || portalParam === 'public') {
    return portalParam;
  }
  const host = window.location.hostname.toLowerCase();
  if (host.startsWith('admin.')) return 'admin';
  if (host.startsWith('client.')) return 'client';
  return 'public';
}

export const App: React.FC = () => {
  const [workspace, setWorkspace] = useState<WorkspaceMode>(resolveInitialWorkspace);
  const [initialService] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('service') || '';
  });

  useEffect(() => {
    testConnection();
  }, []);

  function handleSwitchWorkspace(target: WorkspaceMode) {
    setWorkspace(target);
    const url = new URL(window.location.href);
    if (target === 'public') {
      url.searchParams.delete('portal');
    } else {
      url.searchParams.set('portal', target);
    }
    window.history.replaceState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (workspace === 'admin') {
    return <AdminPortal onSwitchWorkspace={handleSwitchWorkspace} />;
  }

  if (workspace === 'client') {
    return <CustomerPortal onSwitchWorkspace={handleSwitchWorkspace} />;
  }

  return (
    <PublicWebsite
      onSwitchWorkspace={handleSwitchWorkspace}
      initialService={initialService || undefined}
    />
  );
};

export default App;
