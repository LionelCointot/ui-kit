import { PHOTO_WHOLE_MAX, photograph, pinFixed, showPhoto, PAGE_FILL } from './page-photo';

// Ce qui se teste sans mise en page (jsdom) : ce que la photo garde et où elle le pose ; le rendu réel est dans tools/qa/page-transitions-browser.mjs.
describe('photo d\'une page', () => {
  let host: HTMLElement;
  let page: HTMLElement;
  const rect = (left: number, top: number, width: number, height: number) => new DOMRect(left, top, width, height);
  const measure = (element: Element, box: DOMRect) => vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(box);

  beforeEach(() => {
    host = document.body.appendChild(document.createElement('main'));
    page = host.appendChild(document.createElement('section'));
  });
  afterEach(() => {
    host.remove();
    vi.restoreAllMocks();
    delete (Element.prototype as { getAnimations?: unknown }).getAnimations;
  });

  const shoot = () => photograph([page], rect(100, -500, 800, 3000));

  it('couvre la part visible de la zone, la page à sa place et à sa taille, sur un fond plein', () => {
    measure(page, rect(200, -500, 600, 3000));
    const { copy, inner } = showPhoto(host, shoot(), 3);
    expect([copy.style.position, copy.style.top, copy.style.height, copy.style.overflow]).toEqual(['fixed', '0px', `${innerHeight}px`, 'clip']);
    expect([copy.hasAttribute('inert'), copy.getAttribute('aria-hidden'), copy.style.zIndex]).toEqual([true, 'true', '3']);
    expect([inner.style.background, inner.style.blockSize]).toEqual([PAGE_FILL, '100%']);
    const clone = inner.firstElementChild as HTMLElement;
    expect([clone.style.position, clone.style.left, clone.style.top, clone.style.width, clone.style.height, clone.style.boxSizing]).toEqual(['absolute', '100px', '-500px', '600px', '3000px', 'border-box']);
  });

  it('garde la mise en page que le parent donnait à la page, que la copie n\'a plus (CA-8)', () => {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = 'main > section { display: flex; flex-direction: column; }';
    const clone = showPhoto(host, shoot(), 1).copy.querySelector('section')!;
    expect([clone.style.display, clone.style.flexDirection]).toEqual(['flex', 'column']);
    style.remove();
  });

  it('garde défilement, liste choisie, champ, case et état indéterminé, sans décocher les radios de la page (CA-9)', () => {
    page.innerHTML = '<div id="d"></div><select><option>a</option><option>b</option></select><input type="text"><input type="checkbox"><input type="radio" name="r" checked><textarea></textarea>';
    const [box, select, text, check, radio, area] = [...page.children] as [HTMLElement, HTMLSelectElement, HTMLInputElement, HTMLInputElement, HTMLInputElement, HTMLTextAreaElement];
    box.scrollTop = 40;
    select.selectedIndex = 1;
    text.value = 'saisi';
    check.indeterminate = true;
    area.value = 'long';
    const photo = shoot();
    const { copy } = showPhoto(host, photo, 1);
    expect(copy.querySelector('div > section > div')!.scrollTop).toBe(40);
    expect(copy.querySelector('select')!.selectedIndex).toBe(1);
    expect([copy.querySelector<HTMLInputElement>('input[type="text"]')!.value, copy.querySelector('textarea')!.value]).toEqual(['saisi', 'long']);
    expect(copy.querySelector<HTMLInputElement>('input[type="checkbox"]')!.indeterminate).toBe(true);
    expect([copy.querySelector<HTMLInputElement>('input[type="radio"]')!.checked, radio.checked]).toEqual([true, true]);
    expect(copy.querySelectorAll('[id], [name]').length).toBe(0);
  });

  it('élément fixed ou sticky : posé à la place qu\'il avait à l\'écran (CA-11)', () => {
    page.innerHTML = '<button style="position: fixed">+</button><header style="position: sticky">t</header>';
    measure(page, rect(100, -500, 800, 3000));
    measure(page.querySelector('button')!, rect(700, 600, 120, 40));
    measure(page.querySelector('header')!, rect(100, 0, 800, 30));
    const { copy } = showPhoto(host, shoot(), 1);
    const button = copy.querySelector('button')!;
    expect([button.style.position, button.style.left, button.style.top, button.style.width, button.style.height]).toEqual(['absolute', '600px', '600px', '120px', '40px']);
    const header = copy.querySelector('header')!;
    expect([header.style.position, header.style.top]).toEqual(['relative', '0px']);
  });

  it('mot de passe : ni copié ni retenu, autant de puces que de caractères', () => {
    page.innerHTML = '<input type="password" value="secret">';
    const input = showPhoto(host, shoot(), 1).copy.querySelector('input')!;
    expect([input.value, input.getAttribute('value')]).toEqual(['••••••', null]);
  });

  it('iframe : la copie ne charge rien', () => {
    page.innerHTML = '<iframe src="about:blank" srcdoc="<p>x</p>"></iframe>';
    const frame = showPhoto(host, shoot(), 1).copy.querySelector('iframe')!;
    expect([frame.hasAttribute('src'), frame.hasAttribute('srcdoc')]).toEqual([false, false]);
  });

  it('pinFixed : un fixed est pris dans la page à sa place, et suit un défilement remis pendant le mouvement', () => {
    page.innerHTML = '<button style="position: fixed">+</button>';
    const button = page.querySelector('button')!;
    measure(button, rect(700, 600, 120, 40));
    const set = (element: HTMLElement, name: string, value: string) => element.style.setProperty(name, value);
    const stop = pinFixed([page], set);
    expect([button.style.position, button.style.left, button.style.top]).toEqual(['absolute', '0px', '0px']);
    const scroll = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(50);
    window.dispatchEvent(new Event('scroll'));
    expect(button.style.top).toBe('50px');
    stop();
    scroll.mockReturnValue(80);
    window.dispatchEvent(new Event('scroll'));
    expect(button.style.top).toBe('50px');
  });

  it('ce qui bougeait garde son état affiché', () => {
    page.innerHTML = '<p style="opacity: 0.4">x</p>';
    const target = page.firstElementChild;
    (Element.prototype as { getAnimations?: unknown }).getAnimations = () => [{ effect: { target } }];
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => (element === target ? ({ position: 'static', getPropertyValue: (name: string) => (name === 'opacity' ? '0.7' : '') } as CSSStyleDeclaration) : real(element)));
    expect(showPhoto(host, shoot(), 1).copy.querySelector('p')!.style.opacity).toBe('0.7');
  });

  it.each([[10, 2], [PHOTO_WHOLE_MAX + 1, 1]])('page de %i éléments et plus : sous l\'écran, une grande page n\'est pas copiée (le coût), une petite l\'est entière', (filler, kept) => {
    page.innerHTML = `<p>vu</p><p>sous l'écran</p>${'<i></i>'.repeat(filler)}`;
    const [seen, below] = page.querySelectorAll('p');
    measure(seen, rect(0, 10, 100, 20));
    measure(below, rect(0, innerHeight + 10, 100, 20));
    expect(showPhoto(host, shoot(), 1).copy.querySelectorAll('p').length).toBe(kept);
  });

  it('se montre plusieurs fois, avec les feuilles qu\'Angular a retirées', () => {
    const sheet = document.head.appendChild(document.createElement('style'));
    const photo = shoot();
    sheet.remove();
    for (let shown = 0; shown < 2; shown++) {
      const { copy } = showPhoto(host, photo, 1);
      expect(copy.querySelector('section')).not.toBeNull();
      expect(copy.querySelectorAll('style').length).toBe(1);
      copy.remove();
    }
  });
});
