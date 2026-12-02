import { Box, Stack, Typography, Breadcrumbs, Link as MuiLink } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router-dom';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';

/**
 * Consistent page header used across every module: a soft-tinted icon tile,
 * title, one-line description, optional breadcrumb trail, and an actions slot
 * (buttons) on the right. Deliberately flat - the brand blue is reserved for
 * the icon tile and the primary action so list content stays the focus.
 *
 * On narrow screens the actions wrap beneath the title instead of squeezing it.
 */
export default function PageHeader({ title, description, breadcrumbs = [], actions = null, icon = null }) {
  return (
    <Box sx={{ mb: { xs: 2, sm: 3 } }}>
      {breadcrumbs.length > 0 && (
        <Breadcrumbs separator={<NavigateNextIcon fontSize="small" />} sx={{ mb: 1.5, fontSize: 13 }}>
          {breadcrumbs.map((bc) =>
            bc.path ? (
              <MuiLink
                key={bc.label}
                component={RouterLink}
                to={bc.path}
                underline="hover"
                color="text.secondary"
                sx={{ fontSize: 13 }}
              >
                {bc.label}
              </MuiLink>
            ) : (
              <Typography key={bc.label} sx={{ color: 'text.primary', fontSize: 13, fontWeight: 600 }}>
                {bc.label}
              </Typography>
            )
          )}
        </Breadcrumbs>
      )}

      <Stack
        direction="row"
        sx={{
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 2,
          rowGap: 1.5,
          pb: { xs: 1.5, sm: 2 },
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Stack direction="row" spacing={{ xs: 1.5, sm: 2 }} sx={{ alignItems: 'center', flex: '1 1 240px', minWidth: 0 }}>
          {icon && (
            <Box
              sx={{
                width: { xs: 40, sm: 46 },
                height: { xs: 40, sm: 46 },
                flexShrink: 0,
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'primary.main',
                bgcolor: (t) => alpha(t.palette.primary.main, t.palette.mode === 'dark' ? 0.18 : 0.1),
              }}
            >
              {icon}
            </Box>
          )}
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h5"
              component="h1"
              sx={{ fontWeight: 700, letterSpacing: -0.3, lineHeight: 1.25, fontSize: { xs: '1.15rem', sm: '1.4rem' } }}
            >
              {title}
            </Typography>
            {description && (
              <Typography
                variant="body2"
                sx={{
                  mt: 0.25,
                  color: 'text.secondary',
                  fontSize: { xs: '0.78rem', sm: '0.875rem' },
                  display: '-webkit-box',
                  WebkitLineClamp: { xs: 2, sm: 'unset' },
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {description}
              </Typography>
            )}
          </Box>
        </Stack>
        {actions && (
          <Box sx={{ flexShrink: 0, '& .MuiButton-root': { whiteSpace: 'nowrap' } }}>
            {actions}
          </Box>
        )}
      </Stack>
    </Box>
  );
}
