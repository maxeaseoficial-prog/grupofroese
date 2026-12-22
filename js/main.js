(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const raiz = document.documentElement;
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const telas = $$('.tela');

  // ordem dos itens que entram em sequência
  for (const grupo of ['.numeros div', '.paineis article'])
    $$(grupo).forEach((el, i) => el.style.setProperty('--i', i));

  // ---- menu do celular
  const botaoMenu = $('.abre-menu');
  const menu = aberto => {
    raiz.classList.toggle('menu-aberto', aberto);
    botaoMenu.setAttribute('aria-expanded', aberto);
    botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
  };
  botaoMenu.onclick = () => menu(!raiz.classList.contains('menu-aberto'));
  $$('#menu a').forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

  const links = $$('#menu a');

  // ---- cor do topo, conforme a seção que está atrás dele
  let pontosY = [], ultimo = '';
  const medirTelas = () => { pontosY = telas.map(t => t.offsetTop); ultimo = ''; topo(); };
  const naAltura = y => { let i = pontosY.length - 1; while (i > 0 && pontosY[i] > y) i--; return telas[i]; };
  const topo = () => {
    const sob = naAltura(scrollY + 40), vista = naAltura(scrollY + innerHeight * .45), inicio = scrollY < 30;
    const chave = sob.id + vista.id + inicio;
    if (chave === ultimo) return;
    ultimo = chave;
    raiz.classList.toggle('topo-claro', sob.classList.contains('clara'));
    raiz.classList.toggle('no-inicio', inicio);
    links.forEach(a => a.classList.toggle('aqui', a.hash === '#' + vista.id));
  };
  addEventListener('scroll', topo, { passive: true });
  addEventListener('resize', medirTelas);
  addEventListener('load', medirTelas);
  medirTelas();

  // ---- rolagem com inércia leve no mouse e no trackpad: segue livre, só amacia a chegada
  if (!calmo && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    let alvo = 0, pos = 0, antes = 0, rodando = false;
    const passo = t => {
      const dt = Math.min(.05, (t - antes) / 1000); antes = t;
      pos += (alvo - pos) * (1 - Math.exp(-dt * 9));
      if (Math.abs(alvo - pos) < .4) { pos = alvo; rodando = false; }
      scrollTo({ top: pos, behavior: 'instant' });
      if (rodando) requestAnimationFrame(passo);
    };
    const parar = () => { rodando = false; };
    addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || raiz.classList.contains('menu-aberto')) return;
      e.preventDefault();
      if (!rodando) { pos = alvo = scrollY; antes = performance.now(); }
      const passoLinha = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1;
      alvo = Math.max(0, Math.min(raiz.scrollHeight - innerHeight, alvo + e.deltaY * passoLinha));
      if (!rodando) { rodando = true; requestAnimationFrame(passo); }
    }, { passive: false });
    // teclado, barra de rolagem e links do menu assumem o controle
    addEventListener('keydown', parar);
    addEventListener('pointerdown', parar);
  }

  // ---- vídeos: tocam só na tela visível; data-volta marca onde o laço recomeça
  $$('video[data-volta]').forEach(v => v.addEventListener('ended', () => {
    v.currentTime = +v.dataset.volta;
    v.play().catch(() => {});
  }));

  // ---- curvas da logo em linhas finas de luz
  const curvas = $$('.curvas').map(tela => {
    const x = tela.getContext('2d');
    let l, a, vivo = false, px = 0, py = 0, ax = 0, ay = 0;
    const medir = () => {
      const d = 1;
      l = tela.clientWidth; a = tela.clientHeight;
      tela.width = l * d; tela.height = a * d;
      x.setTransform(d, 0, 0, d, 0, 0);
    };
    const desenhar = t => {
      px += (ax - px) * .04; py += (ay - py) * .04;
      x.clearRect(0, 0, l, a);
      const luz = x.createLinearGradient(0, a, l, 0);
      luz.addColorStop(0, 'rgba(217,178,99,0)');
      luz.addColorStop(.55, 'rgba(217,178,99,.75)');
      luz.addColorStop(1, 'rgba(244,239,230,0)');
      x.strokeStyle = luz;
      for (let i = 0; i < 16; i++) {
        const k = i / 15, onda = Math.sin(t / 3200 + k * 2.6) * a * .06;
        x.globalAlpha = .1 + .35 * Math.sin(k * Math.PI);
        x.lineWidth = i % 5 ? .7 : 1.3;
        x.beginPath();
        x.moveTo(-20, a * (1.02 - k * .16) + onda);
        x.bezierCurveTo(l * (.34 + k * .05) + px * 40, a * (1.06 - k * .3) - onda + py * 30,
          l * (.5 + k * .08) + px * 60, a * (.62 - k * .34) + onda,
          l + 20, a * (.34 - k * .42) - onda);
        x.stroke();
      }
    };
    const quadro = t => { if (vivo) { desenhar(t); requestAnimationFrame(quadro); } };
    medir(); desenhar(0);
    addEventListener('resize', () => { medir(); desenhar(performance.now()); });
    addEventListener('pointermove', e => { ax = e.clientX / innerWidth - .5; ay = e.clientY / innerHeight - .5; }, { passive: true });
    return { tela, ligar(v) { if (calmo || v === vivo) return; vivo = v; if (v) requestAnimationFrame(quadro); } };
  });

  // ---- a logo 3D acompanha o cursor de leve
  const logo = $('.logo3d video');
  if (!calmo && matchMedia('(hover:hover)').matches) {
    logo.style.transition = 'transform .9s cubic-bezier(.2,.75,.2,1)';
    $('#inicio').addEventListener('pointermove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      logo.style.transform = `perspective(1200px) rotateY(${x * 10}deg) rotateX(${-y * 8}deg) translate(${x * 18}px,${y * 14}px)`;
    });
  }

  // ---- entrada de cada tela
  const observador = new IntersectionObserver(itens => itens.forEach(({ target, isIntersecting }) => {
    curvas.forEach(c => { if (target.contains(c.tela)) c.ligar(isIntersecting); });
    const v = $('video', target);
    if (v && !calmo) {
      if (!isIntersecting) v.pause();
      else if (!v.ended) v.play().catch(() => {});
    }
    if (!isIntersecting) return;
    if (target.classList.contains('on')) return;
    target.classList.add('on');
  }), { threshold: .3 });
  telas.forEach(t => observador.observe(t));

  // ---- logo desmembrada: balança de leve, inclina com o mouse e abre as peças quando ele passa por cima.
  // As linhas dos pilares acompanham cada peça.
  const secao = $('#o-grupo'), pecas = $('.pecas'), ligas = $('.ligas'), filme = $('video', pecas);
  const ABERTA = 2.3, MONTADA = 3.2, P = 1100;
  let ry = 0, rx = 0, pontos = [];
  const tracar = () => pontos.forEach(p => {
    // mesma conta de perspectiva que o CSS aplica no vídeo
    const y = p.y * Math.cos(rx), z = p.y * Math.sin(rx);
    const e = P / (P - (z * Math.cos(ry) - p.x * Math.sin(ry)));
    const x1 = p.cx + (p.x * Math.cos(ry) + z * Math.sin(ry)) * e, y1 = p.cy + y * e;
    const alt = Math.abs(p.y2 - y1), dobra = Math.max(x1, p.x2 - alt - 24);
    p.c.setAttribute('cx', x1); p.c.setAttribute('cy', y1);
    p.l.setAttribute('d', `M${x1} ${y1}L${dobra} ${y1}L${Math.min(p.x2, dobra + alt)} ${p.y2}L${p.x2} ${p.y2}`);
  });
  const ligar = () => {
    if (getComputedStyle(ligas).display === 'none') return pontos = [];
    const itens = $$('.pilares li');
    if (!ligas.children.length) ligas.innerHTML = itens.map(() => '<circle r="3.5"/><path pathLength="1"/>').join('');
    const s = secao.getBoundingClientRect(), v = pecas.getBoundingClientRect();
    pontos = itens.map((li, i) => {
      const r = $('h3', li).getBoundingClientRect();
      return {
        cx: v.left - s.left + v.width / 2, cy: v.top - s.top + v.height / 2,
        x: v.width * (li.dataset.x - .5), y: v.height * (li.dataset.y - .5),
        x2: r.left - s.left - 14, y2: r.top - s.top + r.height / 2,
        c: ligas.children[i * 2], l: ligas.children[i * 2 + 1]
      };
    });
    tracar();
  };
  new ResizeObserver(ligar).observe(secao);
  document.fonts.ready.then(ligar);

  if (!calmo) {
    let visivel = false, mx = null, my = 0, sobre = false, antes = 0, montou = false;
    const quadro = t => {
      if (!visivel) return;
      const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t;
      montou ||= filme.currentTime > MONTADA;
      const pronta = filme.ended || filme.currentTime > MONTADA;
      const ay = mx === null ? Math.sin(t / 1500) * .1 : mx * .42, ax = mx === null ? Math.sin(t / 2100) * .04 : -my * .3;
      ry += ((pronta || sobre ? ay : 0) - ry) * Math.min(1, dt * 5);
      rx += ((pronta || sobre ? ax : 0) - rx) * Math.min(1, dt * 5);
      filme.style.transform = `perspective(${P}px) rotateY(${ry}rad) rotateX(${rx}rad)`;
      tracar();
      // abre as peças voltando o vídeo; ao sair, ele segue e monta de novo
      if (sobre && !filme.seeking && filme.currentTime > ABERTA) {
        const agora = filme.currentTime;
        filme.currentTime = Math.max(ABERTA, agora - (agora > MONTADA ? .16 : .012 + (agora - ABERTA) * .07));
      }
      requestAnimationFrame(quadro);
    };
    const passar = v => {
      if (v === sobre) return;
      if (v && !montou) return; // ainda montando pela primeira vez
      sobre = v;
      secao.classList.toggle('aberta', v);
      if (v) filme.pause(); else filme.play().catch(() => {});
    };
    secao.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = pecas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      mx = Math.max(-1, Math.min(1, x * 1.4)); my = Math.max(-1, Math.min(1, y * 1.4));
      passar(Math.abs(x) < .23 && Math.abs(y) < .43);
    });
    secao.addEventListener('pointerleave', () => { mx = null; passar(false); });
    // no toque: um tique abre e remonta
    pecas.addEventListener('click', () => { if (!sobre && (filme.ended || filme.currentTime > MONTADA)) { filme.currentTime = ABERTA; filme.play().catch(() => {}); } });
    new IntersectionObserver(([i]) => {
      const antesVisivel = visivel;
      visivel = i.isIntersecting;
      if (!visivel) { mx = null; sobre = false; secao.classList.remove('aberta'); }
      else if (!antesVisivel) requestAnimationFrame(quadro);
    }, { threshold: .2 }).observe(secao);
  }

  // ---- colagem do fundador: cada camada se move numa profundidade
  if (!calmo && matchMedia('(hover:hover)').matches) $('#fundador').addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth - .5;
    $$('[data-prof]').forEach(f => {
      f.style.transition ||= getComputedStyle(f).transition + ', transform 1.1s cubic-bezier(.2,.75,.2,1)';
      f.style.transform = `translateX(${x * f.dataset.prof}px)`;
    });
  });

  // ---- números: inclinação e luz no cursor
  $$('.numeros div').forEach(n => {
    const entrar = () => n.classList.add('ativo');
    n.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') entrar(); });
    n.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = n.parentElement.getBoundingClientRect(), l = n.offsetLeft - n.parentElement.offsetLeft, a = n.offsetTop - n.parentElement.offsetTop;
      const x = e.clientX - r.left - l, y = e.clientY - r.top - a;
      n.style.setProperty('--mx', x + 'px'); n.style.setProperty('--my', y + 'px');
      if (calmo) return;
      n.style.setProperty('--ry', (x / n.offsetWidth - .5) * 16 + 'deg');
      n.style.setProperty('--rx', (.5 - y / n.offsetHeight) * 14 + 'deg');
    });
    n.addEventListener('pointerleave', () => n.classList.remove('ativo'));
    // no toque: um tique faz o efeito e volta
    n.addEventListener('click', () => { if (n.classList.contains('ativo')) return; entrar(); setTimeout(() => n.classList.remove('ativo'), 1300); });
  });

  // ---- painéis das empresas
  const paineis = $$('.paineis article');
  const abrir = alvo => paineis.forEach(p => {
    p.classList.toggle('aberto', p === alvo);
    $('button', p).setAttribute('aria-expanded', p === alvo);
  });
  paineis.forEach(p => {
    $('button', p).addEventListener('click', () => abrir(p));
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && innerWidth > 820) abrir(p); });
  });
})();
