/**
 * The certificate's colors (owner's request 2026-11-15: a classic certificate of completion). Like a printed page it keeps
 * its own look in light and dark mode, and the app card, the PDF and the drawn seal and corners all use these, so they match.
 * Ink on paper 16:1, inkSoft 7:1, violet 5.6:1, so every line reads as body text.
 */
export const CertificateSwatches = {
  paper: '#FFFFFF',
  ink: '#111827',
  inkSoft: '#4B5563',
  violet: '#6A47EA',
  violetLight: '#7957F5',
  indigo: '#536DFE',
  deep: '#2E2384',
  amber: '#F5B71F',
  rule: '#D9D3F5',
} as const;

/**
 * The AI Expert certificate (the whole journey, Talino's highest): a night-indigo document with gold, so it never looks like a
 * course certificate. Fixed in light and dark mode, like the paper certificate.
 */
export const MasteryCertificateSwatches = {
  night: '#1B1550',
  nightDeep: '#0D0A2E',
  violet: '#7957F5',
  indigo: '#536DFE',
  gold: '#E9B949',
  goldLight: '#F8DC8E',
  goldDeep: '#A97A1F',
  ivory: '#FFF8E8',
  ivorySoft: '#CFC7EA',
} as const;
