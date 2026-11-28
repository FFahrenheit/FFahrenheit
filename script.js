(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Aurora: WebGL shader with curtain rays, starfield & ridge ---------- */
  const cvs = document.getElementById('aurora');
  const gl = cvs.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  let scrollY = 0;
  const mouse = { x: .5, y: .5, tx: .5, ty: .5 };
  // Each section retunes the sky: [edge colour, crown colour, accent]
  const palettes = {
    top: ['#3dffa0', '#7a4dff', '#2fd0ff'], about: ['#3dffa0', '#2fa8ff', '#5affd8'],
    experience: ['#2fe0ff', '#6a5bff', '#3dffa0'], research: ['#b06bff', '#ff4f9a', '#4fd0ff'],
    projects: ['#5dff8a', '#ffb347', '#2fd0ff'], skills: ['#2fe0ff', '#3dffa0', '#8b6bff'],
    education: ['#8b6bff', '#2fa8ff', '#3dffa0'], honors: ['#ff5fa8', '#8b4dff', '#ffd25f'],
    contact: ['#3dffa0', '#9b4dff', '#ff5fa8']
  };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  let cur = palettes.top.map(hex), target = cur.map(c => c.slice());

  if (gl) {
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision highp float;
uniform vec2 R;uniform float T,S;uniform vec2 M;uniform vec3 C0,C1,C2;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 curtain(vec2 uv,float base,float sp,float sc,vec3 ca,vec3 cb,float seed){
 float x=uv.x*sc+seed;
 float w=fbm(vec2(x*.6+T*sp,seed+T*.03));
 float line=base+(w-.5)*.55+sin(x*1.3+T*sp*2.)*.05;
 float d=uv.y-line;
 float rays=pow(fbm(vec2(x*9.+w*4.,T*.25+seed)),2.2)*1.9+.12;
 float fold=.6+.4*sin(x*3.+w*6.+T*.4);
 float up=exp(-max(d,0.)*mix(2.2,6.,rays))*smoothstep(-.03,.0,d);
 float body=up*rays*fold;
 float edge=exp(-abs(d)*38.)*.9*fold;
 vec3 col=mix(ca,cb,smoothstep(.0,.45,d));
 return col*(body+edge*ca.g*.6)+ca*edge*.35;}
void main(){
 vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 p=vec2(uv.x*asp,uv.y);
 p.x+=(M.x-.5)*.25;float sh=min(S,2.)*.05;
 vec3 sky=mix(vec3(.008,.012,.03),vec3(.02,.03,.07),uv.y);
 vec2 sg=floor(gl_FragCoord.xy/2.);float st=h(sg);
 float tw=.5+.5*sin(T*2.+st*80.);sky+=step(.9985,st)*tw*vec3(.8,.9,1.)*smoothstep(.15,.6,uv.y);
 vec3 a=vec3(0.);
 a+=curtain(p,.55+sh+(M.y-.5)*.06,.06,1.,C0,C1,0.);
 a+=curtain(p,.68+sh,.045,1.6,C2,C1,7.3)*.7;
 a+=curtain(p,.44+sh,.08,.7,C0,C2,13.1)*.45;
 a*=smoothstep(.0,.35,uv.y);
 vec3 col=sky+a*.85;
 // haze glow near horizon
 col+=C0*.06*exp(-uv.y*6.);
 // mountain ridge silhouette
 float rx=uv.x*asp*2.5;
 float ridge=.08+fbm(vec2(rx,1.))*.12+fbm(vec2(rx*4.,3.))*.03-sh*.4;
 float m=smoothstep(ridge+.002,ridge-.002,uv.y);
 col=mix(col,vec3(.01,.014,.03)+C0*.015,m);
 col=1.-exp(-col*1.6);
 col+=(h(gl_FragCoord.xy+T)-.5)*.015;
 gl_FragColor=vec4(col,1.);}`;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k);
    const u = { R: U('R'), T: U('T'), S: U('S'), M: U('M'), C0: U('C0'), C1: U('C1'), C2: U('C2') };
    const scale = .6; // render below native res; the soft look hides it and saves GPU
    const resize = () => { cvs.width = innerWidth * scale; cvs.height = innerHeight * scale; gl.viewport(0, 0, cvs.width, cvs.height); };
    resize(); addEventListener('resize', resize);
    let sSmooth = 0;
    const frame = now => {
      mouse.x += (mouse.tx - mouse.x) * .03; mouse.y += (mouse.ty - mouse.y) * .03;
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) cur[i][k] += (target[i][k] - cur[i][k]) * .025;
      sSmooth += (Math.min(scrollY / innerHeight, 4) - sSmooth) * .06;
      gl.uniform2f(u.R, cvs.width, cvs.height); gl.uniform1f(u.T, reduce ? 20 : now / 1000);
      gl.uniform1f(u.S, sSmooth); gl.uniform2f(u.M, mouse.x, mouse.y);
      gl.uniform3fv(u.C0, cur[0]); gl.uniform3fv(u.C1, cur[1]); gl.uniform3fv(u.C2, cur[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth; mouse.ty = 1 - e.clientY / innerHeight; });

  /* ---------- Dynamic navigation ---------- */
  const dock = document.getElementById('dock');
  const links = [...document.querySelectorAll('#dockLinks a')];
  const pill = document.getElementById('dockPill');
  const currentLabel = document.getElementById('dockCurrent');
  const progress = document.getElementById('progress');
  const rail = document.getElementById('rail');
  const sections = ['top', ...links.map(a => a.hash.slice(1))].map(id => document.getElementById(id));
  const accent = { about: '#3dffb5', experience: '#2fc7ff', research: '#9b6bff', projects: '#ffd25f', skills: '#2fc7ff', education: '#9b6bff', honors: '#ff5fa8', contact: '#3dffb5' };

  sections.slice(1).forEach(s => {
    const b = document.createElement('button');
    b.innerHTML = `<span>${s.id}</span>`; b.dataset.id = s.id;
    b.onclick = () => s.scrollIntoView({ behavior: 'smooth' });
    rail.appendChild(b);
  });
  const railBtns = [...rail.children];

  const movePill = a => {
    if (!a) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1; pill.style.left = a.offsetLeft + 'px'; pill.style.width = a.offsetWidth + 'px';
  };
  let active = null;
  const activeLink = () => links.find(l => l.hash === '#' + active);
  function setActive(id) {
    if (id === active) return; active = id;
    const a = activeLink();
    links.forEach(l => l.classList.toggle('active', l === a));
    railBtns.forEach(b => b.classList.toggle('active', b.dataset.id === id));
    document.documentElement.style.setProperty('--pill', accent[id] || '#3dffb5');
    movePill(a);
    currentLabel.textContent = a ? a.textContent : 'Home';
    target = (palettes[id] || palettes.top).map(hex);
  }
  links.forEach(l => l.addEventListener('mouseenter', () => movePill(l)));
  document.getElementById('dockLinks').addEventListener('mouseleave', () => movePill(activeLink()));

  function onScroll() {
    scrollY = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
    dock.classList.toggle('scrolled', scrollY > 40);
    let id = 'top';
    for (const s of sections) if (s.getBoundingClientRect().top < innerHeight * .4) id = s.id;
    if (scrollY >= max - 4) id = 'contact';
    setActive(id);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => movePill(activeLink()));
  onScroll();

  // Mobile full-screen menu
  const menu = document.getElementById('dockMenu'), sheet = document.getElementById('sheet');
  [...sheet.children].forEach((a, i) => a.style.setProperty('--i', i));
  const toggle = open => {
    sheet.classList.toggle('open', open); menu.setAttribute('aria-expanded', open);
    sheet.setAttribute('aria-hidden', !open); document.body.style.overflow = open ? 'hidden' : '';
  };
  menu.onclick = () => toggle(!sheet.classList.contains('open'));
  sheet.querySelectorAll('a').forEach(a => a.onclick = () => toggle(false));
  addEventListener('keydown', e => e.key === 'Escape' && toggle(false));

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });

  /* ---------- Glass spotlight + subtle tilt ---------- */
  document.querySelectorAll('.glass').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      el.style.setProperty('--mx', x + 'px'); el.style.setProperty('--my', y + 'px');
      if (el.hasAttribute('data-tilt') && !reduce)
        el.style.transform = `perspective(900px) rotateX(${(y / r.height - .5) * -4}deg) rotateY(${(x / r.width - .5) * 4}deg)`;
    });
    el.addEventListener('pointerleave', () => el.style.transform = '');
  });

  /* ---------- Clock & year ---------- */
  const clock = document.getElementById('clock');
  const tick = () => clock.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Helsinki', hour: '2-digit', minute: '2-digit' }).format(new Date());
  tick(); setInterval(tick, 15000);
  document.getElementById('year').textContent = new Date().getFullYear();
})();
