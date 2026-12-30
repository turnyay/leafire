const byId = id => document.getElementById(id);
const slider = byId('cfm');
const areaSqFt = Math.PI * (2.5 / 24) ** 2;

function updateFlow() {
  const total = slider.valueAsNumber;
  byId('total').value = `${total} CFM`;
  for (const [name, flow] of [['single', total], ['split', total / 2]]) {
    const speed = Math.round(flow / areaSqFt);
    byId(`${name}Q`).textContent = flow;
    byId(name).value = `${speed.toLocaleString('en-US')} fpm`;
    byId(`${name}Bar`).style.width = `${100 * flow / slider.max}%`;
  }
}

slider.addEventListener('input', updateFlow);
updateFlow();
byId('print').hidden = false;
byId('print').addEventListener('click', () => window.print());

for (const plate of document.querySelectorAll('.plate')) {
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.textContent = 'Enlarge ↗';
  zoom.addEventListener('click', () => {
    const expanded = plate.classList.toggle('expanded');
    zoom.textContent = expanded ? 'Fit drawing ↙' : 'Enlarge ↗';
    plate.scrollLeft = 0;
  });
  plate.querySelector('figcaption').append(zoom);
}

const menu = document.querySelector('aside nav');
const links = [...menu.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
let current = menu.querySelector('[aria-current]');

function trackSection() {
  const threshold = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 4;
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const index = sections.findLastIndex(section => section.getBoundingClientRect().top <= threshold);
  const link = atEnd ? links.at(-1) : links[Math.max(0, index)];
  if (current === link) return;
  current?.removeAttribute('aria-current');
  link.setAttribute('aria-current', 'location');
  current = link;
  if (menu.scrollWidth > menu.clientWidth) {
    menu.scrollLeft = link.offsetLeft - (menu.clientWidth - link.offsetWidth) / 2;
  }
}

window.addEventListener('scroll', trackSection, { passive: true });
window.addEventListener('resize', trackSection);
trackSection();
