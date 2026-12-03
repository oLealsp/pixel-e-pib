// Teste de navegador do Pixel & PIB (Playwright, tela de celular).
// Rode com:  node testes/navegador.js        (não faz parte do node --test, porque abre um navegador)
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert/strict");

const RAIZ = path.join(__dirname, "..");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const servidor = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const f = path.join(RAIZ, u === "/" ? "index.html" : u);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

const espera = ms => new Promise(r => setTimeout(r, ms));
const erros = [];
let pagina, URL_;

async function situacao(p) {
  return p.evaluate(() => {
    const vis = s => { const el = document.querySelector(s); return !!el && !el.hidden; };
    const S = window.PixelJogo && window.PixelJogo.estado;
    return {
      modo: window.PixelJogo ? window.PixelJogo.modo : "?",
      painel: vis("#painel"), escolhas: vis("#escolhas"), caixa: vis("#caixa"), micro: vis("#microUI"),
      cartaz: !!document.querySelector("#microUI .mcartaz"), plan: !!document.querySelector("#microUI .mplan .mops .bt:not(.certo):not(.errado)"),
      curva: !!document.querySelector("#mStatus"),
      fase: S && S.fase, semestre: S && S.semestre, mes: S && S.mes, periodo: S && S.periodo, pendente: S && S.pendente,
      energia: S && S.energia, x: S && S.x, y: S && S.y, sala: S && S.sala
    };
  });
}
const A = p => p.evaluate(() => window.PixelJogo.apertar("A"));

/* responde tudo o que aparecer (sempre a primeira opção) até voltar a andar livre */
async function bot(p, opts = {}) {
  const max = opts.max || 3000;
  let parado = 0;
  for (let i = 0; i < max; i++) {
    const s = await situacao(p);
    if (opts.ate && opts.ate(s)) return s;
    if (s.painel) {
      const alvo = await p.$("#painel [data-v=ok]") || await p.$("#painel [data-fechar]") || await p.$("#painel .bt.pri");
      if (alvo) await alvo.click(); else await p.evaluate(() => window.PixelJogo.apertar("B"));
      await espera(60); continue;
    }
    if (s.micro) {
      if (s.cartaz) { await p.click("#microUI .mcartaz"); await espera(80); continue; }
      if (s.plan || s.curva) { await A(p); await espera(120); continue; }
      await espera(150); continue;   // caça-dados: o tempo passa sozinho
    }
    if (s.escolhas || s.caixa) { await A(p); await espera(35); continue; }
    if (s.modo === "mundo") { if (++parado > 3) return s; await espera(60); continue; }
    parado = 0;
    await espera(40);
  }
  throw new Error("o bot não terminou: " + JSON.stringify(await situacao(p)));
}

async function novoJogo(p, nome) {
  await p.goto(URL_); await espera(400);
  await p.click("#titulo [data-v=novo]");
  await espera(150);
  if (await p.$("#painel [data-v='1']")) { await p.click("#painel [data-v='1']"); await espera(150); }   // confirmar jogo novo
  await p.fill("#nome", nome);
  await p.click("[data-v='pronome:a']");
  await p.click("#painel [data-v=prox]");
  await p.click("[data-v='origem:interior']");
  await p.click("#painel [data-v=prox]");
  for (let i = 0; i < 3; i++) { await p.click("[data-v^='resp:'] >> nth=0"); await espera(60); }
  await p.click("[data-v=comecar]");
  await espera(400);
}
async function andar(p, tecla, ms) { await p.keyboard.down(tecla); await espera(ms); await p.keyboard.up(tecla); await espera(250); }
async function ir(p, x, y) {
  for (let k = 0; k < 30; k++) {
    const s = await situacao(p);
    if (s.x === x && s.y === y) return;
    if (s.x < x) await andar(p, "ArrowRight", 120); else if (s.x > x) await andar(p, "ArrowLeft", 120);
    else if (s.y < y) await andar(p, "ArrowDown", 120); else await andar(p, "ArrowUp", 120);
  }
  throw new Error("não chegou em " + x + "," + y + ": " + JSON.stringify(await situacao(pagina)));
}
async function olhar(p, dir) { const t = { cima: "ArrowUp", baixo: "ArrowDown", esq: "ArrowLeft", dir: "ArrowRight" }[dir]; await p.keyboard.down(t); await espera(40); await p.keyboard.up(t); await espera(120); }
async function injetar(p, mexer) {
  await p.goto(URL_); await espera(300);
  await p.evaluate(src => {
    const e = Logica.novoJogo({ nome: "Teste", pronome: "e", origem: "interior", traco: "pratico" }, 5);
    e.pendente = "";
    new Function("e", "Logica", src)(e, Logica);
    localStorage.setItem(Logica.CHAVE, JSON.stringify(e));
  }, mexer);
  await p.reload(); await espera(300);
  await p.click("#titulo [data-v=continuar]");
  await espera(400);
}
const estado = p => p.evaluate(() => JSON.parse(JSON.stringify(window.PixelJogo.estado)));
const salvo = p => p.evaluate(() => JSON.parse(localStorage.getItem(Logica.CHAVE)));

