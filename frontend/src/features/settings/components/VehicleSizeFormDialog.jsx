import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import Joi from 'joi';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import StraightenIcon from '@mui/icons-material/Straighten';
import DialogHeader from '../../../components/feedback/DialogHeader';
import RateUnitSelect, { rateFromPerKm, rateToPerKm, roundRate } from './RateUnitSelect';

const schema = Joi.object({
  name: Joi.string().trim().min(1).max(50).required().messages({ 'string.empty': 'Size name is required' }),
  costPerKm: Joi.number().min(0).required().messages({
    'number.base': 'Enter the cost per km',
    'number.min': 'Cost cannot be negative',
  }),
  description: Joi.string().trim().max(255).allow(''),
  isActive: Joi.boolean().required(),
});

const DEFAULTS = { name: '', costPerKm: '', description: '', isActive: true };

export default function VehicleSizeFormDialog({ open, size = null, submitting = false, onSubmit, onClose }) {
  const isEdit = !!size;
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [formError, setFormError] = useState('');
  // The rate is typed per km or per mile; it is always saved per km.
  const [unit, setUnit] = useState('km');

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors },
  } = useForm({ resolver: joiResolver(schema, { abortEarly: false }), defaultValues: DEFAULTS });

  useEffect(() => {
    if (!open) return;
    setFormError('');
    setUnit('km');
    reset(
      size
        ? { name: size.name || '', costPerKm: size.costPerKm ?? '', description: size.description || '', isActive: size.isActive ?? true }
        : DEFAULTS
    );
  }, [open, size, reset]);

  const changeUnit = (next) => {
    const current = getValues('costPerKm');
    if (current !== '' && Number.isFinite(Number(current))) {
      setValue('costPerKm', roundRate(rateFromPerKm(rateToPerKm(Number(current), unit), next)));
    }
    setUnit(next);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogHeader
        icon={<StraightenIcon />}
        title={isEdit ? 'Edit Vehicle Size' : 'New Vehicle Size'}
        subtitle="A size and the cost charged per km or mile for it"
        onClose={onClose}
      />

      <DialogContent sx={{ px: 3, py: 3 }}>
        <Stack spacing={2.5}>
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Size name"
                size="small"
                fullWidth
                autoFocus
                placeholder="e.g. 14 ft, 3 ton, Large"
                error={!!errors.name}
                helperText={errors.name?.message}
              />
            )}
          />

          <Controller
            name="costPerKm"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label={unit === 'mile' ? 'Cost per mile' : 'Cost per km'}
                size="small"
                fullWidth
                type="number"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start">LKR</InputAdornment>,
                    endAdornment: (
                      <InputAdornment position="end">
                        <RateUnitSelect value={unit} onChange={changeUnit} />
                      </InputAdornment>
                    ),
                  },
                  htmlInput: { min: 0, step: '0.01', inputMode: 'decimal' },
                }}
                error={!!errors.costPerKm}
                helperText={errors.costPerKm?.message || (unit === 'mile' ? 'Saved per km (1 mile = 1.609 km), rounded to 2 decimals' : isEdit && size?.vehicleCount > 0 ? `Also updates the ${size.vehicleCount} vehicle(s) using this size` : undefined)}
              />
            )}
          />

          <Controller
            name="description"
            control={control}
            render={({ field }) => <TextField {...field} label="Description (optional)" size="small" fullWidth />}
          />

          <Controller
            name="isActive"
            control={control}
            render={({ field }) => (
              <TextField
                select
                label="Status"
                size="small"
                fullWidth
                value={field.value ? 'active' : 'inactive'}
                onChange={(e) => field.onChange(e.target.value === 'active')}
                helperText="Inactive sizes can't be picked for new vehicles"
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </TextField>
            )}
          />
        </Stack>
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
                name: values.name.trim(),
                costPerKm: roundRate(rateToPerKm(Number(values.costPerKm), unit)),
                description: values.description?.trim() || null,
                isActive: values.isActive,
              });
            },
            (validationErrors) => setFormError(Object.values(validationErrors)[0]?.message || 'Please fix the highlighted fields.')
          )}
          variant="contained"
          disabled={submitting}
          fullWidth={isMobile}
        >
          {submitting ? 'Saving...' : isEdit ? 'Update Size' : 'Create Size'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
