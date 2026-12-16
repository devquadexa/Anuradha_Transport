import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { useSnackbar } from 'notistack';
import StatusChip from '../../../components/feedback/StatusChip';
import { useReportTrips } from '../hooks/useReportTrips';
import { REPORTS, buildReport, currentMonth, formatValue, periodRange, todayISO } from '../utils/reportCalc';
import { exportReportToExcel } from '../utils/reportExcel';

const TRIP_STATUS_COLORS = { pending: 'default', assigned: 'info', in_progress: 'warning', completed: 'success', cancelled: 'error' };

function SummaryCards({ cards }) {
  return (
    <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(auto-fit, minmax(160px, 1fr))' }, mb: 2 }}>
      {cards.map((c) => (
        <Paper key={c.label} variant="outlined" sx={{ px: 1.75, py: 1.25, borderRadius: 2.5 }}>
          <Typography sx={{ fontSize: 12, color: 'text.secondary', fontWeight: 600 }}>{c.label}</Typography>
          <Typography sx={{ fontSize: { xs: 20, sm: 24 }, fontWeight: 700, lineHeight: 1.3 }}>{c.value}</Typography>
          {c.hint && <Typography sx={{ fontSize: 11, color: 'text.disabled' }}>{c.hint}</Typography>}
        </Paper>
      ))}
    </Box>
  );
}

function ReportTable({ table }) {
  const cell = (col, value) =>
    col.type === 'status' && value ? <StatusChip status={value} colorMap={TRIP_STATUS_COLORS} /> : formatValue(col.type, value);
  const align = (col) => (col.type === 'text' || col.type === 'status' ? 'left' : 'right');

  return (
    <Paper variant="outlined" sx={{ borderRadius: 3, mb: 2, overflow: 'hidden' }}>
      <Box sx={{ px: 2, py: 1.25, borderBottom: 1, borderColor: 'divider' }}>
        <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{table.title}</Typography>
      </Box>
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 520, '& .MuiTableCell-root': { whiteSpace: 'nowrap' } }}>
          <TableHead>
            <TableRow>
              {table.columns.map((col) => (
                <TableCell key={col.key} align={align(col)} sx={{ fontWeight: 700, fontSize: 12, color: 'text.secondary' }}>
                  {col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {table.rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={table.columns.length} align="center" sx={{ color: 'text.secondary', py: 3 }}>
                  No data for this period
                </TableCell>
              </TableRow>
            )}
            {table.rows.map((row, i) => (
              <TableRow key={i} hover>
                {table.columns.map((col) => (
                  <TableCell key={col.key} align={align(col)}>{cell(col, row[col.key])}</TableCell>
                ))}
              </TableRow>
            ))}
            {table.rows.length > 0 && table.totals && (
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                {table.columns.map((col) => (
                  <TableCell key={col.key} align={align(col)} sx={{ fontWeight: 700 }}>
                    {cell(col, table.totals[col.key])}
                  </TableCell>
                ))}
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}

/**
 * Daily / Monthly summary reports (Trip Summary, Delivery, Distance, Drivers).
 * Trips are bucketed by scheduled date; everything is derived from one trips
 * query per period, so the screen and the Excel export always agree.
 */
export default function PeriodReports() {
  const { enqueueSnackbar } = useSnackbar();
  const [reportId, setReportId] = useState('trips');
  const [mode, setMode] = useState('monthly');
  const [day, setDay] = useState(todayISO());
  const [month, setMonth] = useState(currentMonth());
  const [exporting, setExporting] = useState(false);

  const value = mode === 'daily' ? day : month;
  const range = useMemo(() => periodRange(mode, value || (mode === 'daily' ? todayISO() : currentMonth())), [mode, value]);
  const { data: trips = [], isLoading, isError, refetch } = useReportTrips(range);

  const report = useMemo(() => buildReport(reportId, trips, mode), [reportId, trips, mode]);
  const meta = REPORTS.find((r) => r.id === reportId);
  const modeLabel = mode === 'daily' ? 'Daily report' : 'Monthly report';

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportReportToExcel(report, { title: meta.label, periodLabel: range.label, modeLabel });
      enqueueSnackbar('Report exported to Excel.', { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(err.message || 'Failed to export', { variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Box>
      <Stack direction="row" sx={{ gap: 0.75, overflowX: 'auto', pb: 0.5, mb: 1.5, scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        {REPORTS.map((r) => (
          <Chip
            key={r.id}
            label={r.label}
            clickable
            onClick={() => setReportId(r.id)}
            color={reportId === r.id ? 'primary' : 'default'}
            variant={reportId === r.id ? 'filled' : 'outlined'}
            sx={{ height: 34, fontWeight: reportId === r.id ? 700 : 500, flexShrink: 0 }}
          />
        ))}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' }, mb: 2 }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          color="primary"
          value={mode}
          onChange={(_, v) => v && setMode(v)}
          sx={{ '& .MuiToggleButton-root': { flex: { xs: 1, sm: 'none' }, textTransform: 'none', fontWeight: 600, px: 2.5 } }}
        >
          <ToggleButton value="daily">Daily</ToggleButton>
          <ToggleButton value="monthly">Monthly</ToggleButton>
        </ToggleButtonGroup>

        {mode === 'daily' ? (
          <TextField type="date" label="Date" size="small" value={day} onChange={(e) => setDay(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ width: { xs: '100%', sm: 180 } }} />
        ) : (
          <TextField type="month" label="Month" size="small" value={month} onChange={(e) => setMonth(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ width: { xs: '100%', sm: 180 } }} />
        )}

        <Box sx={{ flexGrow: 1 }} />
        <Button
          variant="contained"
          color="success"
          startIcon={exporting ? <CircularProgress size={16} color="inherit" /> : <FileDownloadIcon />}
          onClick={handleExport}
          disabled={exporting || isLoading || isError}
          sx={{ whiteSpace: 'nowrap' }}
        >
          {exporting ? 'Exporting...' : 'Export to Excel'}
        </Button>
      </Stack>

      <Typography sx={{ mb: 1.5, color: 'text.secondary', fontSize: 13 }}>
        <strong>{meta.label}</strong> · {modeLabel} · {range.label} · {trips.length} {trips.length === 1 ? 'trip' : 'trips'} scheduled
      </Typography>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      ) : isError ? (
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center', borderRadius: 3 }}>
          <Typography sx={{ mb: 1.5 }}>Could not load trips for this period.</Typography>
          <Button onClick={() => refetch()}>Try again</Button>
        </Paper>
      ) : (
        <>
          <SummaryCards cards={report.cards} />
          {report.tables.map((t) => (
            <ReportTable key={t.id} table={t} />
          ))}
        </>
      )}
    </Box>
  );
}