const testes = [];
const teste = (nome, fn) => testes.push({ nome, fn });

teste("jogo novo: criação do personagem e introdução com a coruja", async p => {
  await novoJogo(p, "Lia");
  const s = await bot(p);
  assert.equal(s.modo, "mundo");
  const e = await estado(p);
  assert.equal(e.perso.nome, "Lia");
  assert.equal(e.pendente, "");
  assert.ok(e.conceitos.includes("escassez"));
  assert.equal((await salvo(p)).pendente, "", "a introdução vista fica salva");
});

teste("andar até a escrivaninha e estudar gasta a manhã e ensina", async p => {
  const antes = await estado(p);
  await ir(p, 6, 2); await olhar(p, "cima");
  await A(p);
  await bot(p);
  const e = await estado(p);
  assert.equal(e.periodo, 1);
  assert.ok(e.conhecimento > antes.conhecimento);
  assert.equal((await salvo(p)).periodo, 1, "salvo no aparelho");
});

teste("fechar no meio de uma cena não perde nem duplica nada", async p => {
  const antes = await estado(p);
  await A(p); await espera(300);   // abre a pergunta "Estudar?"
  await A(p); await espera(120);   // completa o texto
  await A(p); await espera(80);    // escolhe "Sim": a ação começa
  await p.reload(); await espera(300);
  await p.click("#titulo [data-v=continuar]"); await espera(300);
  await bot(p);
  const e = await estado(p);
  assert.ok((e.periodo === antes.periodo && e.conhecimento === antes.conhecimento) || (e.periodo === antes.periodo + 1 && e.conhecimento > antes.conhecimento), JSON.stringify([antes.periodo, e.periodo, antes.conhecimento, e.conhecimento]));
  assert.equal(e.x, 6); assert.equal(e.y, 2);
});

teste("celular abre e mostra o Caderno com o conceito aprendido", async p => {
  await p.evaluate(() => window.PixelJogo.apertar("B")); await espera(150);
  await p.click("#painel [data-v=caderno]"); await espera(150);
  const txt = await p.textContent("#painel");
  assert.ok(/Escassez/.test(txt), txt);
  await p.click("#painel [data-v=voltar]"); await espera(120);
  await p.click("#painel [data-fechar]"); await espera(120);
  assert.equal((await situacao(p)).modo, "mundo");
});

teste("jogo novo por cima guarda o anterior nas cópias, e dá para restaurar", async p => {
  await novoJogo(p, "Bia");
  await bot(p);
  const copias = await p.evaluate(() => JSON.parse(localStorage.getItem(Logica.CHAVE + ":copias") || "[]"));
  const c = copias.find(x => x.rotulo === "antes do jogo novo");
  assert.ok(c && c.dados.perso.nome === "Lia", JSON.stringify(copias.map(x => x.rotulo)));
  await p.goto(URL_); await espera(300);
  await p.click("#titulo [data-v=dados]"); await espera(150);
  const i = copias.indexOf(c);
  await p.click("#painel [data-v='rest:" + i + "']"); await espera(150);
  await p.click("#painel [data-v='1']"); await espera(200);
  const s = await salvo(p);
  assert.equal(s.perso.nome, "Lia");
  const depois = await p.evaluate(() => JSON.parse(localStorage.getItem(Logica.CHAVE + ":copias")));
  assert.ok(depois.some(x => x.rotulo === "antes de restaurar" && x.dados.perso.nome === "Bia"));
});

