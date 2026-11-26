import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';

type ApiDataState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string };

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return 'Terjadi kendala. Silakan coba lagi.';
}

export function useApiData<T>(load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ApiDataState<T>>({ status: 'loading' });
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    void Promise.resolve()
      .then(() => {
        if (active) setState({ status: 'loading' });
        return load();
      })
      .then((data) => {
        if (active) setState({ status: 'ready', data });
      })
      .catch((error: unknown) => {
        if (active) setState({ status: 'error', message: getErrorMessage(error) });
      });

    return () => {
      active = false;
    };
  }, [attempt, load]);

  return { state, retry };
}
