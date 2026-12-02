import { Chip, Stack } from '@mui/material';

/**
 * Horizontally scrolling filter pills - the phone-friendly replacement for a
 * status dropdown. Pair it with a `display: { xs: 'none', sm: 'block' }`
 * select so each breakpoint shows one control.
 *   options: [{ value, label }]   value: current value ('' = all)
 */
export default function FilterChips({ options, value, onChange }) {
  return (
    <Stack
      direction="row"
      sx={{
        display: { xs: 'flex', sm: 'none' },
        gap: 0.75,
        overflowX: 'auto',
        mx: -0.5,
        px: 0.5,
        pb: 0.25,
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
      }}
    >
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <Chip
            key={o.value || 'all'}
            label={o.label}
            clickable
            onClick={() => onChange(o.value)}
            color={selected ? 'primary' : 'default'}
            variant={selected ? 'filled' : 'outlined'}
            sx={{ textTransform: 'capitalize', fontWeight: selected ? 600 : 500, height: 32, flexShrink: 0 }}
          />
        );
      })}
    </Stack>
  );
}
