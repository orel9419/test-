/**
 * La page d'Histoire en image, à partager (portrait 1080 × 1350) : la même
 * page que dans le jeu, en plus court, sur papier de manuel.
 */
import { IDENTITE } from '../identite.js';
import { couperEnLignes } from './canevas.js';

const PAPIER = '#fdfaf1', ENCRE = '#1b1a17', ENCRE_2 = '#4d483d', BANDEAU = '#1f4e8c';

/** @returns {Promise<string>} image PNG (adresse « data: ») */
export async function imageHistoire(page, { adresse = '' } = {}) {
  const W = 1080, H = 1350, M = 84;
  const titre = '"Spectral Jeu", Georgia, serif', courant = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  // La police du jeu doit être là avant de dessiner ; sinon, la police de repli convient
  try { await Promise.all([document.fonts.load(`700 80px ${titre}`), document.fonts.load(`400 34px ${titre}`)]); } catch { /* police de repli */ }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = PAPIER; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  // Bandeau : la période, comme un numéro de chapitre
  const annees = page.periode.split('-');
  ctx.fillStyle = BANDEAU; ctx.fillRect(0, 0, W, 26);
  ctx.fillRect(M, 26, 190, annees.length > 1 ? 210 : 140);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = `700 66px ${titre}`;
  annees.forEach((a, i) => ctx.fillText(a, M + 95, 112 + i * 84));
  ctx.textAlign = 'left';
  ctx.fillStyle = ENCRE_2; ctx.font = `400 32px ${courant}`;
  ctx.fillText(`Manuel d'histoire, édition ${page.edition}`, M + 226, 100);
  ctx.fillText(page.pays.charAt(0).toUpperCase() + page.pays.slice(1), M + 226, 146);

  // Titre
  ctx.fillStyle = ENCRE; ctx.font = `700 92px ${titre}`;
  let y = 350;
  for (const l of couperEnLignes(ctx, page.titre, W - 2 * M).slice(0, 2)) { ctx.fillText(l, M, y); y += 96; }

  // Récit
  y -= 14; ctx.font = `400 37px ${titre}`; ctx.fillStyle = ENCRE;
  const recit = couperEnLignes(ctx, page.recit, W - 2 * M);
  const place = 9;
  recit.slice(0, place).forEach((l, i) => { ctx.fillText(i === place - 1 && recit.length > place ? `${l.replace(/[ ,;:.]*$/, '')}…` : l, M, y); y += 51; });

  // Ce que l'on retient, ce qui fait débat
  y += 24;
  for (const [nom, texte] of [['Ce que l\'on retient', page.retenu[0]], ['Ce qui fait débat', page.debat[0]]]) {
    ctx.fillStyle = BANDEAU; ctx.font = `700 34px ${titre}`; ctx.fillText(nom, M, y);
    ctx.fillStyle = ENCRE; ctx.font = `400 34px ${courant}`; y += 46;
    for (const l of couperEnLignes(ctx, texte, W - 2 * M).slice(0, 2)) { ctx.fillText(l, M, y); y += 44; }
    y += 24;
  }

  // Pied : la place dans le manuel, puis l'adresse
  ctx.fillStyle = BANDEAU; ctx.fillRect(0, H - 170, W, 170);
  ctx.fillStyle = '#ffffff'; ctx.font = `700 44px ${titre}`;
  ctx.fillText(`Place dans le manuel : ${page.place.nom.charAt(0).toLowerCase()}${page.place.nom.slice(1)}`, M, H - 100);
  ctx.font = `400 30px ${courant}`;
  ctx.fillText(`${IDENTITE.nom}${adresse ? ` · ${adresse.replace(/^https?:\/\//, '').replace(/\/$/, '')}` : ''} · page imaginaire`, M, H - 48);
  return c.toDataURL('image/png');
}
