import { useMemo, useState } from 'react';
import { Alert, Box, Container, Grid, Snackbar, Stack, Tab, Tabs, Typography } from '@mui/material';
import { SavedResults } from './components/SavedResults';
import { PlaybackControls } from './components/PlaybackControls';
import { ScenarioPanel } from './components/ScenarioPanel';
import { SignalCard } from './components/SignalCard';
import { VerdictDetails, VerdictSummary } from './components/Verdict';
import { runBenchmark } from './sim/benchmark';
import { fixedController, smartController } from './sim/controllers';
import { displayName } from './sim/scenarios';
import type { Scenario } from './sim/types';
import { loadScenario, saveScenario } from './storage';
import { useHistory } from './useHistory';
import { useSimulation } from './useSimulation';

const TABS = [
  { id: 'simulation', label: 'Simulation' },
  { id: 'details', label: 'Detailed results' },
  { id: 'saved', label: 'Saved results' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export default function App() {
  const [tab, setTab] = useState<TabId>('simulation');
  const [initial] = useState(loadScenario);
  const [scenario, setScenario] = useState(initial.scenario);
  const [error, setError] = useState(initial.error);
  const sim = useSimulation(scenario);
  const result = useMemo(() => runBenchmark(scenario), [scenario]);
  const saved = useHistory(scenario, result);
  // The form keeps its own draft, so remount it when a saved result changes the conditions.
  const [formVersion, setFormVersion] = useState(0);

  const [toast, setToast] = useState({ open: false, message: '', id: 0 });
  const closeToast = () => setToast((t) => ({ ...t, open: false }));

  const apply = (next: Scenario) => {
    setToast((t) => ({ open: true, message: `${displayName(next)} applied. Both signals restarted.`, id: t.id + 1 }));
    setScenario(next);
    setError(saveScenario(next));
    sim.reset(next);
  };

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <Box component="header" sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', py: 2 }}>
        <Container maxWidth="xl">
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.6rem', sm: '2.125rem' }, lineHeight: 1.25 }}>Smart Intersection Simulator</Typography>
          <Typography>Watch today's fixed timer and a smart signal handle the same traffic, side by side.</Typography>
        </Container>
      </Box>
      <Container maxWidth="xl" sx={{ py: 2 }}>
        {error && <Alert severity="warning" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}
        {saved.error && <Alert severity="warning" onClose={saved.dismissError} sx={{ mb: 2 }}>{saved.error}</Alert>}
        <Box sx={{ mb: 2 }}>
          <VerdictSummary result={result} scenario={scenario} />
        </Box>
        {/* The form sits beside the tabs from tablet width up, and above them on phones. */}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 3 }}>
            {/* Stays in view on tall screens while the results scroll. */}
            <Box sx={{ '@media (min-width: 900px) and (min-height: 760px)': { position: 'sticky', top: 16 } }}>
              <ScenarioPanel key={formVersion} scenario={scenario} onApply={apply} />
            </Box>
          </Grid>
          <Grid size={{ xs: 12, md: 9 }}>
            <Tabs value={tab} onChange={(_, next: TabId) => setTab(next)} aria-label="Views" variant="fullWidth"
              sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
              {TABS.map((t) => <Tab key={t.id} value={t.id} label={t.label} id={`tab-${t.id}`} aria-controls="tab-panel" />)}
            </Tabs>
            <Box id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
              {tab === 'simulation' && (
                <Stack sx={{ gap: 2 }}>
                  <Box>
                    <Typography variant="h6" component="h2">Watch one example hour</Typography>
                    <Typography variant="body2" color="text.secondary">
                      A single run, from its start until now. Its figures differ from the average of 20 hours at the top,
                      especially in the first few minutes.
                    </Typography>
                  </Box>
                  <PlaybackControls
                    time={sim.fixed.t} playing={sim.playing} finished={sim.finished} speed={sim.speed}
                    onToggle={() => sim.setPlaying(!sim.playing)} onSpeed={sim.setSpeed}
                    onReset={() => sim.reset(scenario)}
                    onAmbulance={(dir) => sim.press({ kind: 'emergency', dir })}
                    onPedestrian={(road) => sim.press({ kind: 'ped', road })}
                  />
                  {sim.finished && <Alert severity="success">The simulated hour is complete. Press Restart to watch it again.</Alert>}
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <SignalCard title="Fixed-time signal" controller={fixedController} note="30 seconds of green for each pair, in turn."
                        state={sim.fixed} speed={sim.speed} playing={sim.playing} />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <SignalCard title="Smart signal" controller={smartController} note="Gives longer green to longer queues, skips empty roads and clears the way for ambulances."
                        state={sim.smart} speed={sim.speed} playing={sim.playing} />
                    </Grid>
                  </Grid>
                </Stack>
              )}
              {tab === 'details' && <VerdictDetails result={result} scenario={scenario} />}
              {tab === 'saved' && (
                <SavedResults
                  history={saved.history} current={scenario} onRemove={saved.remove} onClear={saved.clear}
                  onUse={(next) => {
                    apply(next);
                    setFormVersion((v) => v + 1);
                    setTab('simulation');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}
            </Box>
          </Grid>
        </Grid>
      </Container>
      {/* The key restarts the timer when another change is applied while the message is up. */}
      <Snackbar key={toast.id} open={toast.open} autoHideDuration={4000}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        onClose={(_, reason) => reason !== 'clickaway' && closeToast()}>
        <Alert severity="success" variant="filled" onClose={closeToast}>{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
