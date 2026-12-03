/* Pixel & PIB · motor do jogo: tela, movimento, diálogos, celular, salvamento e sons. */
(function () {
  "use strict";
  const L = window.Logica, A = window.Arte, M = window.Mundo, Seg = window.PixelSeguranca;
  const W = 160, H = 144, T = 16;
  const $ = s => document.querySelector(s);
  const cv = $("#cv"), g = cv.getContext("2d");
  g.imageSmoothingEnabled = false;

  let S = null;              // estado do jogo
  let modo = "titulo";       // titulo | mundo | cena | menu | micro
  let profundidade = 0;      // cenas em andamento (uma cena pode chamar outra)
  let base = null;           // estado confirmado: é ele que vai para o disco durante uma cena
  let microAtivo = null;     // microjogo desenhando na tela
  let relogio = 0;
  const jog = { x: 4, y: 3, px: 64, py: 48, dir: "baixo", movendo: false, de: null, t: 0, espera: 0 };
  const virados = {};        // npc -> direção enquanto conversa

  /* ================= salvar ================= */
  function lerSalvo() { try { return L.limpar(JSON.parse(localStorage.getItem(L.CHAVE) || "null")); } catch (e) { return null; } }
  function gravar(est) {
    try { est.salvo = new Date().toISOString(); localStorage.setItem(L.CHAVE, JSON.stringify(est)); return true; }
    catch (e) { aviso("Não deu para salvar: o armazenamento do navegador está cheio."); return false; }
  }
  function salvar() { if (!S) return; if (profundidade > 0) { if (base) gravar(base); } else gravar(S); }
  function confirmar() { if (!S) return; base = L.clone(S); gravar(S); }
  let sujo = false;
  setInterval(() => { if (sujo && modo === "mundo") { sujo = false; salvar(); } }, 4000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") salvar(); });
  window.addEventListener("pagehide", salvar);

  /* ================= sons 8-bit ================= */
  let ac = null, somLigado = localStorage.getItem("pixel-e-pib:som") !== "0";
  function destravarAudio() {
    if (!somLigado) return;
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) { ac = null; }
  }
  function bip(freq, dur, tipo, vol, atraso) {
    if (!ac || !somLigado) return;
    try {
      const t0 = ac.currentTime + (atraso || 0), o = ac.createOscillator(), v = ac.createGain();
      o.type = tipo || "square"; o.frequency.value = freq;
      v.gain.setValueAtTime(vol || 0.035, t0); v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(v); v.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) { }
  }
  const SONS = {
    texto: () => bip(540 + Math.random() * 60, 0.025, "square", 0.015),
    ok: () => { bip(660, 0.05); bip(880, 0.08, "square", 0.035, 0.05); },
    moeda: () => { bip(988, 0.05); bip(1319, 0.12, "square", 0.035, 0.05); },
    conceito: () => [523, 659, 784, 1047].forEach((f, i) => bip(f, 0.13, "square", 0.035, i * 0.1)),
    erro: () => bip(150, 0.16, "sawtooth", 0.03),
    porta: () => { bip(330, 0.06, "triangle", 0.05); bip(247, 0.08, "triangle", 0.05, 0.06); },
    bate: () => bip(90, 0.05, "square", 0.02),
    mover: () => bip(440, 0.02, "square", 0.015),
    fim: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => bip(f, 0.16, "square", 0.035, i * 0.13))
  };
  const som = n => { if (SONS[n]) SONS[n](); };

  /* ================= entrada: botões e teclado ================= */
  const seg = { cima: false, baixo: false, esq: false, dir: false };
  const ouvintes = [];
  const ouvir = fn => { ouvintes.push(fn); return () => { const i = ouvintes.lastIndexOf(fn); if (i >= 0) ouvintes.splice(i, 1); }; };
  function apertar(b) {
    destravarAudio();
    const o = ouvintes[ouvintes.length - 1];
    if (o) { o(b); return; }
    if (modo === "mundo") {
      if (b === "A") interagir();
      else if (b === "B" || b === "MENU") abrirCelular();
    }
  }
  const dpad = $("#dpad");
  let dedoDpad = null;
  function dirDoPonto(ev) {
    const r = dpad.getBoundingClientRect(), dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.12) return null;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "dir" : "esq") : (dy > 0 ? "baixo" : "cima");
  }
  function marcarDir(d) {
    const antes = Object.keys(seg).find(k => seg[k]);
    Object.keys(seg).forEach(k => { seg[k] = k === d; });
    dpad.dataset.d = d || "";
    if (d && d !== antes) apertar(d);
  }
  dpad.addEventListener("pointerdown", ev => { ev.preventDefault(); dedoDpad = ev.pointerId; try { dpad.setPointerCapture(ev.pointerId); } catch (e) { } marcarDir(dirDoPonto(ev)); });
  dpad.addEventListener("pointermove", ev => { if (ev.pointerId === dedoDpad) marcarDir(dirDoPonto(ev)); });
  const soltarDpad = ev => { if (ev.pointerId === dedoDpad) { dedoDpad = null; marcarDir(null); } };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => dpad.addEventListener(n, soltarDpad));
  [["#bA", "A"], ["#bB", "B"], ["#bMenu", "MENU"]].forEach(([s, b]) => {
    const el = $(s);
    el.addEventListener("pointerdown", ev => { ev.preventDefault(); el.classList.add("ap"); apertar(b); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(n => el.addEventListener(n, () => el.classList.remove("ap")));
  });
  const TECLAS = { ArrowUp: "cima", ArrowDown: "baixo", ArrowLeft: "esq", ArrowRight: "dir", w: "cima", s: "baixo", a: "esq", d: "dir" };
  window.addEventListener("keydown", ev => {
    if (/input|textarea|select/i.test((ev.target && ev.target.tagName) || "")) return;
    const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (TECLAS[k]) { ev.preventDefault(); if (!seg[TECLAS[k]]) { seg[TECLAS[k]] = true; apertar(TECLAS[k]); } return; }
    if (ev.repeat) return;
    if (k === "z" || k === "Enter" || k === " ") { ev.preventDefault(); apertar("A"); }
    else if (k === "x" || k === "Escape" || k === "Backspace") { ev.preventDefault(); apertar("B"); }
    else if (k === "m" || k === "Tab") { ev.preventDefault(); apertar("MENU"); }
  });
  window.addEventListener("keyup", ev => { const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; if (TECLAS[k]) seg[TECLAS[k]] = false; });
  window.addEventListener("blur", () => Object.keys(seg).forEach(k => (seg[k] = false)));

  /* ================= desenho do mundo ================= */
  let fundo = null, fundoChave = "";
  function desenharFundo() {
    const chave = S.sala + "|" + S.moveis.join(",") + "|" + S.fase;
    if (chave === fundoChave && fundo) return fundo;
    const [c, gg] = A.novaTela(W, H);
    for (let y = 0; y < 9; y++) for (let x = 0; x < 10; x++) {
      const cel = M.celula(S.sala, x, y, S);
      gg.drawImage(A.tile(cel.t, cel.o), x * T, y * T);
    }
    fundo = c; fundoChave = chave;
    return c;
  }
  const visualJogador = () => ({ pele: S.perso.pele, cabelo: S.perso.cabelo, corCabelo: S.perso.corCabelo, roupa: S.perso.roupa });
  function desenharMundo() {
    g.drawImage(desenharFundo(), 0, 0);
    const ents = M.npcsDa(S.sala, S).map(n => ({ y: n.y, desenha: () => {
      const d = virados[n.id] || n.dir;
      const img = n.coruja ? A.coruja(Math.floor(relogio * 1.3) % 5 === 0 && (relogio % 0.77) < 0.15) : A.pessoa(n.visual, d, 0);
      const bob = n.coruja ? Math.round(Math.sin(relogio * 3) * 0.6) : 0;
      g.drawImage(img, n.x * T, n.y * T - 2 + bob);
    } }));
    let passo = 0;
    if (jog.movendo) passo = [1, 0, 2, 0][Math.floor((relogio * 8) % 4)];
    ents.push({ y: jog.py / T, desenha: () => g.drawImage(A.pessoa(visualJogador(), jog.dir, passo), Math.round(jog.px), Math.round(jog.py) - 2) });
    ents.sort((a, b) => a.y - b.y).forEach(e => e.desenha());
    // luz do período
    const interno = S.sala !== "rua";
    if (S.periodo === 1) { g.fillStyle = "rgba(255,170,80,.08)"; g.fillRect(0, 0, W, H); }
    if (S.periodo === 2) { g.fillStyle = interno ? "rgba(30,30,80,.16)" : "rgba(20,24,64,.38)"; g.fillRect(0, 0, W, H); if (!interno) { g.fillStyle = "rgba(255,220,120,.25)"; g.fillRect(4 * T + 4, 8 * T - 10, 8, 8); } }
  }
  function desenharTitulo() {
    g.fillStyle = "#1b1512"; g.fillRect(0, 0, W, H);
    // cidade ao fundo
    for (let i = 0; i < 5; i++) {
      const p = M.PREDIOS[i], x = i * 32;
      g.drawImage(A.tile("telhado", { cor: p.cor, lado: "E" }), x, 96); g.drawImage(A.tile("telhado", { cor: p.cor, lado: "D" }), x + 16, 96);
      g.drawImage(A.tile("fachada", { parede: p.parede, lado: "E", icone: p.icone }), x, 112); g.drawImage(A.tile("janelaFachada", { parede: p.parede, lado: "D" }), x + 16, 112);
    }
    for (let x = 0; x < 10; x++) g.drawImage(A.tile("piso", { piso: "calcada" }), x * 16, 128);
    // moedas caindo
    for (let i = 0; i < 9; i++) {
      const y = ((relogio * (18 + i * 3) + i * 37) % 90) - 10, x = (i * 41 + 13) % 150;
      g.fillStyle = "#1b1512"; g.fillRect(x, y, 6, 6); g.fillStyle = "#e2a83c"; g.fillRect(x + 1, y + 1, 4, 4); g.fillStyle = "#f6f1e6"; g.fillRect(x + 2, y + 2, 1, 1);
    }
    g.drawImage(A.coruja(Math.floor(relogio * 2) % 7 === 0), 72, 126 + Math.round(Math.sin(relogio * 3)));
  }

  /* ================= movimento ================= */
  function posicionar() { jog.x = S.x; jog.y = S.y; jog.px = S.x * T; jog.py = S.y * T; jog.dir = S.dir; jog.movendo = false; }
  const DELTA = { cima: [0, -1], baixo: [0, 1], esq: [-1, 0], dir: [1, 0] };
  function livre(x, y) {
    if (x < 0 || y < 0 || x > 9 || y > 8) return false;
    if (M.celula(S.sala, x, y, S).solido) return false;
    return !M.npcsDa(S.sala, S).some(n => n.x === x && n.y === y);
  }
  let ultimoBate = 0;
  function atualizarMundo(dt) {
    if (!jog.movendo) {
      const d = ["cima", "baixo", "esq", "dir"].find(k => seg[k]);
      if (!d) { jog.espera = 0; return; }
      if (d !== jog.dir) { jog.dir = d; S.dir = d; jog.espera = 0.07; sujo = true; return; }
      if (jog.espera > 0) { jog.espera -= dt; return; }
      const [dx, dy] = DELTA[d], nx = jog.x + dx, ny = jog.y + dy;
      if (!livre(nx, ny)) { if (relogio - ultimoBate > 0.35) { ultimoBate = relogio; som("bate"); } return; }
      jog.movendo = true; jog.de = { x: jog.x, y: jog.y }; jog.x = nx; jog.y = ny; jog.t = 0;
    } else {
      jog.t = Math.min(1, jog.t + dt / 0.17);
      jog.px = (jog.de.x + (jog.x - jog.de.x) * jog.t) * T;
      jog.py = (jog.de.y + (jog.y - jog.de.y) * jog.t) * T;
      if (jog.t >= 1) { jog.movendo = false; S.x = jog.x; S.y = jog.y; sujo = true; chegou(); }
    }
  }
  function chegou() {
    const cel = M.celula(S.sala, jog.x, jog.y, S);
    if (cel.porta) executar(async J => {
      const pode = Roteiro.podeEntrar(S, cel.porta);
      if (!pode.ok) { som("bate"); S.y = 3; S.dir = "baixo"; posicionar(); await J.fala(pode.quem || "", pode.msg); return; }
      await J.trocarSala(cel.porta);
      await Roteiro.aoEntrar(J, cel.porta);
      await J.eventos("entrar", cel.porta);
    });
    else if (cel.saida) executar(async J => { await J.trocarSala("rua"); await J.eventos("entrar", "rua"); });
  }
  function interagir() {
    const [dx, dy] = DELTA[jog.dir], fx = jog.x + dx, fy = jog.y + dy;
    const npc = M.npcsDa(S.sala, S).find(n => n.x === fx && n.y === fy);
    if (npc) {
      const oposto = { cima: "baixo", baixo: "cima", esq: "dir", dir: "esq" }[jog.dir];
      virados[npc.id] = oposto;
      executar(async J => { try { await Roteiro.interagir(J, { npc: npc.id }); } finally { delete virados[npc.id]; } });
      return;
    }
    const cel = M.celula(S.sala, fx, fy, S);
    if (cel.obj) executar(J => Roteiro.interagir(J, { obj: cel.obj }));
    else if (cel.placa) executar(J => J.fala("", cel.placa + "."));
  }

  /* ================= laço principal ================= */
  let ultimo = performance.now();
  function quadro(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora; relogio += dt;
    if (modo === "titulo") desenharTitulo();
    else if (microAtivo) { microAtivo.update(dt); microAtivo.draw(g); }
    else if (S) { if (modo === "mundo") atualizarMundo(dt); desenharMundo(); }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  /* ================= interface: HUD, avisos, efeitos ================= */
  const img = (n, cls) => '<img class="ic ' + (cls || "") + '" src="' + A.icone(n, 2) + '" alt="">';
  function atualizarHUD() {
    if (!S) return;
    $("#hQuando").textContent = L.quando(S);
    const p = S.fase === "fim" ? "" : L.PERIODOS[S.periodo];
    $("#hPeriodo").innerHTML = S.fase === "fim" ? "" : img(S.periodo === 2 ? "lua" : "sol") + " " + p + ' <span class="pontos">' + [0, 1, 2].map(i => (i < S.periodo ? "●" : i === S.periodo ? "◉" : "○")).join("") + "</span>";
    $("#bE").style.width = S.energia + "%"; $("#bE").className = S.energia < 25 ? "baixo" : "";
    $("#bH").style.width = S.humor + "%"; $("#bH").className = S.humor < 25 ? "baixo" : "";
    $("#hDin").innerHTML = img("dinheiro") + " " + L.reais(S.dinheiro) + (S.divida > 0 ? ' <span class="divida">−' + L.reais(S.divida).replace("R$ ", "") + "</span>" : "");
  }
  let avisoT = 0;
  function aviso(t, ms) {
    const el = $("#aviso"); el.textContent = t; el.hidden = false; el.classList.remove("some");
    clearTimeout(avisoT); avisoT = setTimeout(() => { el.classList.add("some"); setTimeout(() => (el.hidden = true), 300); }, ms || 2600);
  }
  const ROTULO_EF = { energia: "energia", humor: "humor", dinheiro: "dinheiro", conhecimento: "livro", contatos: "contatos", reputacao: "estrela" };
  function flutuar(ef) {
    const partes = Object.keys(ef || {}).filter(k => ROTULO_EF[k] && ef[k]).map(k => {
      const v = Math.round(ef[k] * 10) / 10, sinal = v > 0 ? "+" : "−";
      const n = k === "dinheiro" ? "R$ " + Math.abs(Math.round(v)) : String(Math.abs(v)).replace(".", ",");
      return '<span class="' + (v > 0 ? "mais" : "menos") + '">' + img(ROTULO_EF[k]) + sinal + n + "</span>";
    });
    if (!partes.length) return;
    const el = document.createElement("div"); el.className = "flut"; el.innerHTML = partes.join(" ");
    $("#flutua").appendChild(el); setTimeout(() => el.remove(), 2200);
    atualizarHUD();
  }
  function mostrarLocal(nome) {
    const el = $("#local"); el.textContent = nome; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
  }

  /* ================= diálogos ================= */
  const espera = ms => new Promise(r => setTimeout(r, ms));
  function retrato(quem) {
    const c = $("#retrato"), gg = c.getContext("2d");
    gg.imageSmoothingEnabled = false; gg.clearRect(0, 0, 16, 16);
    if (!quem) { c.hidden = true; return; }
    c.hidden = false;
    if (quem === "moeda") gg.drawImage(A.coruja(false), 0, 0);
    else if (quem === "eu") gg.drawImage(A.pessoa(visualJogador(), "baixo", 0), 0, 0);
    else { const n = M.NPCS.find(x => x.id === quem); if (n && n.visual) gg.drawImage(A.pessoa(n.visual, "baixo", 0), 0, 0); else if (Roteiro.VISUAIS[quem]) gg.drawImage(A.pessoa(Roteiro.VISUAIS[quem], "baixo", 0), 0, 0); else c.hidden = true; }
  }
  function paginar(t) {
    const max = 125, out = [];
    let resto = t.trim();
    while (resto.length > max) {
      let corte = -1;
      for (const sep of [". ", "! ", "? ", ": ", ", ", " "]) { const i = resto.lastIndexOf(sep, max); if (i > 40) { corte = i + sep.length - 1; break; } }
      if (corte < 0) corte = max;
      out.push(resto.slice(0, corte + 1).trim()); resto = resto.slice(corte + 1).trim();
    }
    if (resto) out.push(resto);
    return out;
  }
  function nomeDe(quem) { if (quem === "eu") return S ? S.perso.nome : "Você"; return (Roteiro.NOMES[quem]) || ""; }
  function digitar(texto, el) {
    return new Promise(res => {
      let i = 0, pronto = false;
      el.textContent = "";
      const passo = () => {
        if (pronto) return;
        i += 1; el.textContent = texto.slice(0, i);
        if (i % 2 === 0 && texto[i - 1] !== " ") som("texto");
        if (i >= texto.length) { pronto = true; res(); return; }
        setTimeout(passo, /[.,!?]/.test(texto[i - 1]) ? 70 : 22);
      };
      passo();
      digitar.completar = () => { if (!pronto) { pronto = true; el.textContent = texto; res(); } };
    });
  }
  async function mostrarTexto(quem, texto, aguardar) {
    const cx = $("#caixa");
    cx.hidden = false; retrato(quem);
    const nome = nomeDe(quem);
    $("#quem").textContent = nome; $("#quem").hidden = !nome;
    cx.classList.toggle("narrador", !quem);
    const paginas = paginar(L.texto(texto, S));
    for (let k = 0; k < paginas.length; k++) {
      const ultima = k === paginas.length - 1;
      cx.classList.remove("pronto");
      let digitando = true;
      const fim = digitar(paginas[k], $("#fala")).then(() => { digitando = false; cx.classList.add("pronto"); });
      if (!aguardar && ultima) { await new Promise(res => { const tirar = ouvir(b => { if (b === "A" || b === "B") digitar.completar(); }); fim.then(() => { tirar(); res(); }); cx.onclick = () => digitar.completar(); }); return; }
      await new Promise(res => {
        let tirar;
        const avancar = () => { if (digitando) { digitar.completar(); return; } tirar(); cx.onclick = null; res(); };
        tirar = ouvir(b => { if (b === "A" || b === "B") avancar(); });
        cx.onclick = avancar;
      });
    }
  }
  async function fala(quem, texto) { await mostrarTexto(quem, texto, true); fecharCaixa(); }
  function fecharCaixa() { $("#caixa").hidden = true; $("#caixa").onclick = null; }
  async function escolha(opcoes, quem, pergunta) {
    if (pergunta) await mostrarTexto(quem, pergunta, false); else fecharCaixa();
    const el = $("#escolhas");
    const ops = opcoes.map(o => (typeof o === "string" ? { t: o } : o));
    let i = 0;
    el.innerHTML = ops.map((o, k) => '<button data-i="' + k + '"' + (o.desligada ? ' class="off"' : "") + ">" + esc(L.texto(o.t, S)) + (o.sub ? "<small>" + esc(L.texto(o.sub, S)) + "</small>" : "") + "</button>").join("");
    el.hidden = false;
    const marcar = () => el.querySelectorAll("button").forEach((b, k) => b.classList.toggle("sel", k === i));
    marcar();
    const abriu = performance.now();
    return new Promise(res => {
      let tirar;
      const fim = k => { tirar(); el.hidden = true; el.innerHTML = ""; fecharCaixa(); som("ok"); res(k); };
      tirar = ouvir(b => {
        if (b === "A" && performance.now() - abriu < 160) return;   // evita escolher sem querer ao pular o texto
        if (b === "cima") { i = (i + ops.length - 1) % ops.length; marcar(); som("mover"); }
        else if (b === "baixo") { i = (i + 1) % ops.length; marcar(); som("mover"); }
        else if (b === "A") fim(i);
      });
      el.onclick = ev => { const b = ev.target.closest("button"); if (b) fim(+b.dataset.i); };
    });
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ================= painel (janelas por cima de tudo) ================= */
  function painel(opts) {
    return new Promise(res => {
      const p = $("#painel"), j = p.querySelector(".janela");
      const antes = modo;
      if (modo === "mundo") modo = "menu";
      let tirar;
      const fechar = v => { tirar(); p.hidden = true; j.innerHTML = ""; p.onclick = null; if (modo === "menu") modo = antes; res(v); };
      const render = () => {
        j.className = "janela " + (opts.classe || "");
        j.innerHTML = (opts.titulo ? '<div class="jtopo"><b>' + opts.titulo + "</b>" + (opts.fechar !== false ? '<button class="x" data-fechar>✕</button>' : "") + "</div>" : "") + '<div class="jcorpo">' + (typeof opts.html === "function" ? opts.html() : opts.html) + "</div>";
        if (opts.depois) opts.depois(j, render, fechar);
      };
      opts.render = render;
      render();
      p.hidden = false;
      j.scrollTop = 0;
      tirar = ouvir(b => { if (b === "B" && opts.fechar !== false) fechar(null); else if ((b === "A") && opts.aoA) opts.aoA(fechar); });
      p.onclick = ev => {
        if (ev.target === p && opts.fechar !== false && opts.foraFecha) { fechar(null); return; }
        const t = ev.target.closest("[data-fechar],[data-v]");
        if (!t) return;
        if (t.hasAttribute("data-fechar")) { som("ok"); fechar(null); return; }
        const v = t.getAttribute("data-v");
        if (opts.aoClicar) { const r = opts.aoClicar(v, t, fechar, render); if (r !== undefined) fechar(r); }
        else fechar(v);
      };
    });
  }
  function confirmarCaixa(titulo, texto, sim, nao) {
    return painel({ titulo, fechar: true, html: "<p>" + texto + '</p><div class="botoes"><button class="bt pri" data-v="1">' + (sim || "Sim") + '</button><button class="bt" data-v="0">' + (nao || "Cancelar") + "</button></div>" }).then(v => v === "1");
  }

  /* ================= cenas ================= */
  async function fade(sai) {
    const f = $("#fade");
    f.classList.toggle("on", !!sai);
    await espera(240);
  }
  async function trocarSala(sala, pos) {
    som("porta");
    await fade(true);
    const de = S.sala;
    S.sala = sala;
    const p = pos || (sala === "rua" ? M.saidaPara(de) : M.entradaSala());
    S.x = p.x; S.y = p.y; S.dir = p.dir;
    posicionar(); fundoChave = "";
    await fade(false);
    mostrarLocal(M.nomeSala(sala));
  }
  async function executar(fn) {
    if (!S) return;
    if (profundidade === 0 && modo !== "mundo") return;
    profundidade++;
    if (profundidade === 1) { base = L.clone(S); modo = "cena"; }
    try { await fn(J); }
    catch (err) { console.error(err); aviso("Ops, algo deu errado: " + err.message); }
    finally {
      profundidade--;
      if (profundidade === 0) { modo = "mundo"; fecharCaixa(); confirmar(); atualizarHUD(); fundoChave = ""; }
    }
  }
  async function passarTempo() {
    const acabou = L.avancarPeriodo(S);
    atualizarHUD();
    if (acabou) await fimDoMes();
    confirmar();
    await verificar();
  }
  async function verificar() {
    let guarda = 0;
    while (S.pendente && guarda++ < 8) {
      const antes = S.pendente;
      await Roteiro.etapa(J, antes);
      confirmar(); atualizarHUD();
      if (S.pendente === antes) break;
    }
    await eventos("periodo");
  }
  async function eventos(gatilho, sala) {
    for (let i = 0; i < 12; i++) {
      const ev = Roteiro.EVENTOS.find(v => (v.gatilho || "periodo") === gatilho && (!v.sala || v.sala === (sala || S.sala)) && !S.flags["ev:" + v.id] && v.quando(S));
      if (!ev) break;
      S.flags["ev:" + ev.id] = true;
      await ev.cena(J);
      confirmar(); atualizarHUD();
    }
  }
  async function fimDoMes() {
    await fade(true);
    S.sala = "casa"; S.x = 1; S.y = 2; S.dir = "esq"; posicionar(); fundoChave = "";
    const ext = L.fecharMes(S);
    atualizarHUD();
    await fade(false);
    som("moeda");
    await mostrarExtrato(ext);
    await Roteiro.aposFechamento(J, ext);
  }
  function linhaExt(i) { return '<div class="lin"><span>' + esc(i.nome) + '</span><b class="' + (i.v >= 0 ? "mais" : "menos") + '">' + (i.v >= 0 ? "+" : "−") + L.reais(Math.abs(i.v)) + "</b></div>"; }
  function mostrarExtrato(ext) {
    const rec = ext.itens.filter(i => i.v > 0), desp = ext.itens.filter(i => i.v < 0);
    const tot = ext.itens.reduce((s, i) => s + i.v, 0);
    const html = '<p class="dim">Zzz… você dormiu e o mês virou. ' + img("energia") + " +" + ext.sono + " de energia.</p>" +
      "<h4>Entrou</h4>" + (rec.map(linhaExt).join("") || '<p class="dim">Nada.</p>') +
      "<h4>Saiu</h4>" + (desp.map(linhaExt).join("") || '<p class="dim">Nada.</p>') +
      '<div class="lin total"><span>Resultado do mês</span><b class="' + (tot >= 0 ? "mais" : "menos") + '">' + (tot >= 0 ? "+" : "−") + L.reais(Math.abs(tot)) + "</b></div>" +
      '<div class="lin"><span>Dinheiro agora</span><b>' + L.reais(ext.saldoDepois) + "</b></div>" +
      (ext.virouDivida ? '<p class="alerta">Faltaram ' + L.reais(ext.virouDivida) + " e isso virou dívida.</p>" : "") +
      (ext.divida ? '<div class="lin"><span>Dívida (juros de 12% ao mês)</span><b class="menos">' + L.reais(ext.divida) + "</b></div>" : "") +
      (ext.jurosDivida ? '<p class="dim">Só de juros, a dívida cresceu ' + L.reais(ext.jurosDivida) + " neste mês.</p>" : "") +
      (ext.investido ? '<div class="lin"><span>Investido</span><b class="mais">' + L.reais(ext.investido) + " (+" + ext.rendimento.toFixed(2).replace(".", ",") + ")</b></div>" : "") +
      '<div class="botoes"><button class="bt pri" data-v="ok">Continuar</button></div>';
    return painel({ titulo: "Extrato do mês", html, fechar: false, aoA: f => f("ok") });
  }

  /* ação que gasta o período: confirma, aplica, mostra e passa o tempo */
  async function acao(id, opts) {
    opts = opts || {};
    const a = L.ACOES[id], p = L.podeAcao(S, id);
    if (!p.ok) { som("erro"); await fala(opts.quem || "", p.motivo); return false; }
    const per = L.PERIODOS[S.periodo].toLowerCase();
    if (!opts.direto) {
      const custo = a.energia < 0 ? " · energia " + a.energia : " · energia +" + a.energia;
      const r = await escolha([{ t: "Sim", sub: "gasta a " + per + custo + (a.custo ? " · " + L.reais(L.preco(S, a.custo)) : "") }, "Agora não"], opts.quem || "", opts.pergunta || (a.nome + "?"));
      if (r !== 0) return false;
    }
    await fade(true);
    const r = L.aplicarAcao(S, id);
    await espera(150);
    await fade(false);
    flutuar(r.efeitos);
    if (opts.texto) await fala(opts.quemTexto || "", opts.texto);
    if (r.cansado) await fala("", "Você estava cansad[o|a|e] ou desanimad[o|a|e] e rendeu menos que o normal.");
    if (opts.depois) await opts.depois(r);
    await passarTempo();
    return true;
  }

  async function mostrarConceito(id) {
    const c = L.conceito(id);
    if (!c) return;
    const novo = L.desbloquear(S, id);
    if (!novo) return;
    som("conceito");
    L.anotar(S, "Aprendeu: " + c.titulo + ".");
    await painel({
      titulo: "Novo conceito no Caderno!", classe: "conceito", fechar: false, aoA: f => f("ok"),
      html: '<div class="carta"><div class="selo">' + img("livro", "grande") + '</div><h3>' + c.titulo + "</h3><p>" + c.texto + '</p><p class="ex"><b>No jogo:</b> ' + c.exemplo + "</p></div>" +
        '<p class="dim">' + S.conceitos.length + " de " + L.CONCEITOS.length + ' conceitos · Veja todos no celular › Caderno.</p><div class="botoes"><button class="bt pri" data-v="ok">Anotado!</button></div>'
    });
  }
  async function curtiu(cat, pergunta) {
    if (L.perguntouDemais(S, cat)) return;
    const r = await escolha([{ t: "👍 Curti", sub: "quero mais disso" }, { t: "😐 Tanto faz" }, { t: "👎 Não curti", sub: "não é pra mim" }], "", pergunta || ("Isso é pra mim? " + L.CATS[cat] + ": o que achou?"));
    L.curtir(S, cat, r === 0 ? 1 : r === 2 ? -1 : 0);
    if (r !== 1) aviso("Anotado no seu relatório \"Isso é pra mim?\"");
  }

  /* API que o roteiro usa */
  const J = {
    get e() { return S; }, L,
    fala, escolha, painel, aviso, flutuar, som, espera, fade, trocarSala, acao, passarTempo, eventos, confirmar,
    pergunta: (quem, texto, opcoes) => escolha(opcoes, quem, texto),
    mudar(d) { const r = L.mudar(S, d); flutuar(r); return r; },
    conceito: mostrarConceito, curtiu,
    flag(k, v) { if (v === undefined) return S.flags[k]; S.flags[k] = v; },
    anotar: t => L.anotar(S, L.texto(t, S)),
    async ir(sala, x, y, dir) { await fade(true); S.sala = sala; S.x = x; S.y = y; S.dir = dir || "baixo"; posicionar(); fundoChave = ""; await fade(false); },
    redesenhar() { fundoChave = ""; atualizarHUD(); },
    async micro(tipo, opts) {
      const antes = modo; modo = "micro";
      try { return await Micro.jogar(tipo, apiMicro, opts || {}); }
      finally { microAtivo = null; modo = antes; $("#microUI").innerHTML = ""; $("#microUI").hidden = true; }
    },
    abrirLoja: () => telaLoja(),
    abrirBanco: () => telaBanco(),
    relatorioFinal: () => telaRelatorio(true),
    texto: t => L.texto(t, S)
  };
  const apiMicro = {
    W, H, g, seg, A, L, ouvir, som, espera, esc,
    get e() { return S; },
    ui: $("#microUI"),
    ativar(m) { microAtivo = m; },
    toque(alvo) { // posição do toque em coordenadas da tela 160×144
      const r = cv.getBoundingClientRect();
      return { x: (alvo.clientX - r.left) / r.width * W, y: (alvo.clientY - r.top) / r.height * H };
    },
    canvas: cv
  };

  /* ================= celular ================= */
  const APPS = [
    ["status", "Status", "estrela"], ["caderno", "Caderno", "livro"], ["financas", "Finanças", "dinheiro"], ["lar", "Lar", "coracao"],
    ["pramim", "Isso é pra mim?", "humor"], ["diario", "Diário", "sol"], ["ajustes", "Ajustes", "energia"]
  ];
  function abrirCelular() {
    if (!S || modo !== "mundo") return;
    som("ok");
    painel({
      titulo: "Celular", classe: "celular",
      html: () => '<p class="dim">' + L.quando(S) + " · " + (S.fase === "fim" ? "" : L.PERIODOS[S.periodo]) + '</p><div class="apps">' +
        APPS.map(a => '<button class="app" data-v="' + a[0] + '">' + img(a[2], "grande") + "<span>" + a[1] + "</span></button>").join("") + "</div>" +
        '<p class="dim pe">Dica: A interage, B abre e fecha o celular. O jogo salva sozinho.</p>',
      aoClicar: (v, t, fechar) => { fechar(null); setTimeout(() => abrirApp(v), 30); }
    });
  }
  function abrirApp(v) {
    if (v === "status") telaStatus(); else if (v === "caderno") telaCaderno(); else if (v === "financas") telaFinancas();
    else if (v === "lar") telaLoja(); else if (v === "pramim") telaRelatorio(false); else if (v === "diario") telaDiario(); else if (v === "ajustes") telaAjustes(true);
  }
  const voltar = '<div class="botoes"><button class="bt" data-v="voltar">← Voltar</button></div>';
  const aoVoltar = v => { if (v === "voltar") { setTimeout(abrirCelular, 30); return null; } };
  const barra = (v, max) => '<i class="barra"><b style="width:' + Math.min(100, v / max * 100) + '%"></b></i>';
  function telaStatus() {
    const c = A.novaTela(16, 16); c[1].drawImage(A.pessoa(visualJogador(), "baixo", 0), 0, 0);
    const n = S.notas.length ? (S.notas.reduce((s, x) => s + x.nota, 0) / S.notas.length).toFixed(1).replace(".", ",") : "—";
    const fac = S.faculdade === "publica" ? "Universidade pública" : S.faculdade === "particular" ? "Faculdade particular (bolsa)" : "Ensino médio";
    const est = S.estagio ? " · Estágio: " + Roteiro.EMPRESAS[S.estagio].nome : "";
    painel({
      titulo: "Status", aoClicar: aoVoltar,
      html: '<div class="perfil"><img class="sprite" src="' + c[0].toDataURL() + '"><div><b>' + esc(S.perso.nome) + "</b><br><span class=dim>" + fac + est + "</span><br><span class=dim>Traço: " + Roteiro.TRACOS[S.perso.traco] + "</span></div></div>" +
        '<div class="lin">' + img("energia") + " Energia " + barra(S.energia, 100) + "<b>" + S.energia + "</b></div>" +
        '<div class="lin">' + img("humor") + " Humor " + barra(S.humor, 100) + "<b>" + S.humor + "</b></div>" +
        '<div class="lin">' + img("livro") + " Conhecimento <b>" + Math.round(S.conhecimento) + "</b></div>" +
        '<div class="lin">' + img("contatos") + " Contatos <b>" + Math.round(S.contatos) + "</b></div>" +
        '<div class="lin">' + img("estrela") + " Reputação <b>" + Math.round(S.reputacao) + "</b></div>" +
        '<div class="lin">Média das provas <b>' + n + "</b></div>" +
        "<h4>Amizades</h4>" + Object.keys(S.amizade).filter(k => Roteiro.NOMES[k] && S.amizade[k] > 0 && (k !== "chefe" || S.estagio) && (k !== "duda" || S.moradia === "republica")).map(k => '<div class="lin">' + Roteiro.NOMES[k] + " " + barra(S.amizade[k], 100) + "</div>").join("") + voltar
    });
  }
  function telaCaderno() {
    const vistos = L.CONCEITOS.filter(c => S.conceitos.includes(c.id));
    painel({
      titulo: "Caderno do Economista", aoClicar: aoVoltar,
      html: '<p class="dim">' + vistos.length + " de " + L.CONCEITOS.length + " conceitos descobertos.</p>" +
        (vistos.length ? vistos.map(c => '<details class="cart"><summary>' + c.titulo + "</summary><p>" + c.texto + '</p><p class="ex"><b>No jogo:</b> ' + c.exemplo + "</p></details>").join("") : '<p class="dim">Ainda nada. O Prof. Moeda aparece quando algo da sua vida tiver nome em economia.</p>') +
        (L.CONCEITOS.length > vistos.length ? '<p class="dim">' + "▒".repeat(Math.min(12, L.CONCEITOS.length - vistos.length)) + " " + (L.CONCEITOS.length - vistos.length) + " por descobrir</p>" : '<p class="mais">Caderno completo!</p>') + voltar
    });
  }
  function telaFinancas() {
    const ext = S.ultimoExtrato;
    painel({
      titulo: "Finanças", aoClicar: aoVoltar,
      html: '<div class="lin">' + img("dinheiro") + " Dinheiro <b>" + L.reais(S.dinheiro) + "</b></div>" +
        '<div class="lin">Investido <b class="mais">' + L.reais(S.investido) + "</b></div>" +
        '<div class="lin">Dívida <b class="' + (S.divida ? "menos" : "") + '">' + L.reais(S.divida) + "</b></div>" +
        (S.cartao.tem ? '<div class="lin">Cartão: usado <b>' + L.reais(L.usadoCartao(S)) + " de " + L.reais(S.cartao.limite) + "</b></div>" + (S.cartao.parcelas.length ? '<p class="dim">Parcelas: ' + S.cartao.parcelas.map(p => L.reais(p.valor) + " × " + p.restantes).join(", ") + "</p>" : "") : '<p class="dim">Sem cartão de crédito.</p>') +
        '<div class="lin">Selic <b>' + String(S.selic).replace(".", ",") + "% ao ano</b></div>" +
        '<div class="lin">Preços desde o começo <b>+' + Math.round((S.indice - 1) * 100) + "%</b></div>" +
        (ext ? "<h4>Último mês</h4>" + ext.itens.map(linhaExt).join("") : '<p class="dim">O primeiro extrato chega no fim do mês.</p>') +
        '<p class="dim">Para investir, resgatar ou pagar dívida, vá ao Banco Ponte.</p>' + voltar
    });
  }
  function telaLoja() {
    return painel({
      titulo: "Lar · loja de móveis", aoClicar: (v, t, fechar, render) => {
        if (v === "voltar") { if (modo === "menu") setTimeout(abrirCelular, 30); return null; }
        const [id, forma, n] = v.split(":");
        if (!forma) return;
        const r = L.comprar(S, id, forma, +n || 1);
        if (!r.ok) { som("erro"); aviso(r.motivo); return; }
        som("moeda"); fundoChave = ""; L.anotar(S, "Comprou: " + L.MOVEIS[id].nome + "."); salvar(); atualizarHUD();
        aviso(L.MOVEIS[id].nome + " comprad" + (/a$/.test(L.MOVEIS[id].nome) || id === "planta" || id === "luminaria" || id === "cama_boa" || id === "estante" ? "a" : "o") + "! Já está na sua casa.");
        render();
      },
      html: () => '<p class="dim">Você tem ' + L.reais(S.dinheiro) + (S.cartao.tem ? " · cartão livre: " + L.reais(Math.max(0, S.cartao.limite - L.usadoCartao(S))) : "") + "</p>" +
        Object.keys(L.MOVEIS).map(id => {
          const m = L.MOVEIS[id], p = L.preco(S, m.preco), tem = S.moveis.includes(id);
          return '<div class="item"><div><b>' + m.nome + "</b> <span class=preco>" + L.reais(p) + "</span><br><span class=dim>" + m.desc + "</span></div>" +
            (tem ? '<span class="tem">✓ Já tem</span>' : '<div class="formas"><button class="bt mini" data-v="' + id + ':dinheiro">À vista</button>' +
              (S.cartao.tem ? '<button class="bt mini" data-v="' + id + ':cartao:1">Cartão</button>' + (p >= 300 ? '<button class="bt mini" data-v="' + id + ':cartao:3">3× ' + L.reais(p / 3) + "</button>" : "") + (p >= 900 ? '<button class="bt mini" data-v="' + id + ':cartao:6">6× ' + L.reais(p / 6) + "</button>" : "") : "") + "</div>") + "</div>";
        }).join("") + '<p class="dim">Compra no cartão vai para a fatura do fim do mês. Se não der para pagar, vira dívida com juros.</p>' + voltar
    });
  }
  async function telaBanco() {
    for (;;) {
      const ops = ["Investir", "Resgatar", "Pagar dívida", "Ver minha situação", "Sair"];
      const r = await escolha(ops, "gerente", "Dinheiro " + L.reais(S.dinheiro) + " · Investido " + L.reais(S.investido) + (S.divida ? " · Dívida " + L.reais(S.divida) : "") + ". O que vai ser?");
      if (r === 4) return;
      if (r === 3) { await fala("gerente", "O investimento rende cerca de " + (L.taxaInvest(S) * 100).toFixed(2).replace(".", ",") + "% ao mês, com a Selic a " + String(S.selic).replace(".", ",") + "% ao ano. A dívida cresce 12% ao mês. Faça a conta: pagar dívida quase sempre vem primeiro."); continue; }
      const valores = [50, 100, 500, 1000];
      const lim = r === 0 ? S.dinheiro : r === 1 ? Math.floor(S.investido) : Math.min(S.dinheiro, Math.ceil(S.divida));
      if (lim <= 0) { som("erro"); await fala("gerente", r === 0 ? "Você não tem dinheiro disponível para investir." : r === 1 ? "Não há nada investido para resgatar." : (S.divida <= 0 ? "Você não tem dívida. Parabéns!" : "Você não tem dinheiro para pagar agora.")); continue; }
      const opcoes = valores.filter(v => v < lim).map(v => L.reais(v)).concat(["Tudo (" + L.reais(lim) + ")", "Voltar"]);
      const k = await escolha(opcoes, "gerente", "Quanto?");
      if (k === opcoes.length - 1) continue;
      const v = k === opcoes.length - 2 ? lim : valores.filter(x => x < lim)[k];
      const res = r === 0 ? L.investir(S, v) : r === 1 ? L.resgatar(S, v) : L.pagarDivida(S, v);
      if (!res.ok) { som("erro"); await fala("gerente", res.motivo); continue; }
      som("moeda"); atualizarHUD();
      if (r === 0) { L.anotar(S, "Investiu " + L.reais(v) + "."); await fala("gerente", "Feito! Seu dinheiro agora rende juros todo mês. Juros a seu favor, que beleza."); if (!S.conceitos.includes("juros_compostos")) { await fala("moeda", "Pi-piu! Repara: o rendimento de um mês passa a render no mês seguinte."); await J.conceito("juros_compostos"); } }
      else if (r === 1) await fala("gerente", "Resgatado. O dinheiro já está na sua conta.");
      else { L.anotar(S, "Pagou " + L.reais(res.pago) + " de dívida."); await fala("gerente", S.divida ? "Pago! Ainda faltam " + L.reais(S.divida) + "." : "Dívida quitada! Que alívio, hein?"); }
    }
  }
  function telaRelatorio(final) {
    const r = L.relatorio(S);
    const top = r.carreiras.slice(0, 2), fim = r.carreiras[r.carreiras.length - 1];
    const poucos = r.respostas < 3;
    const html = (final ? "<p>Fim do capítulo 1! Juntando tudo o que você jogou, curtiu e escolheu:</p>" : '<p class="dim">Seu relatório até agora. Ele fica mais preciso a cada 👍 e 👎 que você responde no jogo.</p>') +
      (poucos ? '<p class="alerta">Ainda há poucas respostas. Continue jogando e respondendo "Isso é pra mim?".</p>' : "") +
      "<h4>Você curtiu</h4>" + (r.gostou.length ? "<p>" + r.gostou.join(" · ") + "</p>" : '<p class="dim">Ainda não dá para dizer.</p>') +
      (r.naoGostou.length ? "<h4>Não curtiu tanto</h4><p>" + r.naoGostou.join(" · ") + "</p>" : "") +
      "<h4>Combina com você</h4>" + top.map(c => '<div class="cart aberto"><b>' + c.nome + "</b><p>" + c.dia + "</p></div>").join("") +
      "<h4>Talvez não seja a sua praia</h4><p><b>" + fim.nome + ".</b> " + fim.dia + "</p>" +
      '<h4>Seus números</h4><div class="lin">Conceitos aprendidos <b>' + r.conceitos + "/" + r.totalConceitos + "</b></div>" +
      (r.media !== null ? '<div class="lin">Média na faculdade <b>' + String(r.media).replace(".", ",") + "</b></div>" : "") +
      '<div class="lin">Dinheiro <b>' + L.reais(S.dinheiro) + "</b></div>" + (S.investido ? '<div class="lin">Investido <b>' + L.reais(S.investido) + "</b></div>" : "") + (S.divida ? '<div class="lin">Dívida <b class="menos">' + L.reais(S.divida) + "</b></div>" : "") +
      '<p class="dim">É um jogo: use como pista, não como sentença. A melhor próxima pergunta é para um economista de verdade: "como é a sua semana?"</p>' + (final ? '<div class="botoes"><button class="bt pri" data-v="ok">Fechar</button></div>' : voltar);
    return painel({ titulo: "Isso é pra mim?", html, fechar: !final, aoClicar: final ? undefined : aoVoltar, aoA: final ? f => f("ok") : undefined });
  }
  function telaDiario() {
    painel({ titulo: "Diário", aoClicar: aoVoltar, html: (S.diario.length ? '<ul class="diario">' + S.diario.slice().reverse().map(t => "<li>" + esc(t) + "</li>").join("") + "</ul>" : '<p class="dim">Nada anotado ainda.</p>') + voltar });
  }

  /* ================= dados: exportar, importar, cópias ================= */
  function hoje() { const d = new Date(), p = n => (n < 10 ? "0" : "") + n; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function exportar() {
    const est = S || lerSalvo();
    if (!est) { aviso("Ainda não há jogo para exportar."); return; }
    salvar();
    const txt = JSON.stringify(L.pacote(est), null, 1);
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([txt], { type: "application/json" }));
      a.download = "pixel-e-pib-" + hoje() + ".json";
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      aviso("Arquivo baixado.");
    } catch (e) { aviso("Não deu para baixar. Use 'Copiar texto'."); }
  }
  async function copiarTexto() {
    const est = S || lerSalvo();
    if (!est) { aviso("Ainda não há jogo para copiar."); return; }
    const txt = JSON.stringify(L.pacote(est));
    try { await navigator.clipboard.writeText(txt); aviso("Texto copiado. Cole num lugar seguro."); }
    catch (e) { await painel({ titulo: "Copie o texto", html: '<textarea class="campo" rows="8" readonly>' + esc(txt) + '</textarea><p class="dim">Toque, selecione tudo e copie.</p>' }); }
  }
  async function trocarJogo(novo, rotulo) {
    const atual = (profundidade === 0 ? S : base) || lerSalvo();
    if (atual) Seg.copiaAntes(L.CHAVE, atual, rotulo);
    S = novo; gravar(S);
    if (modo !== "titulo") { posicionar(); fundoChave = ""; atualizarHUD(); }
    else mostrarTitulo();
  }
  async function importar(texto) {
    let o = null;
    try { o = L.limpar(JSON.parse(texto)); } catch (e) { o = null; }
    if (!o) { som("erro"); aviso("Esse arquivo não parece ser um jogo do Pixel & PIB."); return false; }
    const ok = await confirmarCaixa("Importar jogo", "Carregar o jogo de <b>" + esc(o.perso.nome) + "</b> (" + L.quando(o) + ")? O jogo atual vai para as Cópias automáticas, para dar para voltar.", "Importar");
    if (!ok) return false;
    await trocarJogo(o, "antes de importar");
    aviso("Jogo importado.");
    return true;
  }
  function telaAjustes(doCelular) {
    painel({
      titulo: "Ajustes e dados",
      html: () => {
        const cs = Seg.copias(L.CHAVE);
        return '<button class="bt largo" data-v="som">Som: ' + (somLigado ? "ligado" : "desligado") + "</button>" +
          "<h4>Guardar o seu jogo</h4><p class=dim>O jogo salva sozinho neste aparelho. Para levar para outro, exporte e importe.</p>" +
          '<div class="botoes"><button class="bt" data-v="exportar">Baixar arquivo</button><button class="bt" data-v="copiar">Copiar texto</button></div>' +
          '<div class="botoes"><label class="bt">Importar arquivo<input type="file" accept=".json,application/json" hidden id="arqImport"></label><button class="bt" data-v="colar">Colar texto</button></div>' +
          "<h4>Cópias automáticas</h4><p class=dim>Uma por dia, e outra antes de importar, restaurar ou começar jogo novo.</p>" +
          (cs.length ? cs.map((c, i) => '<div class="item"><div><b>' + Seg.nome(c) + "</b><br><span class=dim>" + esc((c.dados.perso || {}).nome || "?") + " · " + esc(L.quando(L.limpar(c.dados) || c.dados)) + '</span></div><button class="bt mini" data-v="rest:' + i + '">Restaurar</button></div>').join("") : '<p class="dim">Nenhuma cópia ainda.</p>') +
          (doCelular ? '<div class="botoes"><button class="bt" data-v="titulo">Voltar à tela inicial</button></div>' + voltar : "");
      },
      depois: (j, render) => {
        const inp = j.querySelector("#arqImport");
        if (inp) inp.onchange = () => { const f = inp.files[0]; if (!f) return; f.text().then(t => importar(t)).then(ok => { if (ok) render(); }); };
      },
      aoClicar: (v, t, fechar, render) => {
        if (v === "voltar") { setTimeout(abrirCelular, 30); return null; }
        if (v === "som") { somLigado = !somLigado; localStorage.setItem("pixel-e-pib:som", somLigado ? "1" : "0"); destravarAudio(); render(); return; }
        if (v === "exportar") { exportar(); return; }
        if (v === "copiar") { copiarTexto(); return; }
        if (v === "colar") {
          fechar(null);
          setTimeout(() => painel({ titulo: "Colar texto", html: '<textarea class="campo" rows="8" id="txtImport" placeholder="Cole aqui o texto exportado"></textarea><div class="botoes"><button class="bt pri" data-v="ok">Importar</button></div>', aoClicar: (vv, tt, ff) => { if (vv === "ok") { const tx = document.querySelector("#txtImport").value; ff(null); importar(tx); } } }), 30);
          return;
        }
        if (v === "titulo") { fechar(null); salvar(); setTimeout(mostrarTitulo, 30); return; }
        if (v.startsWith("rest:")) {
          const c = Seg.copias(L.CHAVE)[+v.slice(5)], o = c && L.limpar(c.dados);
          if (!o) { aviso("Essa cópia está vazia."); return; }
          fechar(null);
          confirmarCaixa("Restaurar cópia", "Voltar para a cópia de <b>" + Seg.nome(c) + "</b> (" + esc(o.perso.nome) + ", " + L.quando(o) + ")? O jogo atual vira uma cópia antes.", "Restaurar").then(ok => { if (ok) trocarJogo(o, "antes de restaurar").then(() => aviso("Cópia restaurada.")); });
        }
      }
    });
  }

  /* ================= tela inicial e criação do personagem ================= */
  function mostrarTitulo() {
    modo = "titulo"; S = null; microAtivo = null;
    $("#topo").classList.add("escondido");
    fecharCaixa(); $("#escolhas").hidden = true;
    const salvo = lerSalvo();
    const t = $("#titulo");
    t.hidden = false;
    t.innerHTML = '<div class="logo"><span>PIXEL</span><em>&amp;</em><span>PIB</span></div><p class="sub">a vida de economista em 8 bits</p><div class="menu">' +
      (salvo ? '<button class="bt pri" data-v="continuar">Continuar<small>' + esc(salvo.perso.nome) + " · " + L.quando(salvo) + "</small></button>" : "") +
      '<button class="bt' + (salvo ? "" : " pri") + '" data-v="novo">Novo jogo</button><button class="bt" data-v="dados">Dados e cópias</button></div>';
    t.onclick = async ev => {
      const b = ev.target.closest("[data-v]"); if (!b) return;
      destravarAudio(); som("ok");
      const v = b.dataset.v;
      if (v === "continuar") { const s = lerSalvo(); if (s) comecar(s); }
      else if (v === "novo") {
        const s = lerSalvo();
        if (s && !(await confirmarCaixa("Novo jogo", "Começar do zero? O jogo de <b>" + esc(s.perso.nome) + "</b> vai para as Cópias automáticas, e dá para restaurar depois.", "Começar"))) return;
        criarPersonagem();
      } else if (v === "dados") telaAjustes(false);
    };
    let tirar = ouvir(b => { if (b === "A" && $("#painel").hidden) { const p = t.querySelector(".pri"); if (p) p.click(); } });
    mostrarTitulo.tirar && mostrarTitulo.tirar();
    mostrarTitulo.tirar = tirar;
  }
  function comecar(est) {
    if (mostrarTitulo.tirar) { mostrarTitulo.tirar(); mostrarTitulo.tirar = null; }
    S = est; $("#titulo").hidden = true; $("#topo").classList.remove("escondido");
    posicionar(); fundoChave = ""; modo = "mundo"; atualizarHUD();
    mostrarLocal(M.nomeSala(S.sala));
    gravar(S);
    executar(() => verificar());
  }
  const PERGUNTAS_TRACO = [
    { p: "Sábado livre. Você…", o: [["curioso", "Cai num vídeo sobre buracos negros e vê mais dez"], ["sociavel", "Chama a galera para fazer alguma coisa"], ["pratico", "Arruma o quarto e resolve pendências"]] },
    { p: "Trabalho em grupo na escola. Você é quem…", o: [["curioso", "Pesquisa tudo, até o que não precisava"], ["sociavel", "Apresenta e convence a turma"], ["pratico", "Organiza as tarefas e cobra os prazos"]] },
    { p: "Ganhou R$ 100 inesperados. Você…", o: [["curioso", "Compra um livro (ou três)"], ["sociavel", "Paga um lanche para os amigos"], ["pratico", "Guarda. Vai que precisa"]] }
  ];
  function criarPersonagem() {
    const p = { nome: "", pronome: "e", cabelo: 0, corCabelo: 1, pele: 1, roupa: 0, origem: "interior", traco: "curioso" };
    const respostas = [];
    let passo = 0, giro = 0, timer = 0;
    const seletor = (k, nomes, rotulo) => '<div class="sel"><span>' + rotulo + '</span><button class="bt mini" data-v="' + k + ':-1">◀</button><b>' + nomes[p[k]] + '</b><button class="bt mini" data-v="' + k + ':1">▶</button></div>';
    const nomesPele = ["Clara", "Média", "Morena", "Escura"];
    const html = () => {
      if (passo === 0) return '<div class="criacao"><canvas id="prev" width="16" height="16"></canvas><div class="campos">' +
        '<label>Nome<input class="campo" id="nome" maxlength="14" value="' + esc(p.nome) + '" placeholder="Seu nome no jogo" autocomplete="off"></label>' +
        '<div class="sel"><span>Pronome</span>' + [["o", "ele"], ["a", "ela"], ["e", "elu"]].map(([k, n]) => '<button class="bt mini' + (p.pronome === k ? " pri" : "") + '" data-v="pronome:' + k + '">' + n + "</button>").join("") + "</div>" +
        seletor("cabelo", A.NOMES_CABELO, "Cabelo") + seletor("corCabelo", A.NOMES_COR_CABELO, "Cor") + seletor("pele", nomesPele, "Pele") + seletor("roupa", A.NOMES_ROUPA, "Roupa") +
        '</div></div><div class="botoes"><button class="bt pri" data-v="prox">Próximo ›</button></div>';
      if (passo === 1) return "<p>De onde você vem?</p>" +
        '<button class="cart escolha' + (p.origem === "interior" ? " on" : "") + '" data-v="origem:interior"><b>Do interior</b><p>Para fazer faculdade, vai morar numa república na capital. Mais liberdade, mais contas para pagar.</p></button>' +
        '<button class="cart escolha' + (p.origem === "capital" ? " on" : "") + '" data-v="origem:capital"><b>Da capital</b><p>Continua morando com a família. Menos gastos, mas tem que ajudar em casa e encarar o transporte.</p></button>' +
        '<div class="botoes"><button class="bt" data-v="antes">‹ Voltar</button><button class="bt pri" data-v="prox">Próximo ›</button></div>';
      if (passo >= 2 && passo <= 4) { const q = PERGUNTAS_TRACO[passo - 2]; return '<p class="dim">Pergunta ' + (passo - 1) + " de 3</p><p><b>" + q.p + "</b></p>" + q.o.map(([t, txt], i) => '<button class="cart escolha" data-v="resp:' + t + '"><p>' + txt + "</p></button>").join("") + '<div class="botoes"><button class="bt" data-v="antes">‹ Voltar</button></div>'; }
      return '<div class="criacao"><canvas id="prev" width="16" height="16"></canvas><div class="campos"><p><b>' + esc(p.nome || "Alex") + "</b></p><p>" + (p.origem === "interior" ? "Do interior" : "Da capital") + "</p><p>Traço: <b>" + Roteiro.TRACOS[p.traco] + "</b></p><p class=dim>" + Roteiro.TRACOS_DESC[p.traco] + '</p></div></div><div class="botoes"><button class="bt" data-v="antes">‹ Voltar</button><button class="bt pri" data-v="comecar">Começar a vida!</button></div>';
    };
    const desenharPrev = () => {
      const c = document.querySelector("#prev"); if (!c) return;
      const gg = c.getContext("2d"); gg.imageSmoothingEnabled = false; gg.clearRect(0, 0, 16, 16);
      gg.drawImage(A.pessoa({ pele: p.pele, cabelo: p.cabelo, corCabelo: p.corCabelo, roupa: p.roupa }, ["baixo", "esq", "cima", "dir"][giro % 4], 0), 0, 0);
    };
    timer = setInterval(() => { giro++; desenharPrev(); }, 900);
    painel({
      titulo: "Quem é você?", fechar: true, classe: "largo",
      html,
      depois: (j) => { desenharPrev(); const n = j.querySelector("#nome"); if (n) n.oninput = () => { p.nome = n.value; }; },
      aoClicar: (v, t, fechar, render) => {
        const [k, x] = v.split(":");
        if (k === "prox") { if (passo === 0 && !p.nome.trim()) { aviso("Escolha um nome."); const n = document.querySelector("#nome"); if (n) n.focus(); return; } passo++; render(); return; }
        if (k === "antes") { passo = Math.max(0, passo - 1); if (passo >= 2 && passo <= 4) respostas.length = passo - 2; render(); return; }
        if (k === "pronome" || k === "origem") { p[k] = x; render(); return; }
        if (["cabelo", "corCabelo", "pele", "roupa"].includes(k)) { const n = L.OPCOES[k]; p[k] = (p[k] + (+x) + n) % n; giro = 0; render(); return; }
        if (k === "resp") {
          respostas[passo - 2] = x;
          passo++;
          if (passo === 5) { const cont = {}; respostas.forEach(r => (cont[r] = (cont[r] || 0) + 1)); p.traco = Object.keys(cont).sort((a, b) => cont[b] - cont[a] || (a === respostas[0] ? -1 : 1))[0]; }
          render(); return;
        }
        if (k === "comecar") { clearInterval(timer); fechar("ok"); }
      }
    }).then(v => {
      clearInterval(timer);
      if (v !== "ok") return;
      const novo = L.novoJogo(p, Date.now());
      const atual = lerSalvo();
      if (atual) Seg.copiaAntes(L.CHAVE, atual, "antes do jogo novo");
      $("#titulo").hidden = true;
      comecar(novo);
    });
  }

  /* ================= tela e atualização ================= */
  function ajustarTela() {
    const t = $("#tela"), largura = Math.min(window.innerWidth - 16, 520);
    const altDisp = window.innerHeight - $("#controles").offsetHeight - $("#topo").offsetHeight - 24;
    const w = Math.max(240, Math.min(largura, altDisp / 0.9));
    t.style.width = w + "px"; t.style.height = w * 0.9 + "px";
    document.documentElement.style.setProperty("--px", (w / 160).toFixed(3));
  }
  window.addEventListener("resize", ajustarTela);
  ajustarTela();

  function registrarSW() {
    if (!("serviceWorker" in navigator) || !/^https?:/.test(location.protocol)) return;
    navigator.serviceWorker.register("sw.js").then(reg => {
      const avisar = () => { const el = $("#atualizar"); el.hidden = false; };
      if (reg.waiting && navigator.serviceWorker.controller) avisar();
      reg.addEventListener("updatefound", () => {
        const n = reg.installing; if (!n) return;
        n.addEventListener("statechange", () => { if (n.state === "installed" && navigator.serviceWorker.controller) avisar(); });
      });
    }).catch(() => { });
    $("#atualizar button").onclick = () => { salvar(); location.reload(); };
  }

  /* ================= início ================= */
  const inicial = lerSalvo();
  if (inicial) Seg.copiaDoDia(L.CHAVE, inicial);
  Seg.persistir();
  registrarSW();
  mostrarTitulo();
  window.PixelJogo = { get estado() { return S; }, get modo() { return modo; }, apertar, J, agir: fn => executar(fn) };   // usado pelos testes de navegador
})();
