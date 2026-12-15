// Cabinet fronts use the original 1440 × 960 image coordinates. Each column
// contains one door or two stacked drawers, ordered from top to bottom.
function front(x, y, width, height) {
  const path = new Path2D();
  path.rect(x, y, width, height);
  return { path, center: (x + width / 2) / 1440 };
}

// Trace around the table, chairs and other objects in front of the lower row.
function partialFront(points) {
  const path = new Path2D();
  path.moveTo(...points[0]);
  for (const point of points.slice(1)) path.lineTo(...point);
  path.closePath();
  const xs = points.map(([x]) => x);
  return { path, center: (Math.min(...xs) + Math.max(...xs)) / 2 / 1440 };
}

function doors(edges, top, bottom) {
  return edges.slice(1).map((right, index) => [
    front(edges[index] + 1, top, right - edges[index] - 2, bottom - top),
  ]);
}

const rooms = {
  window: {
    name: 'Window Kitchen',
    upper: doors([347, 530, 704, 880, 1049, 1228, 1407], 105, 337),
    lower: [
      [front(338, 509, 184, 78), front(338, 594, 184, 96)],
      [front(524, 509, 170, 181)],
      [front(696, 509, 199, 78), front(696, 594, 199, 96)],
      ...doors([896, 1052, 1175, 1303, 1433], 509, 690),
    ],
  },
  front: {
    name: 'Front Kitchen',
    upper: [
      ...doors([143, 316, 481, 633], 60, 364),
      ...doors([954, 1106, 1264, 1416], 60, 364),
    ],
    lower: [
      [partialFront([
        [137, 543], [298, 543], [298, 622], [253, 620], [206, 625], [161, 639], [137, 656],
      ])],
      [partialFront([
        [301, 543], [476, 543], [476, 695], [433, 685], [356, 677], [356, 647],
        [349, 635], [335, 627], [301, 622],
      ])],
      [partialFront([
        [478, 543], [645, 543], [645, 658], [606, 665], [567, 679], [541, 691],
        [531, 702], [523, 724], [515, 748], [507, 748], [513, 730], [511, 713], [500, 704], [478, 695],
      ])],
      [
        front(647, 543, 308, 92),
        partialFront([
          [647, 638], [955, 638], [955, 748], [700, 748], [711, 687],
          [708, 676], [699, 666], [682, 660], [660, 658], [647, 658],
        ]),
      ],
      ...doors([955, 1120, 1280, 1429], 543, 748),
    ],
  },
};

const finishNames = { white: 'Warm White', oak: 'Natural Oak', charcoal: 'Charcoal' };
const images = new Map();
const canvas = document.querySelector('canvas');
const stage = document.querySelector('.stage');
const zoomButton = document.querySelector('.zoom');
const visualizer = document.querySelector('.visualizer');
const fullViewButton = document.querySelector('.full-view');
const downloadButton = document.querySelector('.download-view');
const downloadStatus = document.querySelector('.download-status');
let renderedImage;
const context = canvas.getContext('2d');
const status = document.querySelector('#status');
const workspace = document.querySelector('.workspace');
const menu = document.querySelector('#fronts');
const roomButtons = document.querySelectorAll('button[data-room]');
const zoneButtons = document.querySelectorAll('button[data-zone]');
const swatches = document.querySelectorAll('button[data-finish]');
const paintButton = document.querySelector('.paint');
const undoButton = document.querySelector('.undo');
const paintHistory = { window: [], front: [] };
let painting = false;
let paintFinish = 'oak';
let room = 'window';
let zone = 'upper';
let selected = null;
let renderVersion = 0;

function defaults(scene) {
  return {
    upper: scene.upper.flat().map(() => 'white'),
    lower: scene.lower.flat().map(() => 'white'),
  };
}

const choices = { window: defaults(rooms.window), front: defaults(rooms.front) };

function loadImage(roomKey) {
  if (!images.has(roomKey)) {
    const image = new Image();
    const ready = new Promise((resolve, reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => {
        images.delete(roomKey);
        reject(new Error('Kitchen image could not load'));
      };
    });
    images.set(roomKey, ready);
    image.src = 'assets/' + roomKey + '.webp';
  }
  return images.get(roomKey);
}

function paintRow(row) {
  const fronts = rooms[room][row].flat();
  for (const finish of ['oak', 'charcoal']) {
    const mask = new Path2D();
    let hasFinish = false;
    fronts.forEach(({ path }, index) => {
      if (choices[room][row][index] === finish) {
        mask.addPath(path);
        hasFinish = true;
      }
    });
    if (!hasFinish) continue;
    context.save();
    context.clip(mask);
    context.globalCompositeOperation = 'multiply';
    context.fillStyle = finish === 'oak' ? '#c79768' : '#62666a';
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (finish === 'oak') {
      for (let x = 0; x < canvas.width; x += 3) {
        const opacity = 0.05 + Math.pow(Math.sin(x * 1.86), 4) * 0.16;
        context.fillStyle = 'rgba(87, 48, 18, ' + opacity + ')';
        context.fillRect(x, 0, 1, canvas.height);
      }
    }
    context.restore();
  }
}

