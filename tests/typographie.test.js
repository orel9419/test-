import { describe, it, expect } from 'vitest';
import { soignerProps, typographie } from '../src/ui/typo/typographie.js';
import { combien, mot, voixEnClair } from '../src/engine/accord.js';

const F = '\u202f', I = '\u00a0';

describe('Typographie française à l\'affichage', () => {
  it('garde ensemble les signes et le mot qu\'ils accompagnent', () => {
    expect(typographie('Que faire ? « Tenir » ; ou céder !')).toBe(`Que faire${F}? «${I}Tenir${I}»${F}; ou céder${F}!`);
    expect(typographie('Le premier : « A ».')).toBe(`Le premier${I}: «${I}A${I}».`);
  });

  it('ne coupe plus les milliers ni un nombre et son unité', () => {
    expect(typographie('Pensions au-dessus de 1 700 € brut')).toBe(`Pensions au-dessus de 1${F}700${I}€ brut`);
    expect(typographie('environ 12 500 000 personnes')).toBe(`environ 12${F}500${F}000 personnes`);
    expect(typographie('un gain de 3 Md€ et 2 points')).toBe(`un gain de 3${I}Md€ et 2${I}points`);
    expect(typographie(' Md€ par an')).toBe(`${I}Md€ par an`);
  });

  it('laisse les années, les listes de nombres et le reste tranquilles', () => {
    for (const t of ['T4 2050', 'de 2027 à 2032', 'en 2027 300 communes', 'tour 1 sur 49', 'Le ministère de la Santé', '10:30', 'a:b', '']) {
      expect(typographie(t).replace(/[\u00a0\u202f]/g, ' ')).toBe(t);
    }
    expect(typographie('en 2027 300 communes')).toBe('en 2027 300 communes');
    expect(typographie('T4 2050')).toBe('T4 2050');
    expect(typographie('3 moisissures')).toBe('3 moisissures');
  });

  it('ne copie les propriétés que si un texte change', () => {
    const sans = { className: 'a', children: ['Bonjour', 3] };
    expect(soignerProps('p', sans)).toBe(sans);
    const avec = { title: '5 %', children: ['Taux : ', 5, ' %'] };
    expect(soignerProps('p', avec)).toEqual({ title: `5${I}%`, children: [`Taux${I}: `, 5, `${I}%`] });
    expect(avec.children[0]).toBe('Taux : ');
    expect(soignerProps('code', avec)).toBe(avec);
  });
});

describe('Accord en nombre', () => {
  it('met au pluriel à partir de deux', () => {
    expect(combien(0, 'point')).toBe('0 point');
    expect(combien(1, 'trimestre')).toBe('1 trimestre');
    expect(mot(1.9, 'million')).toBe('million');
    expect(combien(2, 'texte adopté', 'textes adoptés')).toBe('2 textes adoptés');
    expect(voixEnClair({ pour: 318, contre: 224, abstention: 53 })).toBe('318 pour, 224 contre, 53 abstentions');
    expect(voixEnClair({ pour: 300, contre: 276, abstention: 1 })).toBe('300 pour, 276 contre, 1 abstention');
    expect(voixEnClair({ pour: 255, contre: 180, abstention: 0 })).toBe('255 pour, 180 contre');
    expect(mot(-3, 'point')).toBe('points');
  });
});
