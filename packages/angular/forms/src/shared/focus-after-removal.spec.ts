import { describe, expect, it } from 'vitest';
import { neighbourAfterRemoval } from './focus-after-removal';

function setup(count: number) {
  const rows = Array.from({ length: count }, () => {
    const row = document.createElement('li');
    row.append(document.createElement('button'));
    return row;
  });
  return { rows, buttons: rows.map((row) => row.querySelector('button')!) };
}

describe('neighbourAfterRemoval', () => {
  it('le suivant, en ignorant les sortants et la ligne retirée', () => {
    const { rows, buttons } = setup(3);
    rows[1].classList.add('lc-leave');
    expect(neighbourAfterRemoval(rows[0], 0, buttons)).toBe(buttons[2]);
  });

  it('dernier retiré : le précédent', () => {
    const { rows, buttons } = setup(3);
    expect(neighbourAfterRemoval(rows[2], 2, buttons)).toBe(buttons[1]);
  });

  it('plus aucun voisin : undefined', () => {
    const { rows, buttons } = setup(2);
    rows[1].setAttribute('data-leaving', '');
    expect(neighbourAfterRemoval(rows[0], 0, buttons)).toBeUndefined();
  });
});