function drawScene(image, showSelection = true) {
  context.drawImage(image, 0, 0);
  paintRow('upper');
  paintRow('lower');
  const target = rooms[room][zone].flat()[selected];
  if (showSelection && target && !menu.hidden && !painting) {
    context.save();
    context.strokeStyle = '#342b2299';
    context.lineWidth = 5;
    context.stroke(target.path);
    context.strokeStyle = '#fff9ec';
    context.lineWidth = 2.5;
    context.stroke(target.path);
    context.restore();
  }
}

// Preserve the point under the user's finger on direct taps. Only numbered
// menu selections and deliberate zoom changes should move a zoomed view.
function centerPreview() {
  if (!stage.classList.contains('zoomed')) return;
  const target = rooms[room][zone].flat()[selected];
  const x = target?.center ?? (room === 'window' ? 0.60 : 0.54);
  const y = target ? (zone === 'upper' ? 0.22 : 0.63) : 0.44;
  stage.scrollLeft = canvas.clientWidth * x - stage.clientWidth / 2;
  stage.scrollTop = canvas.clientHeight * y - stage.clientHeight / 2;
}

function setZoom(enabled) {
  stage.classList.toggle('zoomed', enabled);
  zoomButton.setAttribute('aria-pressed', enabled);
  zoomButton.querySelector('span').textContent = enabled ? 'Fit' : 'Zoom';
  centerPreview();
}

zoomButton.onclick = () => setZoom(!stage.classList.contains('zoomed'));

function setFullView(enabled) {
  visualizer.classList.toggle('full-view-active', enabled);
  workspace.inert = enabled;
  fullViewButton.setAttribute('aria-pressed', enabled);
  const label = enabled ? 'Exit full screen' : 'Full screen';
  fullViewButton.setAttribute('aria-label', label);
  fullViewButton.title = label;
  fullViewButton.focus();
  render();
}

fullViewButton.onclick = () => setFullView(!visualizer.classList.contains('full-view-active'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && visualizer.classList.contains('full-view-active')) {
    setFullView(false);
  }
});

