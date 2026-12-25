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
