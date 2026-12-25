import { useEffect, useState } from 'react';
import type { Benchmark } from './sim/benchmark';
import { addResult } from './sim/history';
import type { Scenario } from './sim/types';
import { loadHistory, saveHistory } from './storage';

/** Records every verdict that is shown and keeps the list in localStorage. */
export function useHistory(scenario: Scenario, result: Benchmark) {
  const [initial] = useState(loadHistory);
  const [history, setHistory] = useState(initial.history);
  const [error, setError] = useState(initial.error);

  useEffect(() => {
    setHistory((list) => addResult(list, scenario, result, Date.now()));
    // `result` is recalculated exactly when `scenario` changes.
  }, [scenario, result]);

  useEffect(() => {
    const failed = saveHistory(history);
    if (failed) setError(failed);
  }, [history]);

  return {
    history,
    error,
    dismissError: () => setError(null),
    remove: (id: string) => setHistory((list) => list.filter((e) => e.id !== id)),
    clear: () => setHistory([]),
  };
}
