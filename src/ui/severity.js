/**
 * Updates the active severity card.
 *
 * @param {Document} root
 * @param {{ severity: string }} state
 * @param {'S1' | 'S2' | 'S3' | 'S4'} severity
 */
export function applySeverity(root, state, severity) {
  state.severity = severity;

  root.querySelectorAll('.sev-card').forEach((card) => {
    card.classList.toggle('active', card.classList.contains(severity.toLowerCase()));
  });
}
