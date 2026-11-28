import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ApiError } from '../api/client';

type ApiDataState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string; errorCode?: string };

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return 'Terjadi kendala. Silakan coba lagi.';
}

export function useApiData<T>(
  load: () => Promise<T>,
  { refreshOnFocus = false }: { refreshOnFocus?: boolean } = {}
) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ApiDataState<T>>({ status: 'loading' });
  const hasFocused = useRef(false);
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((current) => current + 1);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!refreshOnFocus) return;
      if (hasFocused.current) retry();
      else hasFocused.current = true;
    }, [refreshOnFocus, retry])
  );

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
        if (active) {
          setState({
            status: 'error',
            message: getErrorMessage(error),
            errorCode: error instanceof ApiError ? error.code : undefined,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [attempt, load]);

  return { state, retry };
}