downloadButton.onclick = () => {
  const filename = 'sellyvisualizer-' + canvas.dataset.room + '-kitchen.png';
  downloadStatus.textContent = '';
  try {
    drawScene(renderedImage, false);
    canvas.toBlob(blob => {
      if (!blob) {
        downloadStatus.textContent = 'Could not prepare the image. Please try again.';
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  } catch {
    downloadStatus.textContent = 'Could not prepare the image. Please try again.';
  } finally {
    drawScene(renderedImage, !visualizer.classList.contains('full-view-active'));
  }
};

function fitLayout() {
  const tallPreview = stage.clientHeight > stage.clientWidth * 0.8;
  setZoom(zoomButton.offsetWidth > 0 && tallPreview);
}

// Reevaluate framing on rotation, without resetting zoom when a menu opens.
let viewportWidth = window.innerWidth;
window.addEventListener('resize', () => {
  if (viewportWidth !== window.innerWidth) {
    viewportWidth = window.innerWidth;
    fitLayout();
  }
});

function focusFront(target) {
  canvas.toggleAttribute('data-focused', Boolean(target));
  if (target) canvas.style.setProperty('--target', target.center);
}

function fillFront(row, index) {
  const previous = choices[room][row][index];
  if (previous === paintFinish) return;
  paintHistory[room].push({ row, index, previous });
  choices[room][row][index] = paintFinish;
  render();
}

function targetName(index) {
  const label = zone === 'upper' ? 'Upper' : 'Lower';
  return index === null ? 'All ' + zone + ' cabinets' : label + ' ' + (index + 1);
}

function makeOption(index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.index = index === null ? 'all' : index;
  button.textContent = index === null ? 'All' : '';
  button.setAttribute('aria-label', index === null ? 'All cabinets' : targetName(index));
  button.onclick = () => {
    selected = index;
    focusFront(rooms[room][zone].flat()[index]);
    centerPreview();
    if (painting) fillFront(zone, index);
    else render();
  };
  return button;
}

function buildMenu() {
  menu.replaceChildren();
  if (!painting) menu.append(makeOption(null));
  let index = 0;
  for (const fronts of rooms[room][zone]) {
    const column = document.createElement('div');
    fronts.forEach(() => column.append(makeOption(index++)));
    menu.append(column);
  }
  menu.setAttribute('aria-label', zone === 'upper' ? 'Upper doors' : 'Lower doors and drawers');
}

function updateControls() {
  const row = choices[room][zone];
  const uniform = row.every(value => value === row[0]);
  const finish = selected === null ? (uniform ? row[0] : null) : row[selected];
  paintButton.setAttribute('aria-pressed', painting);
  undoButton.hidden = !painting;
  undoButton.disabled = paintHistory[room].length === 0;
  canvas.classList.toggle('painting', painting);
  workspace.dataset.editing = menu.hidden ? '' : zone;
  for (const button of roomButtons) {
    button.setAttribute('aria-pressed', button.dataset.room === room);
  }
  for (const button of zoneButtons) {
    const active = button.dataset.zone === zone;
    button.setAttribute('aria-pressed', active && (!painting || !menu.hidden));
    button.setAttribute('aria-expanded', active && !menu.hidden);
  }
  for (const button of menu.querySelectorAll('button')) {
    const index = button.dataset.index === 'all' ? null : Number(button.dataset.index);
    const color = index === null ? '' : row[index];
    button.className = color;
    button.setAttribute('aria-pressed', !painting && index === selected);
    button.setAttribute('aria-label', targetName(index));
    button.title = targetName(index) + (color ? ' · ' + finishNames[color] : '');
    button.setAttribute('aria-description', finishNames[color] || 'Apply to the entire row');
  }
  for (const button of swatches) {
    button.setAttribute('aria-pressed', button.dataset.finish === (painting ? paintFinish : finish));
  }
  if (painting) return 'Tap a cupboard to paint';
  return targetName(selected) + ' · ' + (finishNames[finish] || 'Mixed');
}

async function render() {
  const version = ++renderVersion;
  downloadButton.disabled = true;
  const description = updateControls();
  if (canvas.dataset.room !== room) status.textContent = 'Loading preview…';
  try {
    const image = await loadImage(room);
    if (version !== renderVersion) return;
    if (canvas.dataset.room !== room) {
      canvas.dataset.room = room;
      document.querySelector('.visualizer').style.setProperty('--backdrop', 'url("' + image.src + '")');
    }
    canvas.setAttribute('aria-label', rooms[room].name + ' preview');
    renderedImage = image;
    drawScene(image, !visualizer.classList.contains('full-view-active'));
    downloadButton.disabled = false;
    status.textContent = description;
  } catch {
    if (version !== renderVersion) return;
    status.textContent = 'Preview unavailable. Select the kitchen again to retry.';
  }
}

function togglePaint() {
  painting = !painting;
  menu.hidden = true;
  canvas.style.cursor = '';
  buildMenu();
  render();
}

paintButton.onclick = togglePaint;
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && painting) togglePaint();
});

undoButton.onclick = () => {
  const change = paintHistory[room].pop();
  if (!change) return;
  choices[room][change.row][change.index] = change.previous;
  render();
};

for (const button of roomButtons) {
  button.onclick = () => {
    room = button.dataset.room;
    zone = 'upper';
    selected = null;
    focusFront(null);
    menu.hidden = true;
    buildMenu();
    render();
    centerPreview();
  };
}

for (const button of zoneButtons) {
  button.onclick = () => {
    if (zone === button.dataset.zone) {
      menu.hidden = !menu.hidden;
    } else {
      zone = button.dataset.zone;
      selected = null;
      focusFront(null);
      menu.hidden = false;
      buildMenu();
    }
    render();
  };
}

for (const button of swatches) {
  button.onclick = () => {
    paintFinish = button.dataset.finish;
    if (!painting) {
      paintHistory[room].length = 0;
      const row = choices[room][zone];
      if (selected === null) row.fill(paintFinish);
      else row[selected] = paintFinish;
    }
    render();
  };
}

document.querySelector('.reset').onclick = () => {
  choices[room] = defaults(rooms[room]);
  paintHistory[room].length = 0;
  selected = null;
  focusFront(null);
  render();
};

function frontAtPointer(event) {
  if (visualizer.classList.contains('full-view-active')) return;
  if (canvas.dataset.room !== room) return;
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
  const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
  for (const row of ['upper', 'lower']) {
    const index = rooms[room][row].flat().findIndex(({ path }) => context.isPointInPath(path, x, y));
    if (index >= 0) return { row, index };
  }
}

canvas.onpointermove = event => {
  canvas.style.cursor = frontAtPointer(event) ? (painting ? '' : 'pointer') : 'default';
};

canvas.onclick = event => {
  const target = frontAtPointer(event);
  if (!target) return;
  if (painting) {
    fillFront(target.row, target.index);
    return;
  }
  zone = target.row;
  selected = target.index;
  focusFront(rooms[room][zone].flat()[selected]);
  menu.hidden = false;
  buildMenu();
  render();
};

buildMenu();
render();
fitLayout();
