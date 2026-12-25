import { Box, Paper, Typography } from '@mui/material';
import { count, seconds } from '../format';
import { summarize } from '../sim/history';
import type { ModeSummary, SavedResult } from '../sim/history';

const MEASURES: { label: string; key: keyof ModeSummary; format: (v: number | null) => string }[] = [
  { label: 'Average car wait', key: 'avgWait', format: seconds },
  { label: 'Average cars queued', key: 'avgQueue', format: (v) => (v === null ? '–' : count(v)) },
  { label: 'Average pedestrian wait', key: 'pedAvgWait', format: seconds },
  { label: 'Average emergency delay', key: 'emergencyAvgDelay', format: seconds },
];

export function AllTimeSummary({ history }: { history: SavedResult[] }) {
  if (history.length === 0) return null;
  const s = summarize(history);
  return (
    <Paper component="section" aria-labelledby="summary-title" sx={{ p: { xs: 2, md: 3 } }}>
      <Typography id="summary-title" variant="h6" component="h2">All-time summary</Typography>
      <Typography variant="body2" color="text.secondary">
        Averaged over {s.count} saved {s.count === 1 ? 'set' : 'sets'} of traffic conditions, each counted once.
      </Typography>
      {s.withCars > 0 && (
        <Typography sx={{ mt: 1, fontWeight: 600 }}>
          Cars waited less with the smart signal in {s.smartBetter} of {s.withCars}
          {s.fixedBetter > 0 && `, and less with the fixed-time signal in ${s.fixedBetter}`}.
        </Typography>
      )}
      <Box sx={{ display: 'grid', gap: 2, mt: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
        {([['Fixed-time signal', s.fixed, 'secondary.main'], ['Smart signal', s.smart, 'primary.main']] as const).map(
          ([title, values, color]) => (
            <Box key={title} sx={{ border: 1, borderColor: 'divider', borderTop: 4, borderTopColor: color, borderRadius: 1, p: 2 }}>
              <Typography component="h3" sx={{ fontWeight: 700, mb: 1 }}>{title}</Typography>
              {MEASURES.map(({ label, key, format }) => (
                <Box key={key} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.25 }}>
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{format(values[key])}</Typography>
                </Box>
              ))}
            </Box>
          ),
        )}
      </Box>
    </Paper>
  );
}
