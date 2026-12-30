const byId = id => document.getElementById(id);
const icons = {
  print: 'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
  cube: 'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',
  tag: 'M3 4h9l10 10-8 8L3 11ZM7 8h.1',
  fit: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  orbit: 'M6 6a8 8 0 1 1-2 9M6 2v5H1M9 12h6m-3-3v6'
};
for (const el of document.querySelectorAll('[data-icon]')) {
  el.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[el.dataset.icon]}"/></svg>`;
}

const steps = [
  ['screen','Screen','Lift, tip and sort','10 gal · ½ in mesh',
    'Remove the white inner bin from the stopped cart. Tip small portions onto the clipped screen. Inspect both fractions and remove foreign material.',
    'The screen separates sizes, not species or contaminants. Reject uncertain loads.'],
  ['dry','Dry','Check moisture, spread on pans','2 × 18 × 13 in pans',
    'Clear the bench. Spread shallow layers and test representative samples. Dry only if needed, then retest. The floor fan shows the source layout.',
    'Overnight is not a release criterion. Keep the household fan off around fines; no unattended power.'],
  ['mill','Grind','Check coarse mill clearance','354 × 153 × 365 mm target',
    'Check the clamp, hand and crank sweep against the actual bench. The mill and receiver are shown for fit; the listed mill may be shorter.',
    'For leaf reduction require an approved guarded, enclosed mill and dust controls. No motor retrofit.'],
  ['wax','Weigh & mix','Check wax and dry mass','2 qt reference · 1 lb box',
    'Measure each component independently. Compare the source mass with the usable volume of all twelve cells. Rehearse with inert substitutes.',
    'The food cooker is a size reference only. Real mixing requires a segregated, rated hot-work station.'],
  ['pour','Fill','Fit the adjustable carton nest','2 × 6 paper · 42 mL trial',
    'Slide the cold rails to match carton length plus 4 mm. Measure usable volume and check every pocket. Index one at a time; verify each gain.',
    'Cold trials only. Use a metal fixture and process-rated dosing tools for any hot work.'],
  ['set','Set','Inspect on a level rack','12 cells · release by test',
    'Transfer on a rigid tray. Track lot and position. Check complete set, temperature, leaks and carton integrity before releasing a batch.',
    'The source’s 25 minutes is not a release guarantee. No flame testing at the bench.']
];
let viewer;
try {
  viewer = makeBench(byId('scene'), index => { location.hash = steps[index-1][0] });
} catch (error) {
  console.error(error);
  byId('scene').innerHTML = '<p class="alert">3D needs WebGL 2. <a href="#drawings">Open the measured drawings</a> or select a step for its instructions.</p>';
  document.querySelectorAll('.viewtools,.zoom,.hint').forEach(el => el.hidden = true);
}
function chooseStage(index) {
  const panel = byId('steps');
  panel.classList.toggle('overview', !index);
  viewer?.setStage(index);
  viewer?.adjust(304);
  byId('labels').hidden = index !== 0;
  if (!index) {
    panel.innerHTML = '<h2>Batch sequence</h2><p>Select a step to inspect its setup.</p>' +
      steps.map(([key, name, detail],i) =>
        `<button class="step" data-step="${key}"><b>0${i+1}</b><span>${name}<small>${detail}</small></span><i>›</i></button>`).join('');
  } else {
    const [, name,, spec, text, warning] = steps[index-1];
    panel.innerHTML = `<button class="back" data-step="model">← Full bench</button>
      <div class="stage-number">0${index} / 06</div><h2>${name}</h2><h3>${spec}</h3>
      <p>${text}</p>${index===5?`<label>Carton length · <b id="length">300</b> mm
      <input type="range" id="adjust" min="270" max="330" step="1" value="300"></label>`:''}
      <p class="warning">${warning}</p>
      <div class="actions"><button data-step="${steps[index-2]?.[0] || 'model'}">Previous</button>
      <button class="primary" data-step="${steps[index]?.[0] || 'guide'}">${steps[index] ? 'Next step →' : 'Build & run →'}</button></div>`;
    if (index === 5) byId('adjust').oninput = e => {
      byId('length').textContent = e.target.value;
      viewer?.adjust(e.target.valueAsNumber + 4);
    };
  }
}
byId('steps').onclick = e => {
  const button = e.target.closest('[data-step]');
  if (button) location.hash = button.dataset.step;
};
function setView(name) {
  document.querySelectorAll('[data-view]').forEach(button =>
    button.setAttribute('aria-pressed',String(button.dataset.view === name)));
  viewer?.setView(name);
}
function route() {
  const hash = location.hash.slice(1);
  const tab = document.querySelector(`section[id="${CSS.escape(hash)}"]`)?.id || 'model';
  document.querySelectorAll('main section').forEach(s => s.hidden = s.id !== tab);
  for (const link of document.querySelectorAll('.tabs a')) {
    if (link.hash === '#'+tab) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (tab === 'model') {
    chooseStage(steps.findIndex(([key]) => key===hash) + 1);
    setView('iso');
  }
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => setView(b.dataset.view));
byId('reset').onclick = () => setView('iso');
byId('in').onclick = () => viewer.magnify(1.2);
byId('out').onclick = () => viewer.magnify(1/1.2);
byId('labels').onclick = e => e.currentTarget.setAttribute('aria-pressed',String(viewer.toggle()));
byId('print').onclick = () => window.print();
route();

function totals() {
  const dozens = byId('dozens'), dose = byId('dose'), capacity = byId('capacity');
  const out = byId('totals');
  if (!dozens.value || !dose.value || [dozens,dose,capacity].some(el => !el.validity.valid)) {
    out.textContent = 'Enter whole dozens (1–9999) and whole milliliters (1–500).';
    return;
  }
  const n = dozens.valueAsNumber, ml = dose.valueAsNumber;
  const check = !capacity.value ? 'Measure usable capacity before filling.' :
    ml > capacity.valueAsNumber ? 'STOP · Dose exceeds usable volume.' : 'Volume check only · verify density and weight.';
  out.textContent = `${150*n} g dry leaf + ${50*n} g sawdust + ${340*n} g wax = ${540*n} g · ` +
    `${12*n*ml} mL total · ${(45/ml).toFixed(3)} g/mL required · ` +
    `${Math.ceil(340*n/453.59237)} whole 1 lb boxes before losses. ${check}`;
}
document.querySelector('.calculator').oninput = totals;
totals();

// A discrete walkthrough: no timers, machine connections, setpoints or physical outputs.
const states = [
  '00 · Verify permits and deliberate start', '10 · Screen and confirm rejects removed',
  '20 · Check moisture', '21 · Dry, cool and retest', '30 · Enclosed coarse reduction',
  '40 · Weigh and mix', '50 · Prove single carton, clamp and home',
  '60 · Index and confirm position', '61 · Dose and verify mass gain',
  '70 · Verify through-set and temperature', '80 · Release accepted lot'
];
let state = 0, count = 0, tripped = false, dried = false;
function renderState() {
  byId('cells').innerHTML = [12,11,10,9,8,7,1,2,3,4,5,6].map(cell => {
    const active = !tripped && [7,8].includes(state) && cell === count+1;
    return `<span class="${cell<=count?'filled':active?'current':''}">${cell}</span>`;
  }).join('');
  byId('state').textContent = tripped ? 'HOLD · Isolate and inspect. Quarantine partial lot. Reset to idle only.' :
    `${states[state]} · ${count}/12 confirmed`;
  byId('advance').disabled = tripped || state===10;
  byId('advance').textContent = state===2 ? 'Within limit' : state===0 ? 'Start demo' : 'Confirm & advance';
  byId('wet').disabled = tripped || state!==2;
  byId('trip').disabled = tripped;
}
byId('advance').onclick = () => {
  if(state===8) state = ++count === 12 ? 9 : 7;
  else if(state===2) state=4;
  else if(state===3) state=2;
  else state++;
  renderState();
};
byId('wet').onclick = () => {
  if(dried) tripped=true;
  else { state=3; dried=true }
  renderState();
};
byId('trip').onclick = () => { tripped=true; renderState() };
byId('restart').onclick = () => { tripped=dried=false; count=state=0; renderState() };
renderState();
