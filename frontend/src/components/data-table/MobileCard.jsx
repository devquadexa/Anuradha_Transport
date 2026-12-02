import { Box, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';

/**
 * Shared mobile list card (used via DataTable's `renderMobileCard`).
 *
 * Neutral surface; colour is reserved for meaning - a thin accent bar on the
 * left edge mirrors the record's state (success / warning / error / info).
 *
 *   accent   - palette key for the left bar; anything else renders it neutral
 *   icon     - node or short string (initials) shown in the leading tile
 *   title    - primary text; subtitle - muted line under it
 *   badge    - node at the top right (status chip)
 *   lines    - [{ icon, content, trailing? }] detail rows; content is a node or string
 *   footer   - node on the bottom left (e.g. "+ Add Location")
 *   actions  - node of IconButtons on the bottom right, rendered as quiet tinted squares
 *   children - extra content below the footer (e.g. an expandable list)
 */
const ACCENT_KEYS = ['success', 'warning', 'error', 'info', 'primary'];

export default function MobileCard({ accent, icon, title, subtitle, badge, lines = [], footer, actions, children }) {
  const hasFooter = footer || actions;
  const accentKey = ACCENT_KEYS.includes(accent) ? accent : null;

  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 3,
        border: '1px solid',
        borderColor: (t) => alpha(t.palette.text.primary, t.palette.mode === 'dark' ? 0.12 : 0.08),
        bgcolor: 'background.paper',
        boxShadow: '0 1px 2px rgba(15,23,42,0.05)',
        px: 1.75,
        py: 1.5,
        '&::before': {
          content: '""',
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          bgcolor: (t) => (accentKey ? t.palette[accentKey].main : alpha(t.palette.text.primary, 0.12)),
        },
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            flexShrink: 0,
            borderRadius: 2.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: 14,
            letterSpacing: 0.3,
            color: 'primary.main',
            bgcolor: (t) => alpha(t.palette.primary.main, t.palette.mode === 'dark' ? 0.2 : 0.09),
            '& svg': { fontSize: 22 },
          }}
        >
          {icon}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.35 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography noWrap sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.4 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {badge && <Box sx={{ flexShrink: 0 }}>{badge}</Box>}
      </Stack>

      {lines.some(Boolean) && (
        <Stack spacing={0.75} sx={{ mt: 1.5 }}>
          {lines
            .filter((l) => l && l.content)
            .map((l, i) => (
              <Stack key={i} direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                <Box sx={{ display: 'flex', color: 'text.disabled', '& svg': { fontSize: 17 } }}>{l.icon}</Box>
                {typeof l.content === 'string' ? (
                  <Typography noWrap sx={{ flex: 1, minWidth: 0, fontSize: 13.5, color: 'text.primary' }}>
                    {l.content}
                  </Typography>
                ) : (
                  <Box sx={{ flex: 1, minWidth: 0 }}>{l.content}</Box>
                )}
                {l.trailing}
              </Stack>
            ))}
        </Stack>
      )}

      {hasFooter && (
        <Stack
          direction="row"
          sx={{ mt: 1.5, pt: 1.25, borderTop: 1, borderColor: 'divider', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
        >
          <Box sx={{ minWidth: 0 }}>{footer}</Box>
          <Box
            sx={{
              display: 'flex',
              ml: 'auto',
              '& .MuiStack-root': { gap: 0.75 },
              '& .MuiStack-root > *': { margin: '0 !important' },
              '& .MuiIconButton-root': {
                width: 34,
                height: 34,
                borderRadius: 2,
                color: 'text.secondary',
                bgcolor: (t) => alpha(t.palette.text.primary, t.palette.mode === 'dark' ? 0.08 : 0.04),
                '&:hover': { bgcolor: (t) => alpha(t.palette.text.primary, 0.1) },
                '&.MuiIconButton-colorError': { color: 'error.main', bgcolor: (t) => alpha(t.palette.error.main, 0.08) },
                '&.MuiIconButton-colorSuccess': { color: 'success.main', bgcolor: (t) => alpha(t.palette.success.main, 0.1) },
              },
            }}
          >
            {actions}
          </Box>
        </Stack>
      )}
      {children}
    </Box>
  );
}
