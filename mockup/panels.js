// Keep the responsive grid as the home position. A dragged panel retains its
// viewport coordinates while the menus resize or switch cabinet rows.
const panelPositions = new Map();
const panelWorkspace = document.querySelector('.workspace');

function placePanel(panel) {
  const point = panelPositions.get(panel);
  if (!point || !panel.offsetWidth) return;
  const style = getComputedStyle(panelWorkspace.parentElement);
  const x = Math.max(parseFloat(style.paddingLeft),
    Math.min(point.x, innerWidth - parseFloat(style.paddingRight) - panel.offsetWidth));
  const y = Math.max(parseFloat(style.paddingTop),
    Math.min(point.y, innerHeight - parseFloat(style.paddingBottom) - panel.offsetHeight));
  panel.style.translate = (x - panel.offsetLeft) + 'px ' + (y - panel.offsetTop) + 'px';
}

function restorePanel(panel) {
  panelPositions.delete(panel);
  panel.style.removeProperty('translate');
}

function arrangePanels() {
  for (const panel of panelPositions.keys()) placePanel(panel);
}

const panelSizes = new ResizeObserver(arrangePanels);
const rowChanges = new MutationObserver(arrangePanels);
rowChanges.observe(panelWorkspace, { attributes: true, attributeFilter: ['data-editing'] });
window.addEventListener('resize', arrangePanels);
window.matchMedia('(orientation: portrait)').addEventListener('change', () => {
  // Panels dock on a different edge after rotation. Old offsets can hide the controls.
  for (const panel of panelPositions.keys()) restorePanel(panel);
});

for (const panel of panelWorkspace.children) {
  const grip = panel.querySelector('.grip');
  panelSizes.observe(panel);
  grip.title = 'Drag or use arrow keys to move. Double-click or press Home to reset.';
  grip.setAttribute('aria-description', grip.title);
  let drag = null;

  function bringForward() {
    panelWorkspace.querySelector('.raised')?.classList.remove('raised');
    panel.classList.add('raised');
  }

  panel.addEventListener('pointerdown', bringForward);
  panel.addEventListener('focusin', bringForward);

  grip.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    const box = panel.getBoundingClientRect();
    drag = { id: event.pointerId, dx: event.clientX - box.left, dy: event.clientY - box.top };
    grip.setPointerCapture(event.pointerId);
  };

  grip.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    panelPositions.set(panel, { x: event.clientX - drag.dx, y: event.clientY - drag.dy });
    placePanel(panel);
  };

  grip.onlostpointercapture = () => { drag = null; };
  grip.ondblclick = () => restorePanel(panel);
  grip.onkeydown = event => {
    if (event.key === 'Home') {
      event.preventDefault();
      restorePanel(panel);
      return;
    }
    const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const box = panel.getBoundingClientRect();
    const distance = event.shiftKey ? 40 : 10;
    panelPositions.set(panel, { x: box.left + step[0] * distance, y: box.top + step[1] * distance });
    placePanel(panel);
  };
}
