import { useMemo, useState } from 'react';
import { Alert, Box, Container, Grid, Stack, Typography } from '@mui/material';
import { PlaybackControls } from './components/PlaybackControls';
import { ScenarioPanel } from './components/ScenarioPanel';
import { SignalCard } from './components/SignalCard';
import { Verdict } from './components/Verdict';
import { runBenchmark } from './sim/benchmark';
import type { Scenario } from './sim/types';
import { loadScenario, saveScenario } from './storage';
import { useSimulation } from './useSimulation';

export default function App() {
  const [initial] = useState(loadScenario);
  const [scenario, setScenario] = useState(initial.scenario);
  const [error, setError] = useState(initial.error);
  const sim = useSimulation(scenario);
  const result = useMemo(() => runBenchmark(scenario), [scenario]);

  const apply = (next: Scenario) => {
    setScenario(next);
    setError(saveScenario(next));
    sim.reset(next);
  };

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <Box component="header" sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', py: 2 }}>
        <Container maxWidth="xl">
          <Typography variant="h4" component="h1">Smart Intersection Simulator</Typography>
          <Typography>Watch today's fixed timer and a smart signal handle the same traffic, side by side.</Typography>
        </Container>
      </Box>
      <Container maxWidth="xl" sx={{ py: 2 }}>
        {error && <Alert severity="warning" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 3 }}>
            <ScenarioPanel scenario={scenario} onApply={apply} />
          </Grid>
          <Grid size={{ xs: 12, lg: 9 }}>
            <Stack sx={{ gap: 2 }}>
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
                  <SignalCard title="Fixed-time signal" note="30 seconds of green for each pair, in turn."
                    state={sim.fixed} speed={sim.speed} playing={sim.playing} />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <SignalCard title="Smart signal" note="Gives longer green to longer queues, skips empty roads and clears the way for ambulances."
                    state={sim.smart} speed={sim.speed} playing={sim.playing} />
                </Grid>
              </Grid>
              <Verdict result={result} scenario={scenario} />
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
