const all = window.GAMES
const $ = sel=>document.querySelector(sel)
const el = (name, cls, text) => {
  const n = document.createElement(name)
  if(cls) n.className = cls
  if(text) n.textContent = text
  return n
}
const icons = {
  share:'<path d="M9 15 20 4m-8 0h8v8"/><path d="M8 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  play:'<path d="m6 4 13 8-13 8z" fill="currentColor"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  heart:'<path d="M20.5 5.7a5.5 5.5 0 0 0-7.8 0l-.7.8-.7-.8a5.5 5.5 0 0 0-7.8 7.8L12 22l8.5-8.5a5.5 5.5 0 0 0 0-7.8z"/>',
  left:'<path d="m11 5-7 7 7 7M4 12h16"/>',
  screen:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  windows:'<path fill="currentColor" stroke="none" d="M2 4.8 10.3 3.7V11H2zm10.2-1.3L22 2v9h-9.8zM2 13h8.3v7.3L2 19.2zm10.2 0H22v9l-9.8-1.5z"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/>',
}
function icon(name) {
  const x = el('span','symbol')
  x.setAttribute('aria-hidden',true)
  x.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
  return x
}
let timeout
function toast(msg){
  const box = $('#toast')
  box.hidden = false
  box.textContent = msg
  clearTimeout(timeout)
  timeout = setTimeout(()=>box.hidden=true,3000)
}
async function share(){
  const play=game?.sharePlay&&(game.playUrl||(game.kind!=='windows'&&game.target))
  const url=play?new URL(play,document.baseURI).href:location.href.split(/[?#]/)[0]
  if(navigator.share && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({title:document.title,url});return }
    catch(e){if(e.name==='AbortError')return}
  }
  try {
    await navigator.clipboard.writeText(url)
    toast(['127.0.0.1','localhost'].includes(location.hostname) ? '已复制本机预览链接，发布后才能分享给朋友' : '分享链接已复制')
  } catch { prompt('复制链接',url) }
}
const main = $('#main')
const game = all.find(g=>g.id===document.body.dataset.game)
$('#share').append(icon("share"),game?.sharePlay?'分享游玩链接':game?'分享游戏':'分享游戏馆')
$('#share').onclick=share
const storageKey='game.likes.v1'
let likes=new Set()
try{likes=new Set(JSON.parse(localStorage.getItem(storageKey)||'[]'))}catch{}
let filter="全部"
function favorite(g){
  const btn=el('button','circle favorite')
  btn.append(icon('heart'))
  function update(){
    btn.setAttribute('aria-pressed',likes.has(g.id))
    btn.title=(likes.has(g.id)?'取消收藏':'收藏')+g.title
    btn.setAttribute('aria-label',btn.title)
  }
  btn.onclick=()=>{
    if(likes.has(g.id)) likes.delete(g.id)
    else likes.add(g.id)
    update()
    try {localStorage.setItem(storageKey,JSON.stringify([...likes]))} catch {toast('浏览器未允许保存，收藏仅在本次有效')}
    if(filter==="收藏") grid()
  }
  update()
  return btn
}
const canPlay=g=>g.kind!=='windows'||Boolean(g.playUrl)
function link(g,cls,download=!canPlay(g)) {
  const a=el('a',cls)
  a.href=download?g.target:(g.playUrl||g.target)
  if(!download){a.target='_blank';a.rel='noopener noreferrer'}
  else a.download=''
  return a
}
function addLaunchers(container,g){
  if(canPlay(g)){
    const a=link(g,'primary',false)
    a.append(icon('play'),'立即游玩')
    a.setAttribute('aria-label','游玩'+g.title)
    container.append(a)
  }
  if(g.kind==='windows'){
    const a=link(g,g.playUrl?'secondary download':'primary',true)
    a.append(icon('download'),g.playUrl?(game?'Windows 下载':'下载'):'下载游戏')
    a.setAttribute('aria-label','下载'+g.title)
    a.title='Windows ZIP · '+g.size+' MiB'
    container.append(a)
  }
  if(g.playUrl)container.classList.add('dual')
}
function cover(g){
  const box=el('div','art')
  const a=link(g,'poster')
  a.setAttribute('aria-label','打开'+g.title)
  const img=el('img')
  img.alt=g.title
  img.src=g.cover
  if(g.id==='longyou' && g.originalArt) img.className='framed'
  if(g.boardArt) img.className='board'
  a.append(img)
  if(g.titleArt){
    const lettering=el('img','lettering')
    lettering.alt=''
    lettering.src=g.titleArt
    a.append(lettering)
  }
  box.append(a,favorite(g))
  return box
}
function platform(g){
  const span=el('span','platform')
  if(g.playUrl)span.append(icon('screen'),'网页 / Windows')
  else if(g.kind==='windows')span.append(icon('windows'),'Windows')
  else{
    span.append(icon('screen'))
    if(g.touch)span.append(icon('phone'))
    span.append('网页')
  }
  return span
}
function card(g){
  const c=el('article','card')
  const info=el('div','info')
  const line=el('div','line')
  const title=el('h2')
  const titleLink=el('a','',g.title)
  titleLink.href='games/'+g.id+'/'
  title.append(titleLink)
  line.append(title, platform(g))
  const actions=el('div','actions')
  const more=el('a','secondary',g.playUrl?'详情':'查看详情')
  more.href=titleLink.href
  addLaunchers(actions,g)
  actions.append(more)
  info.append(line,el('div','category',g.category),el('p','summary',g.summary),actions)
  c.append(cover(g),info)
  return c
}
function grid(){
  const games=all.filter(g=>filter==='全部'||(filter==='收藏'?likes.has(g.id):filter==='在线游玩'?canPlay(g):g.kind==='windows'))
  $('#cards').classList.toggle('three',games.length>=3&&games.length!==4)
  $('#cards').replaceChildren(...games.map(card))
  $('#count').textContent=games.length
  if(!games.length) $('#cards').append(el('p','empty',filter==='收藏'?'还没有收藏。点击封面上的爱心，把喜欢的游戏留在这里。':'这个分类暂时没有游戏。'))
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===filter))
}
function home(){
  main.innerHTML='<section class="toolbar"><h1>游戏库 <span id="count"></span></h1><div class="tabs" aria-label="按类型筛选"></div></section><section id="cards"></section>'
  for(const name of ['全部','在线游玩','下载游玩','收藏']){
    const b=el('button')
    if(name==='收藏')b.append(icon('heart'))
    b.append(name)
    b.dataset.id=name
    b.onclick=()=>{filter=name;grid()}
    $('.tabs').append(b)
  }
  grid()
}
function detail(g){
  const back=el('a','back')
  back.append(icon('left'),'返回游戏库')
  back.href='./'
  const hero=el('div','hero')
  const intro=el('div','intro')
  const meta=el('div','meta')
  meta.append(platform(g),el('span','',g.category))
  const facts=el('div','facts')
  facts.textContent=[g.version,g.size?'Windows 下载 '+g.size+' MiB · ZIP':g.touch?'电脑 / 手机':'电脑浏览器'].filter(Boolean).join('　')
  const buttons=el('div','actions')
  addLaunchers(buttons,g)
  if(g.backup){
    const backup=el('a','secondary','备用链接')
    backup.href=g.backup
    backup.target='_blank'
    backup.rel='noopener noreferrer'
    buttons.append(backup)
  }
  intro.append(meta,el('h1','',g.title),el('p','',g.description||g.summary),facts,buttons)
  hero.append(cover(g),intro)
  main.append(back,hero)
  if(g.guide)main.append(el('h2','sectionTitle','游玩说明'),el('p','guide',g.guide))
  if(g.sha){
    const check=el('details'), label=el('summary','','文件校验值（SHA-256）')
    check.append(label,el('code','',g.sha))
    main.append(check)
  }
  if(g.shots.length){
    const shots=el('div','shots')
    for(const src of g.shots){
      const b=el('button'), img=el('img')
      img.alt=g.title+' 游戏截图'
      img.src=src
      img.loading='lazy'
      b.append(img)
      b.onclick=()=>{$('#lightbox img').src=src;$('#lightbox').showModal()}
      shots.append(b)
    }
    main.append(el('h2','sectionTitle','游戏截图'),shots)
    $('#lightbox').onclick=()=>$('#lightbox').close()
  }
}
if(game)detail(game)
else home()
window.addEventListener('storage',e=>{
  if(e.key===storageKey){likes=new Set(JSON.parse(e.newValue||'[]'));main.replaceChildren();game?detail(game):home()}
})
