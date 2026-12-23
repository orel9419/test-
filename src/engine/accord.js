/**
 * Accord en nombre. En français, le pluriel commence à deux : « 0 point »,
 * « 1,5 point », « 2 points ».
 */
export const estPluriel = (n) => Math.abs(Number(n)) >= 2;

/** Le mot accordé, sans le nombre : mot(3, 'trimestre') → « trimestres ». */
export const mot = (n, singulier, pluriel = `${singulier}s`) => (estPluriel(n) ? pluriel : singulier);

/** Le nombre et le mot accordé : combien(3, 'trimestre') → « 3 trimestres ». */
export const combien = (n, singulier, pluriel) => `${n} ${mot(n, singulier, pluriel)}`;
