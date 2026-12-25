import { Button, ButtonGroup, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { clock } from '../format';
import { DIRS } from '../sim/types';
import type { Axis, Dir } from '../sim/types';

export function PlaybackControls({ time, playing, finished, speed, onToggle, onSpeed, onReset, onAmbulance, onPedestrian }: {
  time: number; playing: boolean; finished: boolean; speed: number;
  onToggle: () => void; onSpeed: (v: number) => void; onReset: () => void;
  onAmbulance: (d: Dir) => void; onPedestrian: (road: Axis) => void;
}) {
  return (
    <Paper sx={{ p: 1.5 }}>
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
        <Button variant="contained" onClick={onToggle} disabled={finished} sx={{ minWidth: 90 }}>
          {playing && !finished ? 'Pause' : 'Play'}
        </Button>
        <Button variant="outlined" onClick={onReset}>Restart</Button>
        <ToggleButtonGroup size="small" exclusive value={speed} aria-label="Speed"
          onChange={(_, v: number | null) => v && onSpeed(v)}>
          {[1, 5, 20].map((v) => <ToggleButton key={v} value={v}>{v}×</ToggleButton>)}
        </ToggleButtonGroup>
        <Typography sx={{ fontWeight: 600 }}>Time {clock(time)}</Typography>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
          <Typography variant="body2">Send ambulance from</Typography>
          <ButtonGroup size="small" color="error" disabled={finished}>
            {DIRS.map((d) => <Button key={d} onClick={() => onAmbulance(d)}>{d}</Button>)}
          </ButtonGroup>
        </Stack>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
          <Typography variant="body2">Pedestrian crossing</Typography>
          <ButtonGroup size="small" color="secondary" disabled={finished}>
            <Button onClick={() => onPedestrian('NS')}>N–S road</Button>
            <Button onClick={() => onPedestrian('EW')}>E–W road</Button>
          </ButtonGroup>
        </Stack>
      </Stack>
    </Paper>
  );
}
