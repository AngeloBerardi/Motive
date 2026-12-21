// Invio email facoltativo: si attiva da solo quando esistono RESEND_API_KEY e MITTENTE.
export const postaAttiva = env => !!(env.RESEND_API_KEY && env.MITTENTE);
export async function invia(env, a, oggetto, testo) {
  if (!postaAttiva(env)) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: env.MITTENTE, to: [a], subject: oggetto, text: testo }) });
    return r.ok;
  } catch { return false; }
}
