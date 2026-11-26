import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { FullPageLoader, ErrorMessage } from '../components/Feedback.jsx';

const MetaContext = createContext(null);

/** Carga una vez los catálogos del servidor (roles, estados, carreras...). */
export function MetaProvider({ children }) {
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api('/meta').then(setMeta).catch(setError);
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-md p-6">
        <ErrorMessage error={error} />
      </div>
    );
  }
  if (!meta) return <FullPageLoader />;
  return <MetaContext.Provider value={meta}>{children}</MetaContext.Provider>;
}

export function useMeta() {
  return useContext(MetaContext);
}
