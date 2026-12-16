import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import Joi from 'joi';
import {
  Alert,
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  Grid,
  InputAdornment,
  MenuItem,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import DialogHeader from '../../../components/feedback/DialogHeader';
import { useVehicleTypes } from '../hooks/useVehicles';
import { useActiveVehicleSizes } from '../../settings/hooks/useVehicleSizes';
import RateUnitSelect, { rateFromPerKm } from '../../settings/components/RateUnitSelect';
import { useAuth } from '../../../context/AuthContext';

const vehicleSchema = Joi.object({
  plateNumber: Joi.string().trim().min(1).max(30).required().messages({ 'string.empty': 'Plate number is required' }),
  vehicleType: Joi.string().trim().min(1).max(50).required().messages({ 'string.empty': 'Vehicle type is required' }),
  vehicleSizeId: Joi.number().integer().positive().required().messages({
    'number.base': 'Select a vehicle size',
    'any.required': 'Select a vehicle size',
  }),
  capacityKg: Joi.number().min(0).allow('', null).messages({ 'number.base': 'Capacity must be a number' }),
  status: Joi.string().valid('active', 'inactive', 'maintenance').required(),
  notes: Joi.string().trim().max(2000).allow(''),
});

const DEFAULTS = { plateNumber: '', vehicleType: '', vehicleSizeId: '', capacityKg: '', status: 'active', notes: '' };

const money = new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', minimumFractionDigits: 2 });

export default function VehicleFormDialog({ open, vehicle = null, submitting = false, onSubmit, onClose }) {
  const isEdit = !!vehicle;
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { hasPermission } = useAuth();
  const { data: typeOptions = [] } = useVehicleTypes();
  const { data: sizes = [] } = useActiveVehicleSizes();
  const [formError, setFormError] = useState('');

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({ resolver: joiResolver(vehicleSchema, { abortEarly: false }), defaultValues: DEFAULTS });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    reset(
      vehicle
        ? {
            plateNumber: vehicle.plateNumber || '',
            vehicleType: vehicle.vehicleType || '',
            vehicleSizeId: vehicle.vehicleSizeId || '',
            capacityKg: vehicle.capacityKg ?? '',
            status: vehicle.status || 'active',
            notes: vehicle.notes || '',
          }
        : DEFAULTS
    );
  }, [open, vehicle, reset]);

  // Keep a vehicle's current size selectable even if the size is now inactive.
  const options = [...sizes];
  if (vehicle?.vehicleSizeId && !options.some((s) => s.id === vehicle.vehicleSizeId)) {
    options.unshift({ id: vehicle.vehicleSizeId, name: vehicle.size, costPerKm: vehicle.costPerKm, inactive: true });
  }
  const selected = options.find((s) => s.id === watch('vehicleSizeId'));
  // Display only: the rate is stored per km and can be viewed per mile.
  const [rateUnit, setRateUnit] = useState('km');
  const noSizesDefined = sizes.length === 0;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogHeader
        icon={<LocalShippingIcon />}
        title={isEdit ? 'Edit Vehicle' : 'New Vehicle'}
        subtitle={isEdit ? 'Update the vehicle details below' : 'Add a vehicle and pick its size'}
        onClose={onClose}
      />

      <DialogContent sx={{ px: 3, py: 3 }}>
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Controller
              name="plateNumber"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Plate Number"
                  size="small"
                  fullWidth
                  placeholder="e.g. WP CAB-1234"
                  error={!!errors.plateNumber}
                  helperText={errors.plateNumber?.message}
                />
              )}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Controller
              name="vehicleType"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  freeSolo
                  options={typeOptions}
                  value={field.value}
                  onChange={(_, v) => field.onChange(v || '')}
                  onInputChange={(_, v) => field.onChange(v)}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Vehicle Type"
                      size="small"
                      placeholder="e.g. Lorry"
                      error={!!errors.vehicleType}
                      helperText={errors.vehicleType?.message || 'Pick one or type a new type'}
                    />
                  )}
                />
              )}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Controller
              name="vehicleSizeId"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  label="Vehicle Size"
                  size="small"
                  fullWidth
                  value={options.some((s) => s.id === field.value) ? field.value : ''}
                  onChange={(e) => field.onChange(e.target.value === '' ? '' : Number(e.target.value))}
                  error={!!errors.vehicleSizeId}
                  helperText={errors.vehicleSizeId?.message}
                  disabled={noSizesDefined && !options.length}
                >
                  {options.map((s) => (
                    <MenuItem key={s.id} value={s.id}>
                      {s.name}
                      {s.inactive ? ' (inactive)' : ''}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label={rateUnit === 'mile' ? 'Cost per mile' : 'Cost per km'}
              size="small"
              fullWidth
              value={selected ? money.format(rateFromPerKm(Number(selected.costPerKm ?? 0), rateUnit)) : ''}
              placeholder="Set by the size"
              slotProps={{ input: { readOnly: true, endAdornment: <InputAdornment position="end"><RateUnitSelect value={rateUnit} onChange={setRateUnit} /></InputAdornment> } }}
              helperText="Comes from the selected size"
            />
          </Grid>

          {noSizesDefined && (
            <Grid size={{ xs: 12 }}>
              <Alert
                severity="info"
                action={
                  hasPermission('vehicles:create') && (
                    <Button color="inherit" size="small" component={RouterLink} to="/settings" onClick={onClose}>
                      Open Settings
                    </Button>
                  )
                }
              >
                No vehicle sizes are defined yet. Add them under Settings → Vehicle Sizes first.
              </Alert>
            </Grid>
          )}

          <Grid size={{ xs: 12, sm: 6 }}>
            <Controller
              name="capacityKg"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Capacity (optional)"
                  size="small"
                  fullWidth
                  type="number"
                  slotProps={{
                    input: { endAdornment: <InputAdornment position="end">kg</InputAdornment> },
                    htmlInput: { min: 0, step: '0.01', inputMode: 'decimal' },
                  }}
                  error={!!errors.capacityKg}
                  helperText={errors.capacityKg?.message}
                />
              )}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label="Status" size="small" fullWidth>
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="inactive">Inactive</MenuItem>
                  <MenuItem value="maintenance">Maintenance</MenuItem>
                </TextField>
              )}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Controller
              name="notes"
              control={control}
              render={({ field }) => <TextField {...field} label="Notes" size="small" fullWidth multiline minRows={2} />}
            />
          </Grid>
        </Grid>
      </DialogContent>

      <Divider />
      {formError && (
        <Typography variant="body2" role="alert" sx={{ px: 3, pt: 1.5, color: 'error.main' }}>
          {formError}
        </Typography>
      )}
      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button onClick={onClose} disabled={submitting} variant="outlined" fullWidth={isMobile}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit(
            (values) => {
              setFormError('');
              onSubmit({
                plateNumber: values.plateNumber.trim(),
                vehicleType: values.vehicleType.trim(),
                vehicleSizeId: Number(values.vehicleSizeId),
                capacityKg: values.capacityKg === '' || values.capacityKg == null ? null : Number(values.capacityKg),
                status: values.status,
                notes: values.notes?.trim() || null,
              });
            },
            (validationErrors) => {
              setFormError(Object.values(validationErrors)[0]?.message || 'Please fix the highlighted fields.');
            }
          )}
          variant="contained"
          disabled={submitting}
          fullWidth={isMobile}
        >
          {submitting ? 'Saving...' : isEdit ? 'Update Vehicle' : 'Create Vehicle'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
