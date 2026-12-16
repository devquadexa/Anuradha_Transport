import { MenuItem, TextField } from '@mui/material';
import { useActiveVehicles } from '../hooks/useVehicles';

const money = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 2 });

function describe(v) {
  const parts = [v.plateNumber, [v.vehicleType, v.size].filter(Boolean).join(' ')].filter(Boolean);
  // costPerKm is omitted by the API for users without fleet access.
  const cost = v.costPerKm != null ? ` · LKR ${money.format(v.costPerKm)}/km` : '';
  return `${parts.join(' — ')}${cost}`;
}

/**
 * Dropdown of active vehicles for the trip forms.
 *   current - the trip's saved vehicle (id, plateNumber...). Kept selectable
 *             even if it is no longer active so editing a trip never blanks it.
 */
export default function VehicleSelect({ value, onChange, current = null, error, helperText, label = 'Vehicle', ...rest }) {
  const { data: vehicles = [], isLoading } = useActiveVehicles();

  const options = [...vehicles];
  if (current && !options.some((v) => v.id === current.id)) options.unshift(current);

  return (
    <TextField
      select
      fullWidth
      size="small"
      label={label}
      value={options.some((v) => v.id === value) ? value : ''}
      onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      error={error}
      helperText={helperText ?? (isLoading ? 'Loading vehicles…' : undefined)}
      {...rest}
    >
      <MenuItem value="">
        <em>No vehicle selected</em>
      </MenuItem>
      {options.map((v) => (
        <MenuItem key={v.id} value={v.id}>
          {describe(v)}
        </MenuItem>
      ))}
    </TextField>
  );
}
