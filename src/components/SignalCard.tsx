import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { count, seconds } from '../format';
import { getStats } from '../sim/engine';
import { emergencyStatus } from '../sim/status';
import type { Controller, SimState } from '../sim/types';
import { Intersection } from './Intersection';

const PAIR = { NS: 'North–South', EW: 'East–West' };

function status(s: SimState) {
  const { axis, stage } = s.signal;
  if (stage === 'green') return { label: `${PAIR[axis]} green`, color: 'success' as const };
  if (stage === 'yellow') return { label: `${PAIR[axis]} yellow`, color: 'warning' as const };
  return { label: 'All red', color: 'error' as const };
}

export function SignalCard({ title, note, controller, state, speed, playing }: {
  title: string; note: string; controller: Controller; state: SimState; speed: number; playing: boolean;
}) {
  const ambulance = emergencyStatus(state, controller);
  const stats = getStats(state);
  const chip = status(state);
  const tiles = [
    ['Average car wait so far', seconds(stats.avgWait)],
    ['Cars waiting now', count(stats.leftWaiting)],
    ['Average queue so far', count(stats.avgQueue)],
  ];
  return (
    <Paper sx={{ p: 2, height: '100%' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
        <Typography variant="h6" component="h2">{title}</Typography>
        <Chip size="small" color={chip.color} label={chip.label} />
      </Stack>
      {/* An ambulance message takes the description's place, so nothing moves and no space is wasted. */}
      <Box role="status" sx={{ minHeight: { md: 40 }, mb: 1 }}>
        {ambulance ? (
          <Typography variant="body2" sx={{ fontWeight: 700, color: 'error.main' }}>🚑 {ambulance}</Typography>
        ) : (
          <Typography variant="body2" color="text.secondary">{note}</Typography>
        )}
      </Box>
      <Box sx={{ maxWidth: 440, mx: 'auto' }}>
        <Intersection state={state} label={title} speed={speed} playing={playing} />
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mt: 1, textAlign: 'center' }}>
        {tiles.map(([label, value]) => (
          <Box key={label}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>{value}</Typography>
            <Typography variant="caption" color="text.secondary">{label}</Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
