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
    botaoMenu.textContent = aberto ? 'Fechar' : 'Menu';
  };
  botaoMenu.onclick = () => menu(!raiz.classList.contains('menu-aberto'));
  $$('#menu a').forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

  // ---- deslize entre as telas (computador): um gesto leva à tela seguinte, com partida e parada suaves.
  // No celular o encaixe continua sendo o do próprio aparelho, que já é suave ao toque.
  let indo = false;
  const guiado = !calmo && matchMedia('(hover:hover) and (pointer:fine) and (min-height:461px)').matches;
  const atual = () => telas.reduce((m, t, i) => Math.abs(t.offsetTop - scrollY) < Math.abs(telas[m].offsetTop - scrollY) ? i : m, 0);
  const irPara = i => {
    const alvo = telas[Math.max(0, Math.min(telas.length - 1, i))];
    const de = scrollY, d = alvo.offsetTop - de;
    if (indo || Math.abs(d) < 1) return;
    indo = true;
    const dura = Math.min(1500, 850 + Math.abs(d) / innerHeight * 130);
    let inicio;
    const passo = t => {
      inicio ??= t;
      const k = Math.min(1, (t - inicio) / dura);
      // curva seno suavizada: sem tranco no começo nem no fim
      const s = k * k * k * (k * (k * 6 - 15) + 10), leve = (1 - Math.cos(Math.PI * k)) / 2;
      scrollTo({ top: de + d * (s * .45 + leve * .55), behavior: 'instant' });
      if (k < 1) requestAnimationFrame(passo); else indo = false;
    };
    requestAnimationFrame(passo);
  };
  if (guiado) {
    raiz.classList.add('guiado');
    let ultimo = 0, forca = 0;
    addEventListener('wheel', e => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const v = Math.abs(e.deltaY), agora = e.timeStamp;
      // o embalo do trackpad segue mandando sinais cada vez mais fracos: só conta um gesto novo
      const novo = agora - ultimo > 140 || v > forca * 1.6 + 6;
      ultimo = agora; forca = v;
      if (!indo && novo && v > 3) irPara(atual() + Math.sign(e.deltaY));
    }, { passive: false });
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || raiz.classList.contains('menu-aberto')) return;
      const naAcao = e.target.closest?.('a,button');
      const passo = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': naAcao ? 0 : e.shiftKey ? -1 : 1 }[e.key];
      if (passo) { e.preventDefault(); irPara(atual() + passo); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); irPara(e.key === 'Home' ? 0 : telas.length - 1); }
    });
    document.addEventListener('click', e => {
      const i = telas.findIndex(t => '#' + t.id === e.target.closest('a')?.getAttribute('href'));
      if (i < 0) return;
      e.preventDefault();
      history.replaceState(null, '', '#' + telas[i].id);
      irPara(i);
    });
    // barra de rolagem ou Tab podem parar no meio: assenta na tela mais próxima
    let espera;
    addEventListener('scroll', () => {
      clearTimeout(espera);
      if (!indo) espera = setTimeout(() => irPara(atual()), 260);
    }, { passive: true });
    let janela, tela = 0;
    addEventListener('scroll', () => { if (!janela) tela = atual(); }, { passive: true });
    addEventListener('resize', () => {
      clearTimeout(janela);
      janela = setTimeout(() => { janela = 0; scrollTo({ top: telas[tela].offsetTop, behavior: 'instant' }); }, 120);
    });
  }

  // ---- linha de progresso e cor do topo, conforme a tela que está atrás dele
  const progresso = $('.progresso');
  const avanco = () => {
    progresso.style.setProperty('--p', scrollY / Math.max(1, raiz.scrollHeight - innerHeight));
    const sob = telas.findLast(t => t.offsetTop <= scrollY + 36) || telas[0];
    raiz.classList.toggle('topo-claro', sob.classList.contains('clara'));
  };
  addEventListener('scroll', avanco, { passive: true });
  avanco();

  // ---- contagem dos números
  const contar = el => {
    const fim = +el.textContent, inicio = performance.now();
    const passo = t => {
      const k = Math.min(1, (t - inicio) / 1500);
      el.textContent = Math.round(fim * (1 - (1 - k) ** 4));
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };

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
      const d = Math.min(devicePixelRatio || 1, 1.5);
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
    const quadro = t => { if (vivo) { if (!indo) desenhar(t); requestAnimationFrame(quadro); } };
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
  const links = $$('#menu a');
  const observador = new IntersectionObserver(itens => itens.forEach(({ target, isIntersecting }) => {
    curvas.forEach(c => { if (target.contains(c.tela)) c.ligar(isIntersecting); });
    const v = $('video', target);
    if (v && !calmo) {
      if (!isIntersecting) v.pause();
      // o vídeo só começa quando a tela assenta, para o deslize ficar leve
      else setTimeout(function tocar() {
        if (indo) return setTimeout(tocar, 60);
        const r = target.getBoundingClientRect();
        if (Math.abs(r.top) >= innerHeight) return;
        if (Math.abs(r.top) > innerHeight * .2) return setTimeout(tocar, 80);
        if (!v.ended) v.play().catch(() => {});
      }, 0);
    }
    if (!isIntersecting) return;
    links.forEach(a => a.classList.toggle('aqui', a.hash === '#' + target.id));
    if (target.classList.contains('on')) return;
    target.classList.add('on');
    if (!calmo) $$('[data-conta]', target).forEach(contar);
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
      if (!indo) {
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
  if (guiado) $('#fundador').addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth - .5;
    $$('[data-prof]').forEach(f => {
      f.style.transition ||= getComputedStyle(f).transition + ', transform 1.1s cubic-bezier(.2,.75,.2,1)';
      f.style.transform = `translateX(${x * f.dataset.prof}px)`;
    });
  });

  // ---- números: o cartão sob o cursor fica dourado
  const numeros = $$('.numeros div');
  numeros.forEach(n => n.addEventListener('pointerenter', () => numeros.forEach(o => o.classList.toggle('ativo', o === n))));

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
