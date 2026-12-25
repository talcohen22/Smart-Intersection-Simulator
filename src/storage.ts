import { isSavedResult } from './sim/history';
import type { SavedResult } from './sim/history';
import { PRESETS } from './sim/scenarios';
import type { Scenario } from './sim/types';
import { fromDraft, isValidDraft, toDraft } from './sim/validation';

const KEY = 'intersection.settings';

export function loadScenario(): { scenario: Scenario; error: string | null } {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { scenario: PRESETS[0], error: null };
    const saved = JSON.parse(raw) as Scenario;
    const draft = toDraft(saved);
    if (!isValidDraft(draft)) throw new Error('invalid');
    return { scenario: fromDraft(draft, String(saved.name)), error: null };
  } catch {
    return {
      scenario: PRESETS[0],
      error: 'Your saved traffic settings could not be read, so Morning rush is shown instead.',
    };
  }
}

export function saveScenario(sc: Scenario): string | null {
  try {
    localStorage.setItem(KEY, JSON.stringify(sc));
    return null;
  } catch {
    return 'This browser blocked saving. The simulation works, but settings will be lost when you close the page.';
  }
}

const HISTORY_KEY = 'intersection.history';

export function loadHistory(): { history: SavedResult[]; error: string | null } {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return { history: [], error: null };
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) throw new Error('invalid');
    const history = saved.filter(isSavedResult);
    const error = history.length < saved.length ? 'Some saved results were damaged and have been left out.' : null;
    return { history, error };
  } catch {
    return { history: [], error: 'Your saved results could not be read, so a new list has been started.' };
  }
}

export function saveHistory(history: SavedResult[]): string | null {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    return null;
  } catch {
    return 'This browser blocked saving, so results will be lost when you close the page.';
  }
}
