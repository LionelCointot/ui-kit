import { Follow, STEPS, flightPath, nearestRest, resist, loosen } from './zoom-follow';

describe('suivi du zoom', () => {
  it('CA-75 dans les bornes, la position est celle des doigts ; au-delà, elle résiste sans jamais dépasser sa marge', () => {
    expect(resist(0.4, 2)).toBe(0.4);
    expect(resist(2.5, 2)).toBeGreaterThan(2);
    expect(resist(2.5, 2)).toBeLessThan(2.25);
    expect(resist(-9, 2)).toBeGreaterThan(-0.3);
    expect(resist(-0.2, 2)).toBeLessThan(0);
  });

  it('une position prise hors des bornes se rend telle quelle : la reprendre ne saute pas', () => {
    for (const raw of [-0.3, 0.7, 2.2]) expect(loosen(resist(raw, 2), 2)).toBeCloseTo(raw, 6);
  });

  it('CA-72 au lâcher, le repos le plus proche, vitesse comprise', () => {
    const rests = [0, 0.5, 1];
    expect(nearestRest(rests, 0.3, 0)).toBe(1);
    expect(nearestRest(rests, 0.2, 0)).toBe(0);
    expect(nearestRest(rests, 0.2, 2)).toBe(1);
    expect(nearestRest(rests, 0.6, -5)).toBe(0);
  });

  it('un mouvement régulier est devancé d\'une image ; rien ne l\'est quand il ralentit ou s\'arrête', () => {
    const steady = new Follow(0, 0, 0);
    for (let t = 8; t <= 80; t += 8) steady.pull(0.02, 0, t);
    expect(steady.at(80, 16).q).toBeCloseTo(0.2 + 0.04, 2);
    // Plus aucun point depuis 40 ms : les doigts sont arrêtés.
    expect(steady.at(120, 16).q).toBeCloseTo(0.2, 6);

    const slowing = new Follow(0, 0, 0);
    for (let t = 8; t <= 56; t += 8) slowing.pull(0.02, 0, t);
    for (let t = 64; t <= 96; t += 8) slowing.pull(0.001, 0, t);
    expect(slowing.at(96, 16).q).toBeCloseTo(slowing.raw, 3);
  });

  it('CA-70 arrêtés avant de lâcher, les doigts ne donnent aucune vitesse', () => {
    const follow = new Follow(0, 0, 0);
    for (let t = 8; t <= 80; t += 8) follow.pull(0.02, 0, t);
    expect(follow.speed(80)).toBeCloseTo(2.5, 1);
    expect(follow.speed(300)).toBe(0);
  });

  it('CA-72 la pose part de la vitesse du geste, ne dépasse pas son but et y finit', () => {
    const path = flightPath(0.2, 0, 1);
    expect(path).toHaveLength(STEPS.length);
    expect(path[0]).toBe(0.2);
    expect(path.at(-1)).toBe(1);
    expect(path.every((q, i) => q <= 1 && (i === 0 || q >= path[i - 1]))).toBe(true);
    expect(flightPath(0.2, 3, 1)[2]).toBeGreaterThan(path[2]);
  });
});
