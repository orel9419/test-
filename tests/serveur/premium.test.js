import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { serveurDEssai } from '../aides/serveur.js';
import { politiquePublicite } from '../../serveur/pages.mjs';
import { MARQUE_JETON } from '../../site/marque.mjs';

const SECRETS = { STRIPE_SECRET_WEBHOOK: 'whsec_essai', CLE_PREMIUM: 'une-longue-chaine-aleatoire-d-essai' };
const SESSION = 'cs_test_a1B2c3D4e5F6g7H8';
const achat = (plus = {}) => ({ type: 'checkout.session.completed', data: { object: { id: SESSION, payment_status: 'paid', payment_intent: 'pi_1', amount_total: 499, currency: 'eur', ...plus } } });

function envoyer(s, evenement, { secret = SECRETS.STRIPE_SECRET_WEBHOOK, t = Math.floor(Date.now() / 1000) } = {}) {
  const corps = JSON.stringify(evenement);
  const signature = createHmac('sha256', secret).update(`${t}.${corps}`).digest('hex');
  return s.demander('POST', '/api/premium/stripe', corps, { Origin: '', 'Sec-Fetch-Site': '', 'Stripe-Signature': `t=${t},v1=${signature}` });
}

describe('version sans publicité', () => {
  it('n\'existe pas tant que les secrets sont absents', async () => {
    expect((await envoyer(serveurDEssai(), achat())).status).toBe(404);
  });

  it('un achat donne un code, qui se vérifie et se réaffiche sans être écrit en base', async () => {
    const s = serveurDEssai(SECRETS);
    const commande = () => s.demander('GET', `/api/premium/commande?session=${SESSION}`).then((r) => r.json());
    expect(await commande()).toEqual({ etat: 'attente' });
    expect((await envoyer(s, achat())).status).toBe(200);
    const { etat, code } = await commande();
    expect(etat).toBe('payee');
    expect((await commande()).code).toBe(code);
    expect(JSON.stringify(s.base.lignes('SELECT * FROM licences'))).not.toContain(code);
    const verifier = (c) => s.demander('POST', '/api/premium/verifier', { code: c }).then((r) => r.json());
    expect(await verifier(code.toLowerCase())).toEqual({ valide: true });
    expect(await verifier('ABCD-EFGH-JKLM-NPQR')).toEqual({ valide: false });
    expect(await verifier('')).toEqual({ valide: false });
  });

  it('un message répété ne compte qu\'une vente ; un remboursement la retire et désactive le code', async () => {
    const s = serveurDEssai(SECRETS);
    await envoyer(s, achat());
    await envoyer(s, achat());
    expect(s.base.lignes('SELECT centimes FROM revenus')).toEqual([{ centimes: 499 }]);
    const { code } = await (await s.demander('GET', `/api/premium/commande?session=${SESSION}`)).json();
    const remboursement = { type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'pi_1', amount_refunded: 499, currency: 'eur' } } };
    await envoyer(s, remboursement);
    await envoyer(s, remboursement);
    expect(s.base.lignes('SELECT centimes FROM revenus')).toEqual([{ centimes: 0 }]);
    expect(await (await s.demander('POST', '/api/premium/verifier', { code })).json()).toEqual({ valide: false });
  });

  it('refuse une signature fausse ou ancienne, et ignore un paiement en attente', async () => {
    const s = serveurDEssai(SECRETS);
    expect((await envoyer(s, achat(), { secret: 'whsec_autre' })).status).toBe(400);
    expect((await envoyer(s, achat(), { t: Math.floor(Date.now() / 1000) - 3600 })).status).toBe(400);
    expect(await (await envoyer(s, achat({ payment_status: 'unpaid' }))).json()).toEqual({ recu: 'ignore' });
    expect(s.base.lignes('SELECT * FROM licences')).toHaveLength(0);
  });
});

describe('pages avec publicité', () => {
  const page = `<html><script nonce="${MARQUE_JETON}" src="a.js"></script><script nonce="${MARQUE_JETON}">1</script></html>`;
  const fichiers = (contenu, type = 'text/html; charset=utf-8') => ({ FICHIERS: { fetch: async () => new Response(contenu, { headers: { 'Content-Type': type, ETag: '"x"' } }) } });

  it('chaque page reçoit un jeton neuf, dans la page et dans la politique de sécurité', async () => {
    const s = serveurDEssai(fichiers(page));
    const jetons = [];
    for (let i = 0; i < 2; i++) {
      const r = await s.demander('GET', '/');
      const html = await r.text();
      const jeton = html.match(/nonce="([^"]+)"/)[1];
      expect(html).not.toContain(MARQUE_JETON);
      expect(html.split(jeton)).toHaveLength(3);
      expect(r.headers.get('Content-Security-Policy')).toBe(politiquePublicite(jeton));
      expect(r.headers.get('ETag')).toBeNull();
      jetons.push(jeton);
    }
    expect(jetons[0]).not.toBe(jetons[1]);
  });

  it('laisse passer sans y toucher une page ordinaire et un fichier', async () => {
    const r = await serveurDEssai(fichiers('<html>simple</html>')).demander('GET', '/');
    expect(r.headers.get('Content-Security-Policy')).toBeNull();
    expect(await (await serveurDEssai(fichiers(MARQUE_JETON, 'text/javascript')).demander('GET', '/a.js')).text()).toBe(MARQUE_JETON);
  });

  it('une adresse inconnue de l\'API répond 404, une méthode imprévue 405', async () => {
    const s = serveurDEssai();
    expect((await s.demander('GET', '/api/rien')).status).toBe(404);
    expect((await s.demander('PATCH', `/api/sauvegardes/${'a'.repeat(64)}`, 'x')).status).toBe(405);
  });
});
