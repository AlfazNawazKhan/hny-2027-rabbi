const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections = $$('main section'), story = sections.slice(1), nav = $('nav');

// Timeline
for (let y = 2016; y <= 2027; y++) {
  const note = y === 2016 ? 'The beginning' : y === 2027 ? 'A new chapter' : '';
  $('.timeline').insertAdjacentHTML('beforeend',
    `<li style="--i:${y - 2016}" class="${y === 2016 ? 'first' : y === 2027 ? 'last' : ''}"><span>${y}</span>${note && `<small>${note}</small>`}</li>`);
}

// Scroll reveal
const reveal = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) e.target.classList.add('in');
}), { threshold: .2 });

// Enter and replay
$('#enter').onclick = () => {
  story.forEach(s => s.hidden = false);
  nav.hidden = false;
  document.body.style.overflow = '';
  $$('.r').forEach(el => reveal.observe(el));
  $('#story').scrollIntoView({ behavior: 'smooth' });
};
$('#replay').onclick = () => location.reload();
history.scrollRestoration = 'manual';
scrollTo(0, 0);
document.body.style.overflow = 'hidden';

// Progress dots
sections.forEach(s => {
  const b = document.createElement('button');
  b.setAttribute('aria-label', 'Go to ' + s.id);
  b.onclick = () => s.scrollIntoView({ behavior: 'smooth' });
  nav.append(b);
});
addEventListener('scroll', () => {
  let at = 0;
  sections.forEach((s, i) => { if (!s.hidden && s.getBoundingClientRect().top < innerHeight / 2) at = i; });
  [...nav.children].forEach((b, i) => b.setAttribute('aria-current', i === at));
}, { passive: true });

// Desktop cursor
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  $('.cursor').style.opacity = 1;
  $('.cursor').style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
});

// Particles and bursts
const canvas = $('canvas'), ctx = canvas.getContext('2d');
let w, h, dots = [], sparks = [];
function resize() {
  const d = Math.min(devicePixelRatio, 2);
  w = innerWidth; h = innerHeight;
  canvas.width = w * d; canvas.height = h * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  dots = Array.from({ length: w < 700 ? 40 : 90 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.4 + .3, v: Math.random() * .25 + .05 }));
  draw();
}
function dot(x, y, r, a) {
  ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
function draw() {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#D4AF37';
  dots.forEach(p => { if (!still) p.y = (p.y - p.v + h) % h; dot(p.x, p.y, p.r, .5); });
  sparks = sparks.filter(p => p.life > 0);
  sparks.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .025; p.vx *= .98; p.life -= .012; dot(p.x, p.y, 1.5, Math.max(p.life, 0)); });
}
function burst() {
  if (still) return;
  const x = w * (.2 + Math.random() * .6), y = h * (.15 + Math.random() * .3);
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * 6.28, s = Math.random() * 3 + .5;
    sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1 });
  }
}
addEventListener('resize', resize);
resize();
if (!still) (function loop() { draw(); requestAnimationFrame(loop); })();

// Countdown: midnight in Asia/Dhaka (UTC+6)
const target = Date.parse('2027-01-01T00:00:00+06:00');
let seen = false, ticks = 0;
function tick() {
  const s = Math.max(0, Math.floor((target - Date.now()) / 1000)), party = s === 0;
  $('#reveal h2').innerHTML = party ? 'Happy<br>New Year' : 'Almost there';
  $('.count').hidden = party;
  $('.count').innerHTML = [['days', s / 86400], ['hours', s / 3600 % 24], ['minutes', s / 60 % 60], ['seconds', s % 60]]
    .map(([k, v]) => `<div><b>${String(Math.floor(v)).padStart(2, '0')}</b>${k}</div>`).join('');
  if (seen && party && ticks++ % 3 === 0) burst();
}
tick();
setInterval(tick, 1000);
new IntersectionObserver(([e]) => {
  seen = e.isIntersecting;
  if (seen) { $('#reveal').classList.add('in'); burst(); }
}, { threshold: .4 }).observe($('#reveal'));

// Music: generated in the browser, starts only on click
let audio;
$('.music').onclick = async () => {
  const play = $('.music').getAttribute('aria-pressed') !== 'true';
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    [130.81, 196, 261.63, 329.63].forEach(f => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f; g.gain.value = .018;
      o.connect(g).connect(audio.destination); o.start();
    });
  }
  await (play ? audio.resume() : audio.suspend());
  $('.music').setAttribute('aria-pressed', play);
  $('.music').textContent = play ? '❚❚ Pause music' : '▶ Play music';
};

// Year dial behind the opening
$('.dial').innerHTML = Array.from({ length: 12 }, (_, i) => `<span style="--a:${i * 30}deg">${2016 + i}</span>`).join('');

// Timeline: walks through the years once, then any year can be tapped
const years = $$('.timeline li');
let walk;
function pick(i) {
  years.forEach((li, n) => { li.classList.toggle('lit', n <= i); li.classList.toggle('on', n === i); });
  $('#yr').textContent = 2016 + i;
  $('#yn').textContent = i === 0 ? 'The beginning' : i === 11 ? 'A new chapter' : `Year ${i + 1} of this friendship`;
}
years.forEach((li, i) => {
  li.tabIndex = 0;
  li.onclick = li.onkeydown = e => {
    if (e.type === 'keydown' && e.key !== 'Enter') return;
    clearInterval(walk); pick(i);
  };
});
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  if (still) return pick(11);
  let i = 0; pick(0);
  walk = setInterval(() => { pick(++i); if (i === 11) clearInterval(walk); }, 450);
}, { threshold: .4 }).observe($('.timeline'));

// Open the letter
$('#open').onclick = () => {
  $('#open').hidden = true;
  $('article').hidden = false;
  $('#message').scrollIntoView({ behavior: 'smooth' });
  burst();
};
