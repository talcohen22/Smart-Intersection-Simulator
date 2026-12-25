import { useState } from 'react';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Paper, Stack, Table,
  TableBody, TableCell, TableHead, TableRow, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import { seconds } from '../format';
import { SAME_WITHIN_PERCENT, conditionsId } from '../sim/history';
import type { SavedResult } from '../sim/history';
import { displayName } from '../sim/scenarios';
import type { Scenario } from '../sim/types';
import { Verdict } from './Verdict';

const when = (time: number) => new Date(time).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

const conditions = ({ rates: r, pedsPerHour, emergenciesPerHour }: Scenario) =>
  `Cars/hour: N ${r.N}, S ${r.S}, E ${r.E}, W ${r.W} · ${pedsPerHour} pedestrians per road · ${emergenciesPerHour} emergency vehicles`;

function carChange(e: SavedResult) {
  const average = e.result.reduction?.average;
  if (average === undefined) return <Chip size="small" label="No cars" />;
  if (Math.abs(average) < SAME_WITHIN_PERCENT) return <Chip size="small" label="About the same" />;
  return (
    <Chip size="small" color={average > 0 ? 'success' : 'error'}
      label={`${Math.abs(Math.round(average))}% ${average > 0 ? 'less' : 'more'}`} />
  );
}

const arrow = (fixed: number | null, smart: number | null) => `${seconds(fixed)} → ${seconds(smart)}`;

/** On phones each row becomes a card, with the column name beside each value. */
const stackOnPhones = {
  '@media (max-width: 599.95px)': {
    display: 'block',
    '& thead': { display: 'none' },
    '& tbody, & tr, & td': { display: 'block' },
    '& tr': { border: 1, borderColor: 'divider', borderRadius: 1, mb: 1.5, p: 1.5 },
    '& td': { border: 0, px: 0, py: 0.5, textAlign: 'left' },
    '& td[data-label]': { display: 'flex', justifyContent: 'space-between', gap: 2 },
    '& td[data-label]::before': { content: 'attr(data-label)', color: 'text.secondary' },
  },
};

export function SavedResults({ history, current, onUse, onRemove, onClear }: {
  history: SavedResult[]; current: Scenario;
  onUse: (s: Scenario) => void; onRemove: (id: string) => void; onClear: () => void;
}) {
  const [open, setOpen] = useState<SavedResult | null>(null);
  const [confirming, setConfirming] = useState(false);
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const currentId = conditionsId(current);

  return (
    <Paper component="section" aria-labelledby="saved-title" sx={{ p: { xs: 2, md: 3 } }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 1 }}>
        <Typography id="saved-title" variant="h6" component="h2">Saved results</Typography>
        {history.length > 0 && <Button color="error" onClick={() => setConfirming(true)}>Clear all</Button>}
      </Stack>

      {history.length === 0 ? (
        <Typography color="text.secondary">
          No saved results yet. Choose a scenario or apply your own numbers, and the result is saved here.
        </Typography>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Results are saved automatically in this browser. Each pair of figures reads fixed-time → smart.
          </Typography>
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={stackOnPhones}>
              <TableHead>
                <TableRow>
                  <TableCell>Traffic conditions</TableCell>
                  <TableCell>Car wait</TableCell>
                  <TableCell>Change in car wait</TableCell>
                  <TableCell>Pedestrian wait</TableCell>
                  <TableCell>Emergency delay</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.map((e) => {
                  const { fixed, smart } = e.result;
                  const label = `${displayName(e.scenario)}, seen ${when(e.savedAt)}`;
                  return (
                    <TableRow key={e.id} hover selected={e.id === currentId}>
                      <TableCell sx={{ minWidth: 190 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {displayName(e.scenario)}{e.id === currentId && ' (on screen now)'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          {conditions(e.scenario)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">{when(e.savedAt)}</Typography>
                      </TableCell>
                      <TableCell data-label="Car wait" sx={{ whiteSpace: 'nowrap' }}>{arrow(fixed.avgWait, smart.avgWait)}</TableCell>
                      <TableCell data-label="Change in car wait">{carChange(e)}</TableCell>
                      <TableCell data-label="Pedestrian wait" sx={{ whiteSpace: 'nowrap' }}>{arrow(fixed.pedAvgWait, smart.pedAvgWait)}</TableCell>
                      <TableCell data-label="Emergency delay" sx={{ whiteSpace: 'nowrap' }}>{arrow(fixed.emergencyAvgDelay, smart.emergencyAvgDelay)}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Button size="small" onClick={() => setOpen(e)} aria-label={`View ${label}`}>View</Button>
                        <Button size="small" color="error" onClick={() => onRemove(e.id)} aria-label={`Delete ${label}`}>
                          Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        </>
      )}

      <Dialog open={!!open} onClose={() => setOpen(null)} maxWidth="md" fullWidth fullScreen={fullScreen}>
        {open && (
          <>
            <DialogTitle>
              Saved result from {when(open.savedAt)}
              <Typography variant="body2" color="text.secondary">{conditions(open.scenario)}</Typography>
            </DialogTitle>
            <DialogContent sx={{ px: { xs: 1.5, sm: 3 } }}>
              <Verdict result={open.result} scenario={open.scenario} />
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2, flexWrap: 'wrap', gap: 1 }}>
              <Button onClick={() => setOpen(null)}>Close</Button>
              <Button variant="contained" disabled={open.id === currentId}
                onClick={() => { onUse(open.scenario); setOpen(null); }}>
                Run these conditions again
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Dialog open={confirming} onClose={() => setConfirming(false)}>
        <DialogTitle>Delete all saved results?</DialogTitle>
        <DialogContent>
          <DialogContentText>This removes the whole list from this browser and cannot be undone.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirming(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={() => { onClear(); setConfirming(false); }}>Delete all</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
