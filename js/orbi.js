// Orbi do Cáliber OS: esfera de partículas em WebGL, sem biblioteca.
// Se o aparelho não tiver WebGL, fica a imagem de metal que já está no cartão.
(() => {
  const tela = document.querySelector('.orbi');
  const g = tela.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!g) return;
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const N = innerWidth < 820 ? 32000 : 60000;

  // quatro cascas quase esféricas, cada uma deslocada e ondulando no seu ritmo:
  // onde uma passa sobre a outra nasce uma borda acesa, como pétalas
  const VS = `
  attribute vec3 p; attribute float s;
  uniform float t, d, l; uniform vec2 m; uniform float f;
  varying float a;
  float o(vec3 v){ return sin(v.x)*cos(v.y)+sin(v.y)*cos(v.z)+sin(v.z)*cos(v.x); }
  mat3 gira(float a, float b){
    float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    return mat3(ca,0.,-sa, 0.,1.,0., sa,0.,ca)*mat3(1.,0.,0., 0.,cb,sb, 0.,-sb,cb);
  }
  void main(){
    float c = floor(s), r = fract(s), fase = c*2.4;
    mat3 R = gira(t*(.10+c*.03)*(mod(c,2.)*2.-1.)+m.x*.6+fase, .4+c*.5+m.y*.45);
    float n = o(p*1.35+vec3(fase,t*.21,t*.15-fase));
    float n2 = o(p*2.7+vec3(t*.16,fase*1.7,-t*.19)+n*.6);
    float raio = .9+c*.035+(n*.07+n2*.032)*(1.+f*.5);
    vec3 desvio = .075*vec3(sin(fase*1.3+t*.17),cos(fase*2.1+t*.13),0.)*step(.5,c);
    vec3 v = R*p*raio+desvio;
    vec3 nr = R*p;
    vec2 q = v.xy-m*vec2(1.,-1.)*.95; v += nr*f*.13*exp(-dot(q,q)*6.);
    float borda = 1.-abs(nr.z);
    float solta = step(2.5,c);
    // a casca de fora só aparece em manchas, pontilhada
    float mancha = smoothstep(-.1,.9,o(p*1.7+vec3(t*.1,fase,2.)));
    a = .016+.56*pow(borda,2.2)+1.2*pow(borda,8.);
    a *= mix(1.,mancha*1.5,solta)*(.72+.28*sin(r*91.+t*(.5+r)));
    a *= .55+.45*smoothstep(-1.1,1.,n2+n*.6);
    float faisca = step(.992,r);
    a += faisca*(.42+.3*sin(r*4000.+t*2.));
    float z = 1./(3.1-v.z*.5);
    gl_Position = vec4(v.xy*z*2.3, 0., 1.);
    gl_PointSize = d*l*(1.25+solta*.25+faisca*.75)*(z*3.);
  }`;
  const FS = `precision mediump float; varying float a;
  void main(){ float r=length(gl_PointCoord-.5); float k=a*smoothstep(.5,.18,r); gl_FragColor=vec4(vec3(1.,.98,.94)*k,k*.6); }`;

  const prog = g.createProgram();
  for (const [tipo, fonte] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) {
    const s = g.createShader(tipo);
    g.shaderSource(s, fonte); g.compileShader(s); g.attachShader(prog, s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(s)); return; }
  }
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
  g.useProgram(prog);

  // pontos espalhados por igual na esfera
  const dados = new Float32Array(N * 4), ouro = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0, M = N / 4; i < N; i++) {
    const c = i % 4, k = (i - c) / 4;
    const y = 1 - (k + .5) / M * 2, r = Math.sqrt(1 - y * y), w = k * ouro;
    dados.set([Math.cos(w) * r, y, Math.sin(w) * r, c + Math.random() * .999], i * 4);
  }
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, dados, g.STATIC_DRAW);
  for (const [nome, n, desl] of [['p', 3, 0], ['s', 1, 12]]) {
    const a = g.getAttribLocation(prog, nome);
    g.enableVertexAttribArray(a); g.vertexAttribPointer(a, n, g.FLOAT, false, 16, desl);
  }
  g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
  const u = n => g.getUniformLocation(prog, n), ut = u('t'), ud = u('d'), ul = u('l'), um = u('m'), uf = u('f');

  const medir = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5), l = Math.max(1, Math.round(tela.clientWidth * dpr));
    if (tela.width === l) return;
    tela.width = tela.height = l;
    g.viewport(0, 0, l, l);
    g.uniform1f(ud, dpr); g.uniform1f(ul, Math.max(.75, Math.min(1.25, tela.clientWidth / 380)));
  };
  let x = 0, y = 0, ax = 0, ay = 0, f = 0, af = 0, tempo = 14, antes = 0, vivo = false;
  const desenhar = () => {
    medir();
    g.clear(g.COLOR_BUFFER_BIT);
    g.uniform1f(ut, tempo); g.uniform2f(um, x, y); g.uniform1f(uf, f);
    g.drawArrays(g.POINTS, 0, N);
  };
  const quadro = agora => {
    if (!vivo) return;
    const dt = Math.min(.05, (agora - antes) / 1000 || 0); antes = agora;
    const k = Math.min(1, dt * 3.5);
    x += (ax - x) * k; y += (ay - y) * k; f += (af - f) * k;
    tempo += dt * (1 + f * .8);
    desenhar();
    requestAnimationFrame(quadro);
  };
  desenhar();
  tela.parentElement.classList.add('com-orbi');
  new ResizeObserver(() => { if (!vivo) desenhar(); }).observe(tela);
  if (calmo) return;
  const cartao = tela.parentElement;
  cartao.addEventListener('pointermove', e => {
    const r = tela.getBoundingClientRect();
    ax = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
    ay = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
    af = 1;
  });
  cartao.addEventListener('pointerleave', () => { ax = ay = af = 0; });
  new IntersectionObserver(([i]) => {
    if (i.isIntersecting === vivo) return;
    vivo = i.isIntersecting;
    if (vivo) requestAnimationFrame(quadro);
  }).observe(tela);
})();
