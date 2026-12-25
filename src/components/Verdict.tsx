import { Alert, Box, LinearProgress, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { count, seconds } from '../format';
import type { Benchmark } from '../sim/benchmark';
import { DIRS } from '../sim/types';
import type { Scenario, Stats } from '../sim/types';

const ROWS: { label: string; key: keyof Stats; format: (v: number | null) => string }[] = [
  { label: 'Average car wait', key: 'avgWait', format: seconds },
  { label: 'Longest car wait in any run', key: 'maxWait', format: seconds },
  { label: 'Average cars queued', key: 'avgQueue', format: (v) => count(v ?? 0) },
  { label: 'Cars still waiting after one hour', key: 'leftWaiting', format: (v) => count(v ?? 0) },
  { label: 'Average pedestrian wait', key: 'pedAvgWait', format: seconds },
  { label: 'Average emergency vehicle delay', key: 'emergencyAvgDelay', format: seconds },
  { label: 'Longest emergency vehicle delay', key: 'emergencyMaxDelay', format: seconds },
];

/** Lower is better for every measure. */
function compare(fixed: number | null, smart: number | null) {
  if (fixed === null || smart === null) return { text: 'No data', color: 'text.secondary' };
  if (Math.abs(fixed - smart) < 0.1) return { text: 'Same', color: 'text.secondary' };
  return smart < fixed
    ? { text: 'Smart is better', color: 'success.main' }
    : { text: 'Fixed-time is better', color: 'error.main' };
}

const signed = (v: number) => `${Math.abs(Math.round(v))}% ${v >= 0 ? 'less' : 'more'}`;

export function Verdict({ result, scenario }: { result: Benchmark; scenario: Scenario }) {
  const { fixed, smart, reduction } = result;
  if (!DIRS.some((d) => scenario.rates[d] > 0) || !reduction) {
    return (
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" component="h2">Nothing to compare yet</Typography>
        <Typography color="text.secondary">
          There are no cars in these conditions. Raise the number of cars from at least one direction and press Apply.
        </Typography>
      </Paper>
    );
  }
  const same = Math.abs(reduction.average) < 3;
  const longest = Math.max(fixed.avgWait ?? 0, smart.avgWait ?? 0) || 1;
  return (
    <Paper sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="overline" color="text.secondary">Verdict for {scenario.name}</Typography>
      <Typography variant="h4" component="h2" color={same ? 'text.primary' : reduction.average > 0 ? 'success.main' : 'error.main'}>
        {same ? 'Both signals perform about the same' : `Cars wait ${signed(reduction.average)} with the smart signal`}
      </Typography>
      <Typography sx={{ mt: 1 }}>
        Based on {result.runs} separate hours of traffic. Both signals got exactly the same cars, pedestrians and
        emergency vehicles. The smart signal had the shorter wait in {result.smartWins} of {result.runs} hours
        (from {signed(reduction.worst)} to {signed(reduction.best)}).
      </Typography>
      <Box sx={{ my: 2 }}>
        {([['Fixed-time', fixed.avgWait, 'secondary'], ['Smart', smart.avgWait, 'primary']] as const).map(([name, wait, color]) => (
          <Box key={name} sx={{ display: 'grid', gridTemplateColumns: '90px 1fr 60px', alignItems: 'center', gap: 1, mb: 1 }}>
            <Typography variant="body2">{name}</Typography>
            <LinearProgress variant="determinate" color={color} value={((wait ?? 0) / longest) * 100}
              aria-label={`${name} average wait`} sx={{ height: 14, borderRadius: 1 }} />
            <Typography variant="body2" sx={{ fontWeight: 700 }}>{seconds(wait)}</Typography>
          </Box>
        ))}
      </Box>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Per hour of traffic</TableCell>
              <TableCell align="right">Fixed-time</TableCell>
              <TableCell align="right">Smart</TableCell>
              <TableCell>Result</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ROWS.map(({ label, key, format }) => {
              const c = compare(fixed[key], smart[key]);
              return (
                <TableRow key={key}>
                  <TableCell>{label}</TableCell>
                  <TableCell align="right">{format(fixed[key])}</TableCell>
                  <TableCell align="right">{format(smart[key])}</TableCell>
                  <TableCell sx={{ color: c.color, fontWeight: 600 }}>{c.text}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        A car in a long queue can wait more than 90 seconds: the 90 second rule limits how long a direction goes without a green.
      </Typography>
      {scenario.emergenciesPerHour === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          No emergency vehicles in these conditions.
        </Typography>
      )}
      <Alert severity="info" sx={{ mt: 2 }}>
        The fixed-time signal is a plain timer and does not react to emergency vehicles. The smart signal does. If your
        current signals already give emergency priority, do not count the emergency rows as a gain.
      </Alert>
    </Paper>
  );
}
