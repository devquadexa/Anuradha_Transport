import { MenuItem, Select } from '@mui/material';

export const KM_PER_MILE = 1.609344;

/** Rates are always stored per km; these convert to and from what the user is looking at. */
export const rateFromPerKm = (perKm, unit) => (unit === 'mile' ? perKm * KM_PER_MILE : perKm);
export const rateToPerKm = (rate, unit) => (unit === 'mile' ? rate / KM_PER_MILE : rate);

const round2 = (n) => Math.round(n * 100) / 100;
export const roundRate = (n) => round2(n);

/** Inline "/ km | / mile" picker used as the end adornment of a cost-rate field. */
export default function RateUnitSelect({ value, onChange, disabled = false }) {
  return (
    <Select
      variant="standard"
      disableUnderline
      size="small"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      inputProps={{ 'aria-label': 'Distance unit' }}
      sx={{ fontSize: 'inherit', color: 'text.secondary', '& .MuiSelect-select': { py: 0, pr: '20px !important' } }}
    >
      <MenuItem value="km">/ km</MenuItem>
      <MenuItem value="mile">/ mile</MenuItem>
    </Select>
  );
}
