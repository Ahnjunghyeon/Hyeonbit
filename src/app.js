
const projects = %%PROJECTS%%;
const $ = selector => document.querySelector(selector);
const stage = $('.scene');
const sequence = $('.sequence');
const inside = $('.inside');
const line = $('.progress i');
const percent = $('.percent');
const stepLabel = $('.step');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.max(0, Math.min(1, value));
const range = (p, start, end) => clamp((p - start) / (end - start));
const ease = value => value * value * (3 - 2 * value);
let scheduled = false;

const art = $('.art');
const poster = $('.poster-content');
const title = $('.poster-title');
const vibeCard = $('.browser-hi');
const titleMetrics = document.createElement('canvas').getContext('2d');

function fitPosterTitle(portrait) {
 const style = getComputedStyle(title);
 titleMetrics.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
 const glyphs = titleMetrics.measureText(title.textContent);
 const scaleX = art.clientWidth * (portrait ? .99 : .96) / title.offsetWidth;
 const scaleY = art.clientHeight * (portrait ? .48 : .54) / (glyphs.actualBoundingBoxAscent + glyphs.actualBoundingBoxDescent);
 title.style.setProperty('--title-x', scaleX);
 title.style.setProperty('--title-y', scaleY);
}
function draw() {
 scheduled = false;
 const height = stage.clientHeight;
 const width = stage.clientWidth;
 const distance = Math.max(1, sequence.offsetHeight - height);
 const progress = clamp(-sequence.getBoundingClientRect().top / distance);
 const p = reduced.matches ? 0 : progress;
 const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
 fitPosterTitle(portrait);
 const zoom = range(p, 0, .84);
 const travel = ease(range(p, 0, .64));
 const pivotX = portrait ? .25 : .253;
 const pivotY = .217;
 const driftX = width * (.5 - pivotX) * travel;
 const driftY = (height / 2 - art.offsetTop - art.offsetHeight * pivotY) * travel;
 vibeCard.style.transformOrigin = `${pivotX * 100}% ${pivotY * 100}%`;
 vibeCard.style.transform = `translate(${driftX}px,${driftY}px) rotate(${travel * 9}deg) scale(${Math.pow(portrait ? 5 : 7, zoom)})`;
 vibeCard.style.opacity = 1 - ease(range(p, .52, .82));
 poster.style.transform = `translateY(${-p * 19}%)`;
 poster.style.opacity = 1 - ease(range(p, .01, .42));
 poster.dataset.weatherHidden = String(p >= .36);
 const arrival=ease(range(p,.59,.96));
 inside.style.opacity = arrival;
 inside.dataset.weatherHidden = String(arrival < .96);
 inside.style.transform = 'scale(' + (.92 + .08 * arrival) + ')';
 line.style.transform = 'scaleX(' + p + ')';
 percent.textContent = String(Math.round(p * 100)).padStart(2, '0') + ' / 100';
 stepLabel.textContent = p < .42 ? '스크롤로 작업실 들어가기' : p < .78 ? '작업실로 들어가는 중' : 'Workroom';
 if (distance > 1 && window.scrollY <= distance + height) document.dispatchEvent(new Event('weather-layout'));
}
function schedule() {
 if (scheduled) return;
 scheduled = true;
 requestAnimationFrame(draw);
}
addEventListener('scroll', schedule, {passive:true});
addEventListener('resize', schedule);
reduced.addEventListener('change', schedule);
draw();

