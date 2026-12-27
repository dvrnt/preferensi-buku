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
