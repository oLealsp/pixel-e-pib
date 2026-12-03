/* Pixel & PIB · microjogos: o trabalho do economista em versão de 20 segundos.
   curva (oferta e demanda), caca (caça-dados), planilha (contas rápidas), apresentacao (explicar com clareza). */
(function (raiz) {
  "use strict";

  const esperarA = (api, el) => new Promise(res => {
    let tirar;
    const ok = () => { tirar(); el.onclick = null; api.som("ok"); res(); };
    tirar = api.ouvir(b => { if (b === "A") ok(); });
    el.onclick = ok;
  });
  const fundoEscuro = api => api.ativar({ update() { }, draw(g) { g.fillStyle = "#283252"; g.fillRect(0, 0, 160, 144); g.fillStyle = "#2f3a5e"; for (let y = 0; y < 144; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < 160; x += 16) g.fillRect(x, y, 8, 8); } });

  async function cartaz(api, titulo, corpo, botao) {
    fundoEscuro(api);
    const ui = api.ui;
    ui.hidden = false;
    ui.innerHTML = '<div class="mcartaz"><h3>' + titulo + "</h3>" + corpo + '<button class="bt pri">' + (botao || "Começar (A)") + "</button></div>";
    await esperarA(api, ui.querySelector(".mcartaz"));
  }

  /* ---------------- curva de oferta e demanda ---------------- */
  const FATOR = { "Café": 1.5, "Guarda-chuva": 6, "Ingresso de show": 25 };
  function curva(api, opts) {
    const L = api.L;
    const idx = opts.rodadas || L.embaralhar(api.e, [0, 1, 2, 3]).slice(0, 3);
    return new Promise(res => {
      const ui = api.ui;
      let i = 0, p = 5, t = 0, fb = 0, ultimoUI = -1;
      const pts = [], LIMITE = 20;
      const G = { x0: 18, y0: 8, x1: 154, y1: 108 };
      const X = q => G.x0 + Math.max(0, Math.min(100, q)) / 100 * (G.x1 - G.x0);
      const Y = pr => G.y1 - pr / 10 * (G.y1 - G.y0);
      const rod = () => L.RODADAS_CURVA[idx[i]];
      const reais = pr => "R$ " + (pr * (FATOR[rod().produto] || 1)).toFixed(2).replace(".", ",");
      ui.hidden = false;
      ui.innerHTML = '<div class="mtopo"><b id="mProd"></b><span id="mChoque"></span></div><div class="mbase"><div id="mStatus"></div><i class="tempo"><b id="mTempo"></b></i><small>▲▼ muda o preço · A confirma · <span class="az">azul</span>: quem compra · <span class="vm">vermelho</span>: quem vende</small></div>';
      const $ = s => ui.querySelector(s);
      const atualizarUI = () => {
        const r = rod(), s = L.situacaoCurva(r, p);
        $("#mProd").textContent = r.produto + " · rodada " + (i + 1) + "/" + idx.length;
        $("#mChoque").textContent = r.choque || "Ache o preço em que quem compra e quem vende ficam satisfeitos.";
        if (fb > 0) return;
        const msg = s.estado === "falta" ? "Falta produto! Fila na porta." : s.estado === "sobra" ? "Sobra produto! Estoque encalhado." : "Equilíbrio! Todo mundo satisfeito.";
        $("#mStatus").innerHTML = "<b>" + reais(p) + "</b> · " + msg + "<br><small>Querem comprar " + Math.round(s.qd) + " · querem vender " + Math.round(s.qs) + "</small>";
        $("#mStatus").className = s.estado;
        $("#mTempo").style.width = Math.max(0, 100 - t / LIMITE * 100) + "%";
      };
      const confirmar = () => {
        if (fb > 0) return;
        const r = rod(), n = L.pontosCurva(r, p), eq = L.equilibrio(r);
        pts.push(n); fb = 2.2;
        api.som(n >= 70 ? "moeda" : n >= 40 ? "ok" : "erro");
        $("#mStatus").innerHTML = "<b>" + n + " pontos</b> · o equilíbrio era " + reais(eq.p) + (n >= 85 ? ". Na mosca!" : n >= 50 ? ". Pertinho!" : ". Olhe onde as linhas se cruzam.");
        $("#mStatus").className = "fb";
      };
      const tirar = api.ouvir(b => { if (b === "A") confirmar(); });
      const cv = api.canvas;
      const tocar = ev => { if (fb > 0) return; const q = api.toque(ev); p = Math.max(0, Math.min(10, (G.y1 - q.y) / (G.y1 - G.y0) * 10)); };
      const down = ev => { tocar(ev); cv.onpointermove = tocar; };
      cv.onpointerdown = down; cv.onpointerup = () => { cv.onpointermove = null; };
      const linha = (g, f, cor) => { g.fillStyle = cor; for (let pr = 0; pr <= 10; pr += 0.04) { const q = f(pr); if (q < 0 || q > 100) continue; g.fillRect(Math.round(X(q)) - 1, Math.round(Y(pr)) - 1, 2, 2); } };
      api.ativar({
        update(dt) {
          if (fb > 0) {
            fb -= dt;
            if (fb <= 0) { i++; t = 0; p = 5; if (i >= idx.length) { tirar(); cv.onpointerdown = cv.onpointermove = cv.onpointerup = null; res(Math.round(pts.reduce((a, b) => a + b, 0) / pts.length)); return; } }
          } else {
            if (api.seg.cima) p = Math.min(10, p + dt * 2.6);
            if (api.seg.baixo) p = Math.max(0, p - dt * 2.6);
            t += dt; if (t >= LIMITE) confirmar();
          }
          const k = Math.round(p * 20) + i * 1000 + Math.round(t * 4) * 7;
          if (k !== ultimoUI) { ultimoUI = k; atualizarUI(); }
        },
        draw(g) {
          if (i >= idx.length) return;
          const r = rod();
          g.fillStyle = "#f6f1e6"; g.fillRect(0, 0, 160, 144);
          g.fillStyle = "#e4d8c0"; for (let k = 1; k < 10; k++) { g.fillRect(G.x0, Math.round(Y(k)), G.x1 - G.x0, 1); g.fillRect(Math.round(X(k * 10)), G.y0, 1, G.y1 - G.y0); }
          g.fillStyle = "#1b1512"; g.fillRect(G.x0, G.y0, 1, G.y1 - G.y0 + 1); g.fillRect(G.x0, G.y1, G.x1 - G.x0, 1);
          g.fillRect(G.x0 - 2, G.y0, 5, 1); g.fillRect(G.x1, G.y1 - 2, 1, 5);
          linha(g, pr => r.a - r.b * pr, "#3f5591");
          linha(g, pr => r.c + r.d * pr, "#c4553a");
          const s = L.situacaoCurva(r, p), y = Math.round(Y(p));
          for (let x = G.x0; x < G.x1; x += 4) { g.fillStyle = "#1b1512"; g.fillRect(x, y, 2, 1); }
          g.fillStyle = "#e2a83c"; g.fillRect(G.x0 - 6, y - 2, 6, 5); g.fillStyle = "#1b1512"; g.fillRect(G.x0 - 6, y - 2, 6, 1); g.fillRect(G.x0 - 6, y + 2, 6, 1);
          const mk = (q, cor) => { const x = Math.round(X(q)); g.fillStyle = "#1b1512"; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = cor; g.fillRect(x - 2, y - 2, 5, 5); };
          mk(s.qd, "#8fa9e0"); mk(s.qs, "#e38b8b");
          if (fb > 0) { const eq = L.equilibrio(r), ex = Math.round(X(eq.q)), ey = Math.round(Y(eq.p)); const pis = Math.floor(fb * 6) % 2; g.fillStyle = "#1b1512"; g.fillRect(ex - 4, ey - 4, 9, 9); g.fillStyle = pis ? "#5f9150" : "#8cbf6a"; g.fillRect(ex - 3, ey - 3, 7, 7); }
        }
      });
    });
  }

  /* ---------------- caça-dados ---------------- */
  function caca(api) {
    return new Promise(res => {
      const ui = api.ui, A = api.A, C = A.COR;
      const DUR = 22;
      let t = 0, cx = 72, alvo = null, spawn = 0.4, bons = 0, ruins = 0, totalBons = 0, fim = false, ultimo = -1;
      const itens = [];
      ui.hidden = false;
      ui.innerHTML = '<div class="mtopo"><b>Caça-dados</b><span id="mPlacar"></span></div><div class="mbase"><small>◀ ▶ ou arraste: pegue os gráficos (dados oficiais) e fuja dos balões vermelhos (boatos).</small></div>';
      const placar = ui.querySelector("#mPlacar");
      const cv = api.canvas;
      const mover = ev => { alvo = api.toque(ev).x - 8; };
      cv.onpointerdown = ev => { mover(ev); cv.onpointermove = mover; };
      cv.onpointerup = () => { cv.onpointermove = null; alvo = null; };
      const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
      api.ativar({
        update(dt) {
          if (fim) return;
          t += dt;
          if (api.seg.esq) { cx -= 120 * dt; alvo = null; }
          if (api.seg.dir) { cx += 120 * dt; alvo = null; }
          if (alvo !== null) cx += Math.max(-150 * dt, Math.min(150 * dt, alvo - cx));
          cx = Math.max(0, Math.min(144, cx));
          spawn -= dt;
          if (spawn <= 0 && t < DUR - 1.2) {
            const bom = Math.random() < 0.68;
            if (bom) totalBons++;
            itens.push({ x: 4 + Math.random() * 144, y: -10, v: 38 + Math.random() * 30 + t * 1.6, bom });
            spawn = 0.45 + Math.random() * 0.4;
          }
          for (let k = itens.length - 1; k >= 0; k--) {
            const it = itens[k];
            it.y += it.v * dt;
            if (it.y + 8 >= 116 && it.y <= 126 && it.x + 8 > cx && it.x < cx + 16) {
              itens.splice(k, 1);
              if (it.bom) { bons++; api.som("moeda"); } else { ruins++; api.som("erro"); }
            } else if (it.y > 144) itens.splice(k, 1);
          }
          const s = Math.ceil(DUR - t) + bons * 100 + ruins * 10000;
          if (s !== ultimo) { ultimo = s; placar.textContent = "Dados " + bons + " · Boatos " + ruins + " · " + Math.max(0, Math.ceil(DUR - t)) + "s"; }
          if (t >= DUR) { fim = true; cv.onpointerdown = cv.onpointermove = cv.onpointerup = null; res(api.L.pontosCaca(bons, ruins, Math.max(1, totalBons))); }
        },
        draw(g) {
          R(g, 0, 0, 160, 144, "#9fb4d6");
          for (let x = 0; x < 160; x += 32) { R(g, x + 6, 14, 20, 26, C.contorno); R(g, x + 7, 15, 18, 24, "#c9dcf0"); }
          R(g, 0, 126, 160, 18, C.madeira); R(g, 0, 126, 160, 1, C.madeiraClara);
          itens.forEach(it => {
            if (it.bom) { R(g, it.x, it.y, 10, 10, C.contorno); R(g, it.x + 1, it.y + 1, 8, 8, C.branco); R(g, it.x + 2, it.y + 5, 2, 3, C.azulEscuro); R(g, it.x + 4, it.y + 3, 2, 5, C.verde); R(g, it.x + 6, it.y + 2, 2, 6, C.ouro); }
            else { R(g, it.x, it.y, 10, 8, C.contorno); R(g, it.x + 1, it.y + 1, 8, 6, C.vermelho); R(g, it.x + 2, it.y + 8, 3, 2, C.contorno); R(g, it.x + 4, it.y + 2, 2, 1, C.branco); R(g, it.x + 5, it.y + 3, 1, 1, C.branco); R(g, it.x + 4, it.y + 5, 1, 1, C.branco); }
          });
          R(g, cx, 116, 16, 11, C.contorno); R(g, cx + 1, 117, 14, 9, C.madeira); R(g, cx + 5, 113, 6, 4, C.contorno); R(g, cx + 6, 114, 4, 2, "#9fb4d6"); R(g, cx + 1, 120, 14, 1, C.contorno); R(g, cx + 7, 119, 2, 3, C.ouro);
        }
      });
    });
  }

  /* ---------------- planilha relâmpago ---------------- */
  async function planilha(api) {
    const L = api.L, ui = api.ui, TOT = 5, LIM = 12;
    fundoEscuro(api);
    let acertos = 0, sobra = 0;
    for (let r = 0; r < TOT; r++) {
      const q = L.rodadaPlanilha(api.e, r);
      const fmt = it => (it.pct ? "+" + it.v + "%" : "R$ " + it.v);
      ui.innerHTML = '<div class="mplan"><div class="mtopo"><b>Planilha relâmpago</b><span>' + (r + 1) + "/" + TOT + '</span></div><table class="sheet"><tr><th></th><th>A</th><th>B</th></tr>' +
        q.itens.map((it, k) => "<tr><th>" + (k + 1) + "</th><td>" + api.esc(it.nome) + '</td><td class="' + (it.receita ? "rec" : "") + '">' + fmt(it) + "</td></tr>").join("") +
        '</table><p class="perg">' + q.pergunta + '</p><div class="mops">' + q.opcoes.map((o, k) => '<button class="bt" data-k="' + k + '">' + (typeof o === "number" ? "R$ " + o : api.esc(o)) + "</button>").join("") + '</div><i class="tempo"><b></b></i></div>';
      const barra = ui.querySelector(".tempo b"), bts = [...ui.querySelectorAll("[data-k]")];
      let sel = 0;
      const marcar = () => bts.forEach((b, k) => b.classList.toggle("sel", k === sel));
      marcar();
      const t0 = performance.now();
      const escolha = await new Promise(res => {
        let feito = false, tirar;
        const fim = k => { if (feito) return; feito = true; tirar(); clearInterval(iv); res(k); };
        tirar = api.ouvir(b => { if (b === "cima" || b === "esq") { sel = (sel + bts.length - 1) % bts.length; marcar(); } else if (b === "baixo" || b === "dir") { sel = (sel + 1) % bts.length; marcar(); } else if (b === "A") fim(sel); });
        bts.forEach((b, k) => (b.onclick = () => fim(k)));
        const iv = setInterval(() => { const f = 1 - (performance.now() - t0) / 1000 / LIM; barra.style.width = Math.max(0, f * 100) + "%"; if (f <= 0) fim(-1); }, 50);
      });
      const certoK = q.opcoes.indexOf(q.certa);
      const acertou = escolha === certoK;
      if (acertou) { acertos++; sobra += Math.max(0, 1 - (performance.now() - t0) / 1000 / LIM); api.som("moeda"); } else api.som("erro");
      bts.forEach((b, k) => { b.classList.remove("sel"); if (k === certoK) b.classList.add("certo"); else if (k === escolha) b.classList.add("errado"); });
      await api.espera(850);
    }
    return L.pontosPlanilha(acertos, TOT, acertos ? sobra / acertos : 0);
  }

  /* ---------------- apresentação ---------------- */
  /* cada pergunta tem uma resposta clara (a certa), uma vaga e uma cheia de jargão */
  const PERGUNTAS_AP = [
    { p: "Por que as vendas caíram no último trimestre?", claro: "Os preços subiram 15% e os clientes passaram a comprar menos. Dá para ver isso no gráfico de vendas por mês.", vago: "Ah, o mercado é imprevisível, né?", jargao: "Houve uma confluência sinérgica de fatores macroestruturais exógenos." },
    { p: "Vale a pena abrir uma loja nova no bairro?", claro: "Pelas nossas contas, a loja se paga em 18 meses se vender 300 itens por mês. Abaixo disso, não vale.", vago: "Acho que sim, o bairro é bonito.", jargao: "Depende da elasticidade-preço cruzada da demanda intertemporal." },
    { p: "A Selic subiu. Isso afeta a gente?", claro: "Sim: o empréstimo que planejamos fica mais caro, então talvez seja melhor adiar a compra das máquinas.", vago: "Não, a Selic é coisa do governo.", jargao: "A taxa básica impacta o canal de crédito via spread bancário e expectativas ancoradas." },
    { p: "Por que o preço do nosso café tem que subir?", claro: "Uma geada reduziu a oferta de café e o grão ficou 30% mais caro para a gente.", vago: "Porque sim, todo mundo está subindo.", jargao: "Por causa do choque de oferta idiossincrático na cadeia produtiva." },
    { p: "Qual é o maior gasto da empresa?", claro: "Aluguel: é 40% de tudo o que gastamos. Renegociar o contrato seria o maior ganho.", vago: "Tem muito gasto, é difícil dizer.", jargao: "Os custos fixos predominam sobre os variáveis na estrutura de dispêndio." },
    { p: "Contratar mais gente agora faz sentido?", claro: "Só se as vendas continuarem crescendo como nos últimos 3 meses; sugiro reavaliar em 60 dias.", vago: "Sempre faz sentido ter mais gente.", jargao: "A produtividade marginal do trabalho é decrescente no curto prazo, ceteris paribus." }
  ];
  const REACAO = { claro: "A diretoria acena com a cabeça. Claro e com número!", vago: "Silêncio constrangedor. Alguém tosse.", jargao: "Olhares confusos. Ninguém entendeu nada." };
  async function apresentacao(api) {
    const L = api.L, ui = api.ui;
    fundoEscuro(api);
    const qs = L.embaralhar(api.e, PERGUNTAS_AP).slice(0, 3);
    let acertos = 0;
    for (let r = 0; r < qs.length; r++) {
      const q = qs[r];
      const ordem = L.embaralhar(api.e, ["claro", "vago", "jargao"]);
      ui.innerHTML = '<div class="mplan"><div class="mtopo"><b>Apresentação</b><span>' + (r + 1) + "/" + qs.length + '</span></div><p class="perg">A diretoria pergunta: <b>“' + q.p + '”</b></p><div class="mops col">' + ordem.map((k, j) => '<button class="bt" data-j="' + j + '">' + q[k] + "</button>").join("") + "</div></div>";
      const bts = [...ui.querySelectorAll("[data-j]")];
      let sel = 0;
      const marcar = () => bts.forEach((b, k) => b.classList.toggle("sel", k === sel));
      marcar();
      const j = await new Promise(res => {
        let tirar;
        const fim = k => { tirar(); res(k); };
        tirar = api.ouvir(b => { if (b === "cima") { sel = (sel + bts.length - 1) % bts.length; marcar(); } else if (b === "baixo") { sel = (sel + 1) % bts.length; marcar(); } else if (b === "A") fim(sel); });
        bts.forEach((b, k) => (b.onclick = () => fim(k)));
      });
      const tipo = ordem[j];
      if (tipo === "claro") { acertos++; api.som("moeda"); } else api.som("erro");
      bts.forEach((b, k) => { b.classList.remove("sel"); if (ordem[k] === "claro") b.classList.add("certo"); else if (k === j) b.classList.add("errado"); });
      ui.querySelector(".mplan").insertAdjacentHTML("beforeend", '<p class="reacao">' + REACAO[tipo] + "</p>");
      await api.espera(1600);
    }
    return L.pontosApresentacao(acertos, qs.length);
  }

  const JOGOS = {
    curva: { titulo: "Encaixe a curva", como: "<p>A linha <span class=az>azul</span> mostra quanto as pessoas querem <b>comprar</b> em cada preço. A <span class=vm>vermelha</span>, quanto as empresas querem <b>vender</b>.</p><p>Suba e desça o preço (▲▼ ou arraste) até as duas quantidades ficarem iguais e aperte A.</p>", rodar: curva },
    caca: { titulo: "Caça-dados", como: "<p>Pesquisa começa com bons dados. Pegue os <b>gráficos</b> que caem (dados oficiais) e desvie dos <b>balões vermelhos</b> (boatos).</p><p>◀ ▶ ou arraste o dedo.</p>", rodar: caca },
    planilha: { titulo: "Planilha relâmpago", como: "<p>Cinco contas rápidas, como as de todo dia de um economista. Escolha a resposta antes da barra acabar.</p>", rodar: planilha },
    apresentacao: { titulo: "Apresentação", como: "<p>A diretoria vai fazer perguntas. Escolha a resposta mais <b>clara</b>: sem enrolar e sem palavras difíceis à toa.</p>", rodar: apresentacao }
  };

  async function jogar(tipo, api, opts) {
    const j = JOGOS[tipo];
    if (!j) return 0;
    await cartaz(api, j.titulo, j.como + (opts.contexto ? '<p class="ctx">' + opts.contexto + "</p>" : ""));
    api.ui.innerHTML = "";
    const pontos = await j.rodar(api, opts);
    api.som(pontos >= 65 ? "conceito" : "ok");
    await cartaz(api, j.titulo + ": " + pontos + " pontos", "<p class=nota>" + api.L.conceitoPorPontos(pontos) + "</p>", "Continuar (A)");
    return pontos;
  }

  raiz.Micro = { jogar, PERGUNTAS_AP };
})(typeof window !== "undefined" ? window : this);
