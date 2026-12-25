import { useState } from 'react';
import { Alert, Box, Button, MenuItem, Paper, Slider, Stack, TextField, Typography } from '@mui/material';
import { PRESETS } from '../sim/scenarios';
import type { Scenario } from '../sim/types';
import { FIELDS, fromDraft, isValidDraft, limitOf, toDraft, validateField } from '../sim/validation';
import type { Field } from '../sim/validation';

const LABEL: Record<Field, string> = {
  N: 'From North', S: 'From South', E: 'From East', W: 'From West',
  pedsPerHour: 'Pedestrians per road', emergenciesPerHour: 'Emergency vehicles',
};
const CUSTOM = 'Custom';

export function ScenarioPanel({ scenario, onApply }: { scenario: Scenario; onApply: (s: Scenario) => void }) {
  const [draft, setDraft] = useState(() => toDraft(scenario));
  const valid = isValidDraft(draft);
  const changed = FIELDS.some((f) => draft[f] !== toDraft(scenario)[f]);
  const set = (field: Field, value: string) => setDraft((d) => ({ ...d, [field]: value }));

  const choose = (name: string) => {
    const preset = PRESETS.find((p) => p.name === name);
    if (!preset) return;
    setDraft(toDraft(preset));
    onApply(preset);
  };

  return (
    <Paper component="form" sx={{ p: 2 }} noValidate
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        if (valid) onApply(fromDraft(draft, CUSTOM));
      }}>
      <Typography variant="h6" component="h2" sx={{ mb: 1.5 }}>
        Traffic conditions <Typography component="span" variant="body2" color="text.secondary">(per hour)</Typography>
      </Typography>
      <Box sx={{ display: 'grid', gap: 1.5, alignItems: 'start',
        gridTemplateColumns: { xs: '1fr 1fr', md: '1fr' } }}>
        <TextField sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}
          select fullWidth size="small" label="Scenario" value={scenario.name}
          onChange={(e) => choose(e.target.value)}>
          {PRESETS.map((p) => (
            // Picking the current scenario again fires no change event, so undo edits here.
            <MenuItem key={p.name} value={p.name}
              onClick={() => p.name === scenario.name && setDraft(toDraft(scenario))}>
              {p.name}
            </MenuItem>
          ))}
          {scenario.name === CUSTOM && <MenuItem value={CUSTOM}>{CUSTOM}</MenuItem>}
        </TextField>
        {FIELDS.map((f) => {
          const error = validateField(f, draft[f]);
          return (
            <Box key={f}>
              <TextField fullWidth size="small" label={LABEL[f]} value={draft[f]} error={!!error}
                helperText={error} onChange={(e) => set(f, e.target.value)}
                slotProps={{ htmlInput: { inputMode: 'numeric' } }} />
              <Box sx={{ px: 1 }}>
                <Slider size="small" aria-label={LABEL[f]} min={0} max={limitOf(f)}
                  step={f === 'emergenciesPerHour' ? 1 : 10}
                  value={error ? 0 : Number(draft[f])} onChange={(_, v) => set(f, String(v))} />
              </Box>
            </Box>
          );
        })}
      </Box>
      <Stack sx={{ gap: 1, mt: 1 }}>
        {!valid && <Alert severity="error">Fix the highlighted fields to apply your changes.</Alert>}
        {valid && changed && <Alert severity="info">Press Apply to run both signals with these numbers.</Alert>}
        <Button type="submit" variant="contained" disabled={!valid || !changed}>Apply</Button>
      </Stack>
    </Paper>
  );
}
