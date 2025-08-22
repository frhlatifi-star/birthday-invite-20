// --- helpers ---
const $ = s => document.querySelector(s);

const cover = $('#cover');
const card = $('#card');
const confetti = $('#confetti');
const musicEl = $('#music');
const rsvpBtn = $('#rsvpBtn');
const calBtn = $('#calendarBtn');
const shareBtn = $('#shareBtn');

let opened = false;

// --- open action ---
cover.addEventListener('click', async () => {
  if (opened) return;
  opened = true;

  // animate cover out
  cover.style.transform = 'scale(.98) translateY(6px) rotateX(10deg)';
  cover.style.opacity = '0';
  setTimeout(()=> cover.style.display='none', 600);

  // play music via WebAudio (no external file)
  startMusic();

  // confetti
  burstConfetti();

});

// --- tilt/parallax ---
card.addEventListener('mousemove', (e) => {
  const rect = card.getBoundingClientRect();
  const cx = e.clientX - rect.left - rect.width/2;
  const cy = e.clientY - rect.top - rect.height/2;
  const rx = (cy / rect.height) * -6;
  const ry = (cx / rect.width) * 6;
  card.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg)`;
});
card.addEventListener('mouseleave', () => {
  card.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
});

// --- simple RSVP (editable) ---
rsvpBtn.addEventListener('click', () => {
  const name = prompt('اسم شما برای لیست مهمان‌ها؟');
  if (!name) return;
  const msg = `سلام، حضورم در جشن ۲۰ سالگی رو تأیید می‌کنم. — ${name}`;
  const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
});

// --- Add to Calendar (.ics) ---
calBtn.addEventListener('click', () => {
  // Customize: local time Asia/Qatar (UTC+3) example
  const dtStart = '20251114T153000'; // 18:30 AST = 15:30 UTC
  const dtEnd   = '20251114T183000'; // 21:30 AST = 18:30 UTC
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SmartPrintStudio//InteractiveCard//FA',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:' + Date.now() + '@invite',
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z',
    'DTSTART:' + dtStart + 'Z',
    'DTEND:' + dtEnd + 'Z',
    'SUMMARY:جشن تولد ۲۰ سالگی',
    'DESCRIPTION:منتظر دیدار شما هستیم!',
    'LOCATION:کافه گالری روژ، سالن باغ',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], {type:'text/calendar'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '20th-birthday.ics';
  a.click();
  URL.revokeObjectURL(a.href);
});

// --- Share ---
shareBtn.addEventListener('click', async () => {
  const shareData = {
    title: 'دعوت‌نامه تولد ۲۰ سالگی',
    text: 'با یک کلیک کارت موزیکال را ببین!',
    url: location.href
  };
  if (navigator.share) {
    try { await navigator.share(shareData); } catch {}
  } else {
    await navigator.clipboard.writeText(location.href);
    shareBtn.textContent = 'لینک کپی شد';
    setTimeout(()=> shareBtn.textContent='اشتراک‌گذاری لینک', 1800);
  }
});

// --- WebAudio music: soft arpeggio loop ---
let audioCtx;
function startMusic(){
  try{
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const bpm = 84;
    const beat = 60 / bpm;
    const now = audioCtx.currentTime + .05;

    // A minor pad + arpeggio
    const notes = [220, 261.63, 329.63, 440]; // A, C, E, A
    for (let i=0; i<32; i++){
      const t = now + i * beat/2;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      gain.gain.value = 0;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + beat/2);

      osc.type = i % 8 === 0 ? 'triangle' : 'sine';
      osc.frequency.value = notes[i % notes.length];
      const lfo = audioCtx.createOscillator(); // gentle vibrato
      const lfoGain = audioCtx.createGain();
      lfo.frequency.value = 5.2; lfoGain.gain.value = 6;
      lfo.connect(lfoGain).connect(osc.frequency);

      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t); osc.stop(t + beat/2);
      lfo.start(t); lfo.stop(t + beat/2);
    }

    // soft pad
    const pad = audioCtx.createOscillator();
    const padGain = audioCtx.createGain();
    pad.type = 'sine';
    pad.frequency.value = 220;
    padGain.gain.value = 0.0001;
    pad.connect(padGain).connect(audioCtx.destination);
    pad.start(now);
    padGain.gain.exponentialRampToValueAtTime(0.06, now + 2);
    padGain.gain.exponentialRampToValueAtTime(0.0001, now + 16);
    setTimeout(startMusic, 16000); // loop
  }catch(e){ console.log(e) }
}

// --- Confetti ---
function burstConfetti(){
  const ctx = confetti.getContext('2d');
  const {width, height} = confettiRect();
  confetti.width = width; confetti.height = height;
  const pieces = Array.from({length: 140}, () => ({
    x: Math.random()*width,
    y: -20 - Math.random()*height*0.3,
    r: 3 + Math.random()*5,
    vx: -1 + Math.random()*2,
    vy: 1 + Math.random()*2.5,
    rot: Math.random()*Math.PI*2
  }));
  let t = 0;
  const colors = ['#f0c7b6','#d8a596','#e8dacd','#caa08f','#f6e7dc'];
  (function loop(){
    t++;
    ctx.clearRect(0,0,width,height);
    pieces.forEach(p=>{
      p.x += p.vx;
      p.y += p.vy + Math.sin((p.x+p.y+t)/20)*0.3;
      p.rot += 0.05;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = colors[Math.floor(Math.random()*colors.length)];
      ctx.fillRect(-p.r, -p.r, p.r*2, p.r*2);
      ctx.restore();
    });
    if (t < 320) requestAnimationFrame(loop);
  })();
}
function confettiRect(){
  const rect = card.getBoundingClientRect();
  return {width: rect.width, height: rect.height};
}
window.addEventListener('resize', ()=>{
  const ctx = confetti.getContext('2d');
  const {width, height} = confettiRect();
  confetti.width = width; confetti.height = height;
});
