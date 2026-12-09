import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import Joi from 'joi';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import './LoginPage.css';

const REMEMBERED_EMAIL_KEY = 'anuradha_tms_remembered_email';

const loginSchema = Joi.object({
  email: Joi.string().trim().email({ tlds: false }).required().messages({
    'string.empty': 'Email is required',
    'string.email': 'Enter a valid email address',
  }),
  password: Joi.string().min(6).required().messages({
    'string.empty': 'Password is required',
    'string.min': 'Password must be at least 6 characters',
  }),
  remember: Joi.boolean(),
});

function readRememberedEmail() {
  try { return localStorage.getItem(REMEMBERED_EMAIL_KEY) || ''; } catch { return ''; }
}

function persistRememberedEmail(remember, email) {
  try {
    if (remember) localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
    else localStorage.removeItem(REMEMBERED_EMAIL_KEY);
  } catch { /* storage unavailable */ }
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);

  const rememberedEmail = readRememberedEmail();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: joiResolver(loginSchema),
    defaultValues: { email: rememberedEmail, password: '', remember: !!rememberedEmail },
  });

  const onSubmit = async ({ email, password, remember }) => {
    setServerError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      persistRememberedEmail(remember, email);
      const redirectTo = location.state?.from?.pathname || '/';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={S.root} className="lp-root">
      {/* ── Stage: control-tower map ── */}
      <section style={S.stage} className="lp-stage">
        <MapSVG />

        {/* Brand */}
        <div style={S.brand}>
          <div style={S.brandIcon}>
            <TruckIcon />
          </div>
          <div>
            <div style={S.brandName}>Anuradha Transport</div>
            <div style={S.brandSub}>Transport Management System</div>
          </div>
        </div>

        {/* Hero text */}
        <div style={S.heroText} className="lp-hero">
          <p style={S.controlTowerLabel}>Control tower</p>
          <h1 style={S.heroHeading} className="lp-hero-heading">
            Every shipment,<br />
            <em style={S.heroEm}>in full view.</em>
          </h1>
          <div style={S.pillRow}>
            {['Live tracking', 'Fleet control', 'Cargo visibility'].map((f) => (
              <span key={f} style={S.pill}><i style={S.pillDot} />{f}</span>
            ))}
          </div>
        </div>

        <p style={S.copyright} className="lp-copyright">© {new Date().getFullYear()} Anuradha Transport. All rights reserved.</p>
      </section>

      {/* ── Sign-in panel ── */}
      <section style={S.panel} className="lp-panel">
        <div style={S.form}>
          <h2 style={S.formTitle} className="lp-title">Sign in</h2>
          <p style={S.formSub} className="lp-sub">Access your trips, drivers and deliveries.</p>

          {serverError && (
            <div role="alert" style={S.errorBanner}>{serverError}</div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate style={S.fields} className="lp-fields">
            {/* Email */}
            <div>
              <label htmlFor="email" style={S.label}>Work email</label>
              <div style={S.inputWrap}>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  disabled={submitting}
                  className="lp-input"
                  style={{ ...S.input, ...(errors.email ? S.inputErr : {}) }}
                  {...register('email')}
                />
              </div>
              {errors.email && <p style={S.fieldErr}>{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" style={S.label}>Password</label>
              <div style={{ ...S.inputWrap, position: 'relative' }}>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  disabled={submitting}
                  className="lp-input"
                  style={{ ...S.input, paddingRight: 40, ...(errors.password ? S.inputErr : {}) }}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="lp-eye"
                  style={S.eyeBtn}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              {errors.password && <p style={S.fieldErr}>{errors.password.message}</p>}
            </div>

            {/* Remember + forgot */}
            <div style={S.row}>
              <label style={S.checkLabel}>
                <input
                  type="checkbox"
                  style={S.checkbox}
                  {...register('remember')}
                />
                Keep me signed in
              </label>
              <button
                type="button"
                onClick={() => setShowResetHelp((s) => !s)}
                className="lp-forgot"
                style={S.forgotBtn}
              >
                Forgot password?
              </button>
            </div>

            {showResetHelp && (
              <p style={S.resetHelp}>Please contact your system administrator to reset your password.</p>
            )}

            <button type="submit" disabled={submitting} className="lp-submit" style={S.submitBtn}>
              {submitting ? 'Signing in…' : 'Sign in'}
              <ArrowIcon />
            </button>
          </form>

          <p style={S.securityNote} className="lp-note">
            <LockIcon />
            Restricted to authorised personnel. Sessions are monitored.
          </p>
        </div>
      </section>
    </div>
  );
}

/* ── Animated SVG map ── */
function MapSVG() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 900 900"
      preserveAspectRatio="xMidYMid slice"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    >
      <defs>
        <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="#27272A" />
        </pattern>
        <radialGradient id="glow" cx="0.3" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#3B5BDB" stopOpacity="0.22" />
          <stop offset="1" stopColor="#3B5BDB" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="900" height="900" fill="url(#dots)" />
      <rect width="900" height="900" fill="url(#glow)" />
      <g fill="none" stroke="#5B7FD1" strokeWidth="1.4" strokeDasharray="2 7" strokeLinecap="round" opacity="0.8">
        <path d="M80 620 Q 330 260 620 430 T 880 240" />
        <path d="M-20 790 Q 260 560 520 700 T 920 600" />
        <path d="M160 -20 Q 420 180 380 420 T 700 920" />
      </g>
      <g fill="#F4F4F5">
        <circle cx="80" cy="620" r="4" />
        <circle cx="620" cy="430" r="4" />
        <circle cx="880" cy="240" r="4" />
        <circle cx="520" cy="700" r="4" />
        <circle cx="380" cy="420" r="4" />
      </g>
      <g fill="none" stroke="#5B7FD1" strokeWidth="1" opacity="0.6">
        <circle cx="620" cy="430" r="14" />
        <circle cx="380" cy="420" r="14" />
      </g>
      <g fill="#71717A" fontFamily="Instrument Sans, sans-serif" fontSize="12" fontWeight="600" letterSpacing="1.5">
        <text x="92" y="606">CMB</text>
        <text x="632" y="418">DXB</text>
        <text x="892" y="228">SIN</text>
        <text x="532" y="688">RTM</text>
        <text x="392" y="408">LHR</text>
      </g>
      <circle r="6" fill="#7DA2E8">
        <animateMotion dur="11s" repeatCount="indefinite" path="M80 620 Q 330 260 620 430 T 880 240" />
      </circle>
    </svg>
  );
}

/* ── Icons ── */
function TruckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h11v10H3z" />
      <path d="M14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.477 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" /><path d="M13 6l6 6-6 6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#71717A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

/* ── Styles ── */
const FONT = "'Instrument Sans', system-ui, sans-serif";
const SERIF = "'Instrument Serif', Georgia, serif";
const ACCENT = '#1E3A8A';

const S = {
  root: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1.2fr) minmax(320px,1fr)',
    minHeight: '100vh',
    background: '#0A0A0B',
    color: '#F4F4F5',
    fontFamily: FONT,
    WebkitFontSmoothing: 'antialiased',
    // Mobile: single column
    ['@media(max-width:768px)']: { gridTemplateColumns: '1fr' },
  },
  stage: {
    position: 'relative',
    overflow: 'hidden',
    padding: '52px 72px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '50vh',
  },
  brand: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    zIndex: 1,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 4,
    background: '#1E3A8A',
    border: '1px solid #3B5BDB',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontWeight: 700,
    fontSize: 15,
    letterSpacing: '2.4px',
    textTransform: 'uppercase',
  },
  brandSub: {
    fontSize: 12,
    color: '#A1A1AA',
    letterSpacing: '0.4px',
    marginTop: 2,
  },
  heroText: {
    position: 'relative',
    maxWidth: 620,
    zIndex: 1,
  },
  controlTowerLabel: {
    margin: '0 0 20px',
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: '2px',
    textTransform: 'uppercase',
    color: '#7DA2E8',
  },
  heroHeading: {
    margin: '0 0 36px',
    fontFamily: SERIF,
    fontWeight: 400,
    fontSize: 'clamp(52px, 7vw, 104px)',
    lineHeight: 0.98,
    letterSpacing: '-2px',
  },
  heroEm: {
    fontStyle: 'italic',
    color: '#7DA2E8',
  },
  pillRow: {
    display: 'flex',
    gap: 28,
    flexWrap: 'wrap',
    fontSize: 15,
    fontWeight: 500,
    color: '#D4D4D8',
  },
  pill: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: '#7DA2E8',
    display: 'inline-block',
    flexShrink: 0,
  },
  copyright: {
    position: 'relative',
    fontSize: 13,
    color: '#71717A',
    zIndex: 1,
  },
  panel: {
    background: '#111113',
    borderLeft: '1px solid #1F1F23',
    padding: '64px 80px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  form: {
    width: '100%',
    maxWidth: 460,
    margin: '0 auto',
  },
  formTitle: {
    margin: '0 0 12px',
    fontSize: 42,
    fontWeight: 600,
    letterSpacing: '-0.8px',
  },
  formSub: {
    margin: '0 0 48px',
    fontSize: 17,
    lineHeight: 1.55,
    color: '#A1A1AA',
  },
  errorBanner: {
    marginBottom: 24,
    padding: '10px 14px',
    borderRadius: 4,
    border: '1px solid #7f1d1d',
    background: '#450a0a',
    fontSize: 14,
    color: '#fca5a5',
  },
  fields: {
    display: 'flex',
    flexDirection: 'column',
    gap: 30,
  },
  label: {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: '1.6px',
    textTransform: 'uppercase',
    color: '#A1A1AA',
    marginBottom: 6,
  },
  inputWrap: {},
  input: {
    display: 'block',
    width: '100%',
    boxSizing: 'border-box',
    background: 'transparent',
    border: 0,
    borderBottom: '1px solid #3F3F46',
    borderRadius: 0,
    padding: '14px 0',
    color: '#F4F4F5',
    fontFamily: FONT,
    fontSize: 18,
    fontWeight: 500,
    outline: 'none',
  },
  inputErr: {
    borderBottomColor: '#ef4444',
  },
  fieldErr: {
    marginTop: 6,
    fontSize: 13,
    color: '#f87171',
  },
  eyeBtn: {
    position: 'absolute',
    right: 0,
    top: '50%',
    transform: 'translateY(-50%)',
    width: 36,
    height: 36,
    border: 0,
    background: 'transparent',
    color: '#A1A1AA',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -8,
  },
  checkLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    fontSize: 14,
    fontWeight: 500,
    color: '#D4D4D8',
    cursor: 'pointer',
  },
  checkbox: {
    width: 16,
    height: 16,
    margin: 0,
    accentColor: ACCENT,
  },
  forgotBtn: {
    color: '#F4F4F5',
    fontSize: 14,
    fontWeight: 500,
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    textDecoration: 'underline',
    textUnderlineOffset: 4,
    textDecorationColor: '#52525B',
    fontFamily: FONT,
  },
  resetHelp: {
    margin: 0,
    padding: '10px 14px',
    borderRadius: 4,
    border: '1px solid #27272A',
    background: '#18181B',
    fontSize: 13,
    color: '#A1A1AA',
  },
  submitBtn: {
    width: '100%',
    height: 64,
    border: '1px solid #4C6FD6',
    borderRadius: 4,
    background: ACCENT,
    color: '#fff',
    fontFamily: FONT,
    fontSize: 16,
    fontWeight: 600,
    letterSpacing: '0.2px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 22px',
    boxSizing: 'border-box',
  },
  securityNote: {
    margin: '40px 0 0',
    display: 'flex',
    gap: 10,
    alignItems: 'center',
    fontSize: 13,
    color: '#71717A',
  },
};