const grid = $('.grid');
for (const project of projects.slice(0, 3)) {
 const image = document.createElement('img');
 image.src = project.image;
 image.alt = '';
 $('.inside-previews').append(image);
}
const dialog = $('#details');
let opener;
function link(label, url) {
 const anchor = document.createElement('a');
 anchor.textContent = label + ' ↗';
 anchor.href = url;
 anchor.target = '_blank';
 anchor.rel = 'noopener noreferrer';
 return anchor;
}
function openProject(project, card) {
 opener = card;
 $('#detail-title').textContent = project.title;
 $('.detail-type').textContent = project.type;
 $('.detail-text').textContent = project.description;
 $('.dialog-poster').src = project.image;
 const actions = [];
 if (project.url) actions.push(link('바로 체험하기', project.url));
 if (project.guide) actions.push(link('가이드 열기', project.guide));
 for (const download of project.downloads ?? []) {
  if (download.unavailable) {
   const notice = document.createElement('span');
   notice.textContent = download.label + ' · 파일 준비 중';
   actions.push(notice);
   continue;
  }
  const target = link(download.label, download.href);
  if (download.href.startsWith('/')) {
   target.removeAttribute('target');
   target.download = download.filename;
  }
  actions.push(target);
 }
 $('.dialog-links').replaceChildren(...actions);
 dialog.showModal();
}
$('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => opener?.focus());
const requestedProject = new URLSearchParams(location.search).get('project');
for (const project of projects) {
 const card = document.createElement('button');
 card.className = 'card';
 card.type = 'button';
 card.dataset.kind = project.kind;
 card.innerHTML = '<span class="cover"><img loading="lazy" alt=""><span class="arrow" aria-hidden="true">↗</span></span><span class="type"></span><strong></strong><span class="desc"></span>';
 const cover = card.querySelector('.cover');
 cover.id = 'weather-card-' + project.id;
 cover.dataset.weatherSurface = 'frame';
 card.querySelector('img').src = project.image;
 card.querySelector('strong').textContent = project.title;
 card.querySelector('.type').textContent = project.type;
 card.querySelector('.desc').textContent = project.summary;
 card.addEventListener('click', () => openProject(project, card));
 grid.append(card);
 if (project.id === requestedProject) openProject(project, card);
}
for (const filter of document.querySelectorAll('.filters button')) {
 filter.addEventListener('click', () => {
  for (const button of document.querySelectorAll('.filters button')) button.setAttribute('aria-pressed', button === filter);
  for (const card of grid.children) card.hidden = filter.dataset.filter !== 'all' && card.dataset.kind !== filter.dataset.filter;
  document.dispatchEvent(new Event('weather-layout'));
 });
}
const seasons = {
 spring:{name:'봄',weather:'벚꽃'}, summer:{name:'여름',weather:'비'},
 autumn:{name:'가을',weather:'낙엽'}, winter:{name:'겨울',weather:'눈'}
};
const month = Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',month:'numeric'}).format(new Date()));
const initialSeason = ['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'][month-1];
const seasonButtons = [...document.querySelectorAll('.season-picker button')];
const weatherCanvas = $('.play-weather-layer');
let weatherScene, season;
let running = true;

function syncWeather(){
 weatherCanvas.dataset.suspended = String(dialog.open);
 weatherScene?.run(running, dialog.open);
 const toggle=$('.weather-toggle');
 const clear=$('.weather-clear');
 toggle.textContent=running?'멈춤':'재생';
 toggle.setAttribute('aria-pressed',String(!running));
 toggle.setAttribute('aria-label',seasons[season].weather+(running?' 멈추기':' 다시 내리기'));
 toggle.title=toggle.getAttribute('aria-label');
 clear.textContent=season==='summer'?'물 비우기':'쓸기';
 clear.setAttribute('aria-label',season==='summer'?'고인 빗물 흘리기':'쌓인 '+seasons[season].weather+' 치우기');
 clear.title=clear.getAttribute('aria-label');
}
function selectSeason(next){
 if(next===season) return;
 weatherScene?.destroy();
 season=next;
 document.documentElement.dataset.season=season;
 for(const button of seasonButtons) button.setAttribute('aria-pressed',String(button.dataset.season===season));
 $('.season-name').textContent=season.charAt(0).toUpperCase() + season.slice(1);
 weatherScene=HyeonWeather.createWeatherScene(weatherCanvas, document.body, season);
 syncWeather();
}
seasonButtons.forEach(button=>button.addEventListener('click',()=>selectSeason(button.dataset.season)));
$('.weather-toggle').addEventListener('click',()=>{running=!running;syncWeather();});
$('.weather-clear').addEventListener('click',()=>weatherScene?.clear());
document.addEventListener('weather-layout',()=>weatherScene?.remeasure());
new MutationObserver(syncWeather).observe(dialog,{attributes:true,attributeFilter:['open']});
selectSeason(initialSeason);