teste("aula especial: oferta e demanda com o microjogo da curva", async p => {
  await injetar(p, "e.fase='faculdade';e.semestre=1;e.mes=1;e.periodo=0;e.sala='faculdade';e.x=1;e.y=2;e.dir='cima';e.faculdade='publica';e.flags['ev:primeiro_dia']=true;e.flags['ev:caio_faculdade']=true;");
  await A(p);
  await bot(p);
  const e = await estado(p);
  assert.equal(e.flags["aula:oferta"], true);
  assert.ok(e.conceitos.includes("oferta_demanda"));
  assert.equal(e.periodo, 1);
});

teste("estágio na consultoria: trabalhar com apresentação e planilha", async p => {
  await injetar(p, "e.fase='estagio';e.semestre=4;e.mes=1;e.periodo=0;e.sala='escritorio';e.x=1;e.y=3;e.dir='cima';e.estagio='consultoria';e.faculdade='publica';e.flags['ev:estagio_inicio']=true;e.flags['ev:estagio_chegada']=true;e.flags.repInicioEstagio=0;");
  await A(p); await bot(p);
  await A(p); await bot(p);
  const e = await estado(p);
  assert.equal(e.contagem.trabalhar, 2);
  assert.ok(e.reputacao > 3);
  assert.ok(e.curtidas.comunicacao || e.curtidas.planilha);
});

teste("iniciação científica: caça-dados e bolsa no extrato", async p => {
  await injetar(p, "e.fase='faculdade';e.semestre=2;e.mes=2;e.periodo=0;e.sala='faculdade';e.x=7;e.y=1;e.dir='cima';e.faculdade='publica';Object.assign(e.flags,{'ev:primeiro_dia':1,'ev:caio_faculdade':1,'ev:aviso_mural':1,'ev:inflacao':1});");
  await A(p); await bot(p);
  let e = await estado(p);
  assert.equal(e.flags.ic, true);
  assert.ok(e.conceitos.includes("incentivos"));
  await A(p); await bot(p, { max: 6000 });
  e = await estado(p);
  assert.equal(e.contagem.ic, 1);
});

teste("a vida inteira: do vestibular ao fim do estágio, sem erros", async p => {
  await novoJogo(p, "Lia");
  await bot(p);
  const inicio = Date.now();
  for (let k = 0; k < 400; k++) {
    const s = await situacao(p);
    if (s.fase === "fim") break;
    if (process.env.PROGRESSO) console.log("   ", k, s.fase, s.semestre, s.mes, s.periodo, "energia", s.energia, s.sala, ((Date.now() - inicio) / 1000).toFixed(0) + "s");
    await p.evaluate(() => { window.PixelJogo.agir(J => J.acao(J.e.energia > 40 ? "estudar" : "descansar", { direto: true })); });
    await bot(p, { max: 4000 });
  }
  const e = await estado(p);
  assert.equal(e.fase, "fim");
  assert.equal(e.notas.length, 4);
  assert.ok(["banco", "consultoria", "instituto"].includes(e.estagio));
  assert.ok(e.conceitos.length >= 8, e.conceitos.join(","));
  assert.ok(e.mesesJogados >= 17);
  assert.equal((await salvo(p)).fase, "fim");
});

(async () => {
  await new Promise(r => servidor.listen(0, r));
  URL_ = "http://localhost:" + servidor.address().port + "/";
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ ...devices["iPhone 13"] });
  pagina = await ctx.newPage();
  pagina.on("pageerror", e => erros.push(e.message));
  pagina.on("console", m => { if (m.type() === "error") erros.push(m.text()); });
  let falhas = 0;
  for (const t of testes.filter(t => !process.env.SO || t.nome.includes(process.env.SO))) {
    const t0 = Date.now();
    try { await t.fn(pagina); console.log("ok   " + t.nome + " (" + ((Date.now() - t0) / 1000).toFixed(1) + "s)"); }
    catch (e) { falhas++; console.log("FALHOU " + t.nome + "\n   " + e.message); await pagina.screenshot({ path: path.join(RAIZ, "testes", "falha.png") }).catch(() => { }); }
  }
  if (erros.length) { falhas++; console.log("Erros no console:\n  " + erros.join("\n  ")); }
  await nav.close(); servidor.close();
  console.log(falhas ? falhas + " falha(s)" : "tudo certo");
  process.exit(falhas ? 1 : 0);
})();
