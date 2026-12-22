(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const raiz = document.documentElement;
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const telas = $$('.tela');

  // ordem dos itens que entram em sequência
  for (const grupo of ['.numeros div', '.paineis article', '.contatos a'])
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

  // ---- linha de progresso
  const progresso = $('.progresso');
  const avanco = () => progresso.style.setProperty('--p', scrollY / Math.max(1, raiz.scrollHeight - innerHeight));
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
  const links = $$('#menu a');
  const observador = new IntersectionObserver(itens => itens.forEach(({ target, isIntersecting }) => {
    curvas.forEach(c => { if (target.contains(c.tela)) c.ligar(isIntersecting); });
    const v = $('video', target);
    if (v && !calmo) {
      if (!isIntersecting) v.pause();
      else if (!v.ended) v.play().catch(() => {});
    }
    if (!isIntersecting) return;
    links.forEach(a => a.classList.toggle('aqui', a.hash === '#' + target.id));
    if (target.classList.contains('on')) return;
    target.classList.add('on');
    if (!calmo) $$('[data-conta]', target).forEach(contar);
  }), { threshold: .4 });
  telas.forEach(t => observador.observe(t));

  // ---- linhas que ligam cada peça da logo ao seu pilar (computador)
  const secao = $('#o-grupo'), pecas = $('.pecas'), ligas = $('.ligas');
  const ligar = () => {
    if (getComputedStyle(ligas).display === 'none') return;
    const s = secao.getBoundingClientRect(), v = pecas.getBoundingClientRect();
    ligas.innerHTML = $$('.pilares li').map(li => {
      const r = $('h3', li).getBoundingClientRect();
      const x1 = v.left - s.left + v.width * li.dataset.x, y1 = v.top - s.top + v.height * li.dataset.y;
      const x2 = r.left - s.left - 14, y2 = r.top - s.top + r.height / 2;
      const dobra = Math.max(x1, x2 - Math.abs(y2 - y1) - 24);
      return `<circle cx="${x1}" cy="${y1}" r="3.5"/><path pathLength="1" d="M${x1} ${y1}L${dobra} ${y1}L${Math.min(x2, dobra + Math.abs(y2 - y1))} ${y2}L${x2} ${y2}"/>`;
    }).join('');
  };
  new ResizeObserver(ligar).observe(secao);
  document.fonts.ready.then(ligar);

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
