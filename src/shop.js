const $ = selector => document.querySelector(selector)
const titles = {parts:'Individual Parts',print:'To Print',make:'To Make',buy:'To Buy'}
const url = row => `/?shop=${row.page}&item=${row.key}`
const link = (row,label) => `<a href="${url(row)}">${label}</a>`
const download = (file,label) => `<a href="/model/${file}" download>${label} ↓</a>`
const number = n => String(n).padStart(3,'0')
const ext = file => file.split('.').pop().toUpperCase()
const label = row => row.page==='parts' || row.page==='print' ? number(row.ids[0]) : `${row.qty} ×`
const option = scope => scope==='Cart' ? '' : `<span class="option">${scope}</span>`

export async function workshop(manifest, display) {
  const schedule = await (await fetch('/model/schedule.json')).json()
  const byLink = new Map(schedule.map(row=>[url(row),row]))
  const parts = manifest.map(p=>({
    page:'parts',group:p.group,key:p.number,ids:[+p.number],name:p.name,
    file:p.fabricate ? p.file : p.pattern, spec:`${p.size.join(' × ')} mm`,
    jobs:p.jobs.map(link=>byLink.get(link)),
  }))
  const main = $('main'), items = $('#items'), inventory = $('#inventory')
  const details = $('#details'), search=$('#search'), group=$('#group')
  const tabs=[...$('#shop-tabs').querySelectorAll('a')]
  const compact=matchMedia('(max-width: 840px)')
  let page, selected, rows, view
  const scenes = ['isolated','context','drawing']
  function toggleList(open) {
    inventory.classList.toggle('expanded',open)
    $('#browse').setAttribute('aria-expanded',open||!compact.matches)
  }
  $('#browse').onclick=()=>compact.matches ? toggleList(!inventory.classList.contains('expanded')) : search.focus()
  compact.onchange=()=>toggleList(false)

  function filter() {
    const term=search.value.trim().toLowerCase()
    const matches=rows.filter(row=>(!group.value || row.group===group.value) &&
      [row.name,row.key,row.spec,row.scope,row.source,...row.ids.map(number)]
        .join(' ').toLowerCase().includes(term))
    $('#browse').textContent=`${titles[page]} · ${matches.length}`
    items.innerHTML=matches.map(row=>`<div class="entry" data-key="${row.key}">
      <a class="pick" href="${url(row)}"><small>${label(row)}</small>
      <span>${row.name}<em>${row.page==='print'?'1 × ':' '}${row.group}${row.scope && row.scope!=='Cart'?' · '+row.scope:''}</em></span></a>
      ${row.file?download(row.file,ext(row.file)):''}</div>`).join('') ||
      '<p>No matching items. Try another name or group.</p>'
    mark()
  }
  function mark() {
    for (const el of items.querySelectorAll('.entry')) {
      el.querySelector('.pick').setAttribute('aria-current',el.dataset.key===selected?.key?'true':'false')
    }
  }
  search.oninput=group.onchange=filter

  function show(viewName) {
    view=viewName
    const sheet = selected.file?.endsWith('.svg')
    const gauge = selected.key==='148' || selected.group==='gauge'
    $('#drawing').hidden=!sheet
    $('#context').hidden=gauge
    $('#isolated').textContent=selected.relatedOnly?'Location':'Isolate'
    for(const key of scenes) $(`#${key}`).setAttribute('aria-pressed',key===view)
    const paper=$('#paper')
    paper.hidden=view!=='drawing'
    $('#fit').hidden=!paper.hidden
    paper.innerHTML=paper.hidden?'':`<a href="/model/${selected.file}" target="_blank" rel="noopener" aria-label="Open full drawing">
      <img src="/model/${selected.file}" alt="${selected.name}"></a>`
    $('#view-note').textContent=!paper.hidden ? 'Open drawing in a new tab ↗' :
      selected.relatedOnly ? 'Installation reference only · item not modeled' :
      view==='context' ? 'Highlighted on cart · drag to orbit' :
      gauge ? 'Fit gauge · not installed' : 'Drag to orbit · pinch or scroll to zoom'
    display(selected.ids,view==='context')
  }
  for(const key of scenes) $(`#${key}`).onclick=()=>show(key)
  $('#fit').onclick=()=>show(view)

  function describe(row) {
    const part = page==='parts'
    const jobs=part ? row.jobs : schedule.filter(r=>r.page!==page && r.ids.some(n=>row.ids.includes(n)))
    const source = row.url ? `<a href="${row.url}" target="_blank" rel="noopener">${row.source} ↗</a>`:row.source
    const refs=row.ids.map(n=>parts[n-1])
    const components=refs.map(p=>link(p,`${p.key} · ${p.name}`)).join('')
    const related = Object.keys(titles).map(key=>{
      const links=jobs.filter(r=>r.page===key)
      if(!links.length) return ''
      return `<h3>${titles[key]} · per cart</h3>${links.map(r=>link(r,`${r.qty} × ${r.name} ${option(r.scope)}`)).join('')}`
    }).join('')
    const mill=row.scope==='Mill option'||row.group==='mill'
    const lid=!row.relatedOnly && row.ids.some(n=>n>=3 && n<=8)
    const section=lid?'lid-stack':mill?'power':page==='buy'?'parts':'assembly'
    const note=part?'World-aligned model envelope, not stock sizes. One ID may represent a kit. See linked quantities for the entire cart.':
      page==='print'?'Z up · center and drop to bed. Dry slice: 220 mm cube, 0.6 mm nozzle, 0.28 mm layers, 4 walls, 30% gyroid, automatic supports. Inspect bridges and remove trapped supports.':
      page==='buy'?'One cart. Counts exclude spares and alternatives unless labeled. Kit contents are included, not additional orders. Check actual sizes and supplier ratings.':
      'Dimensions in mm unless marked. Check actual materials and edge distances before cutting. Fastening proposals are unverified.'
    details.innerHTML=`<small>${part?'BOM '+row.key:titles[page]} / ${row.group}</small>
      <h2>${row.name}</h2>
      ${part?'':`<div class="quantity">${row.qty} ${row.unit} ${option(row.scope)}</div>`}
      <p class="spec">${row.spec}</p>
      ${lid?'<p class="notice">V2 Ø112 lid template obsolete. Use Ø150 through the lid and disk, with two V3 face seals. <a href="/guide/index.html#lid-stack">Check the seal stack ↗</a></p>':''}
      ${row.file?download(row.file,`Download ${ext(row.file)}`):''}
      ${row.file?.endsWith('.svg')?`<a href="/model/${row.file}" rel="noopener" target="_blank">Open full-size drawing ↗</a>`:''}
      ${row.detail?`<p>${row.detail}</p>`:''}
      ${row.filamentM?`<p>Reference slice · ${row.filamentM} m filament</p>`:''}
      ${source?`<h3>Source</h3>${typeof row.url==='string'?source:`<p>${source}</p>`}`:''}
      ${row.relatedOnly?'<p class="notice">Not separately modeled. The view shows the items this supply is for.</p>':
        row.group==='Bolts, nuts & pins'||row.ids.includes(41)?'<p class="note">The 3D view shows the complete modeled group. Order only the named item on this line.</p>':''}
      ${mill?'<p class="notice">Optional mill envelope only. Use a straight spool for initial clean-air trials. No powered rotor or containment print.</p>':''}
      ${row.group==='Woodwork'||row.group==='Frame & restraints'?'<p class="notice">Mock-up only. Verify rail loads, fastener capacity, cantilever deflection, pull-out and empty/full stability. Independently support the head.</p>':''}
      <p class="note">${note}</p>
      ${part?'':`<h3>${row.relatedOnly?'Related locations':'Individual Parts'} · ${refs.length}</h3>${components}`}
      ${related}
      <h3>V3 workshop</h3>
      <a href="/guide/index.html#${section}">Open shop manual ↗</a>
      <a href="/line/index.html">Line bench · separate parts ↗</a>`
    details.scrollTop=0
  }

  function route() {
    const params=new URLSearchParams(location.search)
    const next=params.get('shop')
    const active=Object.hasOwn(titles,next)
    main.classList.toggle('catalog',active)
    $('aside').hidden=true
    if(!active) {
      if(page) display(null)
      for(const tab of tabs) tab.removeAttribute('aria-current')
      page=null
      return
    }
    const change=next!==page
    page=next
    if(change) {
      for(const tab of tabs) {
        if(tab.search===`?shop=${page}`) tab.setAttribute('aria-current','page')
        else tab.removeAttribute('aria-current')
      }
      rows=page==='parts'?parts:schedule.filter(row=>row.page===page)
      search.value=''
      group.replaceChildren(new Option('All groups',''),...[...new Set(rows.map(r=>r.group))].map(g=>new Option(g,g)))
      $('#sheet').href=`/model/${page==='parts'?'bom':'to-'+page}.csv`
    }
    selected=rows.find(r=>r.key===params.get('item'))||rows[0]
    if(change||!items.querySelector(`[data-key="${selected.key}"]`)) {
      search.value=group.value=''
      filter()
    } else mark()
    toggleList(false)
    describe(selected)
    show('isolated')
    items.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
    window.scrollTo(0,0)
  }
  function visit(href,replace) {
    history[replace?'replaceState':'pushState'](null,'',href)
    route()
  }
  main.addEventListener('click',e=>{
    const a=e.target.closest('a')
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0) return
    if(!a.search.startsWith('?shop=') && a.id!=='back') return
    e.preventDefault()
    visit(a.href,a.classList.contains('pick'))
  })
  window.addEventListener('popstate',route)
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape' && page) {
      if(inventory.classList.contains('expanded')) toggleList(false)
      else visit('/')
    }
  })
  route()
  return id=>visit(`/?shop=parts&item=${id}`)
}
