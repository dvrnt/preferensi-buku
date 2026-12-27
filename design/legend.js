// Hover previews the group. Tap, Enter or Space pins it until toggled or cleared.
const chart = document.querySelector('.fiction');
const keys = chart.querySelectorAll('.key button');
let selected = '';

function highlight(group) {
  chart.dataset.highlight = group;
}

function select(group) {
  selected = group;
  for (const key of keys) key.setAttribute('aria-pressed', key.dataset.group === group);
  highlight(group);
}

for (const key of keys) {
  key.disabled = false;
  const group = key.dataset.group;
  key.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') highlight(group);
  });
  key.addEventListener('pointerleave', () => highlight(selected));
  key.addEventListener('click', () => select(selected === group ? '' : group));
  key.addEventListener('keydown', event => {
    if (event.key === 'Escape') select('');
  });
}

// Enhance the existing table. Without scripts, every value stays in its cell.
let openBar = null;
function showValue(button) {
  openBar?.setAttribute('aria-expanded', 'false');
  openBar = button;
  openBar?.setAttribute('aria-expanded', 'true');
}

for (const cell of document.querySelectorAll('.authors td')) {
  const bar = cell.querySelector('.bar');
  const value = cell.querySelector('b');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'bar-target';
  value.id = `share-${cell.parentElement.rowIndex}`;
  button.setAttribute('aria-label', `${cell.previousElementSibling.textContent}: ${value.textContent}`);
  button.setAttribute('aria-controls', value.id);
  button.setAttribute('aria-expanded', 'false');
  cell.style.setProperty('--share', bar.style.getPropertyValue('--share'));
  cell.insertBefore(button, value);
  let preview = false;
  button.addEventListener('click', () => {
    showValue(preview || openBar !== button ? button : null);
    preview = false;
  });
  button.addEventListener('pointerenter', event => {
    preview = event.pointerType === 'mouse' && openBar !== button;
    if (preview) showValue(button);
  });
  button.addEventListener('pointerleave', event => {
    if (preview && openBar === button) showValue(null);
    preview = false;
  });
  button.addEventListener('blur', () => {
    if (openBar === button) showValue(null);
  });
}
document.addEventListener('pointerdown', event => {
  if (openBar && event.target !== openBar) showValue(null);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') showValue(null);
});
