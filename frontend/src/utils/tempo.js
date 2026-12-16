/**
 * Formats elapsed wait time since `dataIso` in Portuguese (e.g. `5 min`, `2 h 15 min`).
 *
 * @param {string} dataIso
 * @returns {string}
 */
export function formatarTempoEspera(dataIso) {
  if (!dataIso) return '—';
  const diffMs = Math.max(0, Date.now() - new Date(dataIso).getTime());
  const totalMin = Math.floor(diffMs / 60000);

  if (totalMin < 1) return 'agora';
  if (totalMin < 60) return `${totalMin} min`;

  const horas = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (horas < 24) {
    return mins > 0 ? `${horas} h ${mins} min` : `${horas} h`;
  }

  const dias = Math.floor(horas / 24);
  return `${dias} d`;
}

