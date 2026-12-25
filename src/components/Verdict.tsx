import { Alert, Box, LinearProgress, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { count, seconds } from '../format';
import type { Benchmark } from '../sim/benchmark';
import { MAX_CRITICAL_FLOW, overload } from '../sim/capacity';
import { SAME_WITHIN_PERCENT } from '../sim/history';
import { displayName } from '../sim/scenarios';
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

const CAR_KEYS: (keyof Stats)[] = ['avgWait', 'maxWait', 'avgQueue', 'leftWaiting'];

/** Lower is better for every measure. */
function compare(fixed: number | null, smart: number | null, format: (v: number | null) => string) {
  if (fixed === null || smart === null) return { text: 'No data', color: 'text.secondary' };
  // Judge what the reader sees: equal figures on screen are never "better".
  if (format(fixed) === format(smart)) return { text: 'Same', color: 'text.secondary' };
  return smart < fixed
    ? { text: 'Smart is better', color: 'success.main' }
    : { text: 'Fixed-time is better', color: 'error.main' };
}

const signed = (v: number) => `${Math.abs(Math.round(v))}% ${v >= 0 ? 'less' : 'more'}`;

interface Props {
  result: Benchmark;
  scenario: Scenario;
}

const hasCars = ({ result, scenario }: Props) => DIRS.some((d) => scenario.rates[d] > 0) && result.reduction !== null;

const isEmpty = (p: Props) =>
  !hasCars(p) && p.result.fixed.pedAvgWait === null && p.result.fixed.emergencyAvgDelay === null;

const NAME = { N: 'North', S: 'South', E: 'East', W: 'West' };

/** The answer in one glance: shown first on the page. */
export function VerdictSummary(props: Props) {
  const { result, scenario } = props;
  const { fixed, smart, reduction } = result;
  if (isEmpty(props)) {
    return (
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" component="h2">Nothing to compare yet</Typography>
        <Typography color="text.secondary">
          There are no cars, pedestrians or emergency vehicles in these conditions. Raise one of the numbers and press Apply.
        </Typography>
      </Paper>
    );
  }
  const average = hasCars(props) ? reduction!.average : null;
  const same = average !== null && Math.abs(average) < SAME_WITHIN_PERCENT;
  const longest = Math.max(fixed.avgWait ?? 0, smart.avgWait ?? 0) || 1;
  const tooMuch = overload(scenario);
  return (
    <Paper sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="overline" color="text.secondary">Verdict for {displayName(scenario)}</Typography>
      {average === null ? (
        <Typography variant="h5" component="h2">
          No cars in these conditions: compare pedestrians and emergency vehicles under the Detailed results tab.
        </Typography>
      ) : (
        <>
          <Typography variant="h4" component="h2" sx={{ fontSize: { xs: '1.6rem', sm: '2.125rem' } }}
            color={same ? 'text.primary' : average > 0 ? 'success.main' : 'error.main'}>
            {same ? 'Both signals perform about the same' : `Cars wait ${signed(average)} with the smart signal`}
          </Typography>
          <Typography sx={{ mt: 0.5 }}>
            Average of {result.runs} simulated hours, with identical traffic for both signals. The smart signal had the
            shorter wait in {result.smartWins} of {result.runs} (from {signed(reduction!.worst)} to {signed(reduction!.best)}).
          </Typography>
          <Box sx={{ mt: 2 }}>
            {([['Fixed-time', fixed.avgWait, 'secondary'], ['Smart', smart.avgWait, 'primary']] as const).map(([name, wait, color]) => (
              <Box key={name} sx={{ display: 'grid', gridTemplateColumns: '90px 1fr 60px', alignItems: 'center', gap: 1, mt: 1 }}>
                <Typography variant="body2">{name}</Typography>
                <LinearProgress variant="determinate" color={color} value={((wait ?? 0) / longest) * 100}
                  aria-label={`${name} average wait`} sx={{ height: 14, borderRadius: 1 }} />
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{seconds(wait)}</Typography>
              </Box>
            ))}
          </Box>
        </>
      )}
      {tooMuch && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          <strong>More traffic than any signal can pass.</strong> {NAME[tooMuch.lanes[0]]} and {NAME[tooMuch.lanes[1]]} together
          bring {tooMuch.flow.toLocaleString('en-US')} cars an hour and cannot be green at the same time. The most a signal
          can pass is about {(Math.round(MAX_CRITICAL_FLOW / 100) * 100).toLocaleString('en-US')}, so queues will keep growing with either one.
        </Alert>
      )}
    </Paper>
  );
}

export function VerdictDetails(props: Props) {
  const { result, scenario } = props;
  const { fixed, smart } = result;
  if (isEmpty(props)) return null;
  return (
    <Paper sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h6" component="h2">Detailed results</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Averages of {result.runs} simulated hours.
      </Typography>
      <TableContainer>
        <Table size="small" sx={{ '& td, & th': { px: { xs: 0.75, sm: 2 } } }}>
          <TableHead>
            <TableRow>
              <TableCell>Per hour of traffic</TableCell>
              <TableCell align="right">Fixed-time</TableCell>
              <TableCell align="right">Smart</TableCell>
              <TableCell>Result</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ROWS.filter((r) => hasCars(props) || !CAR_KEYS.includes(r.key)).map(({ label, key, format }) => {
              const c = compare(fixed[key], smart[key], format);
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

/** Headline and table together, for reopening a saved result. */
export function Verdict(props: Props) {
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <VerdictSummary {...props} />
      <VerdictDetails {...props} />
    </Box>
  );
}
