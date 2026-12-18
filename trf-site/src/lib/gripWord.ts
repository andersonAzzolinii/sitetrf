// Read the browser's actual cap height and word width once per language.
// The heading stays in the DOM, including during the pickup and release.
export function fitWord(element: HTMLElement) {
  const trimmed = CSS.supports('text-box', 'trim-both cap alphabetic');
  let previous = '';
  let cap = 0, width = 0, shift = 0;
  return (height: number, available: number, angle: number, x: number, y: number) => {
    const text = element.textContent || '';
    if (!cap || text !== previous) {
      previous = text;
      cap = element.offsetHeight * (trimmed ? 1 : .72);
      width = element.offsetWidth;
      // The capital I has full-width crossbars. Measure its actual advance
      // in the loaded font instead of anchoring near the left serif.
      shift = 0;
      if (text.startsWith('I') && element.firstChild) {
        element.style.transform = 'none';
        const range = document.createRange();
        range.setStart(element.firstChild, 0);
        range.setEnd(element.firstChild, 1);
        const styles = getComputedStyle(element);
        const advance = range.getBoundingClientRect().width - (parseFloat(styles.letterSpacing) || 0);
        shift = advance / 2 - .13 * parseFloat(styles.fontSize);
      }
      element.style.setProperty('--stem', 'calc(.13em + ' + shift + 'px)');
    }
    if (!cap || !width) return 0;
    const scaleY = height / cap;
    const scaleX = Math.min(scaleY, available / width);
    const indent = shift * scaleX;
    element.style.transform = 'translate(' + (x + indent) + 'px,' + y + 'px) rotate(' + angle +
      'rad) scale(' + scaleX + ',' + scaleY + ')';
    return indent;
  };
}
