/* Pixel & PIB · lógica do jogo (sem interface).
   Tudo o que é cálculo fica aqui: tempo, energia, dinheiro, cartão, inflação, conceitos, provas,
   microjogos e o relatório "Isso é pra mim?". Funciona no navegador (window.Logica) e no Node (testes). */
(function (raiz) {
  "use strict";

  const CHAVE = "pixel-e-pib:jogo";
  const VERSAO = 1;
  const PERIODOS = ["Manhã", "Tarde", "Noite"];
  const LIMITE_MESES = { prologo: 2, faculdade: 3, estagio: 3 };
  const FASES = ["prologo", "faculdade", "estagio", "fim"];
  const CATS = {
    teoria: "Aulas e teoria",
    analise: "Análise e modelos",
    pesquisa: "Pesquisa com dados",
    planilha: "Planilhas e contas",
    comunicacao: "Apresentar e explicar",
    social: "Contatos e eventos",
    pressao: "Ritmo e pressão"
  };

  /* ---------- utilidades ---------- */
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (typeof v === "number" && isFinite(v) ? v : d);
  const int = (v, d) => Math.round(num(v, d));
  const clone = o => JSON.parse(JSON.stringify(o));
  const obj = v => (v && typeof v === "object" && !Array.isArray(v) ? v : null);

  /* gerador aleatório com semente guardada no estado (mulberry32) */
  function aleatorio(e) {
    let t = (e.semente = (int(e.semente, 1) + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function embaralhar(e, lista) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(aleatorio(e) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------- personagem ---------- */
  const OPCOES = {
    pronome: ["o", "a", "e"],
    cabelo: 5, corCabelo: 6, pele: 4, roupa: 5,
    origem: ["interior", "capital"],
    traco: ["curioso", "sociavel", "pratico"]
  };
  function limparPerso(p) {
    p = obj(p) || {};
    const r = Object.assign({}, p);   // preserva campos que não conhecemos
    r.nome = String(p.nome == null ? "" : p.nome).replace(/[<>]/g, "").trim().slice(0, 14) || "Alex";
    r.pronome = OPCOES.pronome.includes(p.pronome) ? p.pronome : "e";
    ["cabelo", "corCabelo", "pele", "roupa"].forEach(k => { r[k] = lim(int(p[k], 0), 0, OPCOES[k] - 1); });
    r.origem = OPCOES.origem.includes(p.origem) ? p.origem : "interior";
    r.traco = OPCOES.traco.includes(p.traco) ? p.traco : "curioso";
    return r;
  }

  /* texto com gênero: "pront[o|a|e]" escolhe pelo pronome; {nome} vira o nome */
  function texto(t, e) {
    const p = e && e.perso ? e.perso : { pronome: "e", nome: "Alex" };
    const i = Math.max(0, OPCOES.pronome.indexOf(p.pronome));
    return String(t)
      .replace(/\[([^\[\]|]*)\|([^\[\]|]*)\|([^\[\]|]*)\]/g, (m, a, b, c) => [a, b, c][i])
      .replace(/\{nome\}/g, p.nome);
  }

  /* ---------- estado ---------- */
  function novoJogo(perso, semente) {
    const p = limparPerso(perso);
    const e = {
      tipo: "pixel-e-pib", v: VERSAO,
      criado: new Date().toISOString(), salvo: "",
      perso: p,
      fase: "prologo", semestre: 0, mes: 1, periodo: 0, mesesJogados: 0,
      sala: "casa", x: 4, y: 3, dir: "baixo",
      energia: 80, humor: 70, dinheiro: 120,
      conhecimento: p.traco === "curioso" ? 14 : 10,
      contatos: p.traco === "sociavel" ? 8 : 4,
      reputacao: p.traco === "pratico" ? 3 : 0,
      estudoSemestre: 0,
      amizade: { mae: 50, caio: 20, moeda: 0, duda: 0, chefe: 0 },
      moveis: ["cama"],
      cartao: { tem: false, limite: 0, fatura: 0, parcelas: [] },
      divida: 0, investido: 0, selic: 12,
      indice: 1,
      conceitos: [], curtidas: {}, contagem: {}, mesUso: {},
      flags: {}, notas: [], diario: [],
      faculdade: "", moradia: p.origem === "interior" ? "republica" : "familia", estagio: "",
      pendente: "intro", cenaPendente: null, ultimoExtrato: null,
      semente: (int(semente, Date.now()) >>> 0) || 7
    };
    return e;
  }

  /* validação: aceita estados antigos, incompletos ou dentro de um arquivo exportado;
     nunca descarta campo válido (campos desconhecidos são mantidos) */
  function limpar(entrada) {
    let o = obj(entrada);
    if (!o) return null;
    if (obj(o.dados) && (o.tipo === "pixel-e-pib-backup" || o.dados.tipo === "pixel-e-pib" || o.dados.perso)) o = o.dados;
    if (!obj(o.perso) && o.tipo !== "pixel-e-pib") return null;
    const base = novoJogo(o.perso, o.semente);
    const e = Object.assign({}, base, o);
    e.tipo = "pixel-e-pib";
    e.v = Math.max(VERSAO, int(o.v, VERSAO));
    e.perso = limparPerso(o.perso);
    e.fase = FASES.includes(o.fase) ? o.fase : "prologo";
    e.semestre = lim(int(o.semestre, e.fase === "faculdade" ? 1 : 0), 0, 4);
    e.mes = lim(int(o.mes, 1), 1, 12);
    e.periodo = lim(int(o.periodo, 0), 0, 2);
    e.mesesJogados = Math.max(0, int(o.mesesJogados, 0));
    e.sala = typeof o.sala === "string" && o.sala ? o.sala : "casa";
    e.x = lim(int(o.x, 4), 0, 9); e.y = lim(int(o.y, 3), 0, 8);
    e.dir = ["cima", "baixo", "esq", "dir"].includes(o.dir) ? o.dir : "baixo";
    e.energia = lim(int(o.energia, 80), 0, 100);
    e.humor = lim(int(o.humor, 70), 0, 100);
    e.dinheiro = Math.max(0, int(o.dinheiro, 120));
    ["conhecimento", "contatos", "reputacao", "estudoSemestre"].forEach(k => { e[k] = Math.max(0, num(o[k], base[k])); });
    e.amizade = Object.assign({}, base.amizade, obj(o.amizade) || {});
    Object.keys(e.amizade).forEach(k => { e.amizade[k] = lim(num(e.amizade[k], 0), 0, 100); });
    e.moveis = Array.isArray(o.moveis) ? o.moveis.filter(m => typeof m === "string") : ["cama"];
    if (!e.moveis.includes("cama")) e.moveis.unshift("cama");
    const c = obj(o.cartao) || {};
    e.cartao = Object.assign({}, base.cartao, c, {
      tem: !!c.tem, limite: Math.max(0, num(c.limite, 0)), fatura: Math.max(0, num(c.fatura, 0)),
      parcelas: Array.isArray(c.parcelas) ? c.parcelas.filter(p => obj(p) && num(p.valor, 0) > 0 && int(p.restantes, 0) > 0)
        .map(p => Object.assign({}, p, { valor: num(p.valor, 0), restantes: int(p.restantes, 0) })) : []
    });
    e.divida = Math.max(0, num(o.divida, 0));
    e.investido = Math.max(0, num(o.investido, 0));
    e.selic = lim(num(o.selic, 12), 0, 50);
    e.indice = Math.max(1, num(o.indice, 1));
    e.conceitos = Array.isArray(o.conceitos) ? o.conceitos.filter(x => typeof x === "string") : [];
    e.curtidas = obj(o.curtidas) ? o.curtidas : {};
    Object.keys(e.curtidas).forEach(k => { const v = e.curtidas[k]; e.curtidas[k] = Array.isArray(v) ? [Math.max(0, int(v[0], 0)), Math.max(0, int(v[1], 0))] : [0, 0]; });
    e.contagem = obj(o.contagem) || {};
    e.mesUso = obj(o.mesUso) || {};
    e.flags = obj(o.flags) || {};
    e.notas = Array.isArray(o.notas) ? o.notas.filter(n => obj(n)) : [];
    e.diario = Array.isArray(o.diario) ? o.diario.filter(x => typeof x === "string").slice(-80) : [];
    e.faculdade = ["publica", "particular"].includes(o.faculdade) ? o.faculdade : "";
    e.moradia = ["republica", "familia"].includes(o.moradia) ? o.moradia : base.moradia;
    e.estagio = ["banco", "consultoria", "instituto"].includes(o.estagio) ? o.estagio : "";
    e.pendente = typeof o.pendente === "string" ? o.pendente : "";
    e.cenaPendente = obj(o.cenaPendente) && typeof o.cenaPendente.id === "string" ? o.cenaPendente : null;
    e.ultimoExtrato = obj(o.ultimoExtrato) || null;
    e.semente = (int(o.semente, 7) >>> 0) || 7;
    return e;
  }

  function pacote(e) { return { tipo: "pixel-e-pib-backup", versao: VERSAO, exportado: new Date().toISOString(), dados: e }; }

  /* ---------- dinheiro e preços ---------- */
  const preco = (e, base) => Math.round(base * num(e.indice, 1));
  const reais = v => "R$ " + Math.round(v).toLocaleString("pt-BR");

  function mudar(e, d) {
    const r = {};
    Object.keys(d || {}).forEach(k => {
      const v = num(d[k], 0);
      if (!v) return;
      if (k === "energia" || k === "humor") { const a = e[k]; e[k] = lim(Math.round(a + v), 0, 100); r[k] = e[k] - a; }
      else if (k === "dinheiro") { e.dinheiro = Math.max(0, Math.round(e.dinheiro + v)); r[k] = v; }
      else if (k.startsWith("amizade.")) { const q = k.slice(8); e.amizade[q] = lim(num(e.amizade[q], 0) + v, 0, 100); r[k] = v; }
      else { e[k] = Math.max(0, Math.round((num(e[k], 0) + v) * 10) / 10); r[k] = v; if (k === "conhecimento" && v > 0) e.estudoSemestre = Math.round((e.estudoSemestre + v) * 10) / 10; }
    });
    return r;
  }

  /* ---------- ações que gastam um período ---------- */
  const ACOES = {
    estudar:    { nome: "Estudar em casa", energia: -20, humor: -4, conhecimento: 4, onde: "escrivaninha" },
    biblioteca: { nome: "Estudar na biblioteca", energia: -22, humor: -4, conhecimento: 5, fases: ["faculdade", "estagio"] },
    aula:       { nome: "Assistir aula", energia: -16, humor: -2, conhecimento: 5, periodos: [0, 1], fases: ["faculdade"], cat: "teoria" },
    descansar:  { nome: "Descansar", energia: 35, humor: 6 },
    praca:      { nome: "Passear na praça", energia: -5, humor: 16, contatos: 1 },
    videogame:  { nome: "Jogar videogame", energia: -5, humor: 22, precisa: "videogame" },
    festa:      { nome: "Ir à festa", energia: -25, humor: 22, contatos: 3, custo: 40, periodos: [2] },
    ic:         { nome: "Trabalhar na pesquisa (IC)", energia: -20, humor: -2, conhecimento: 3, reputacao: 1, flag: "ic", fases: ["faculdade"], periodos: [0, 1], cat: "pesquisa" },
    ej:         { nome: "Projeto da empresa júnior", energia: -20, humor: 0, contatos: 3, reputacao: 1, flag: "ej", fases: ["faculdade"], cat: "comunicacao" },
    trabalhar:  { nome: "Trabalhar", energia: -24, humor: -3, conhecimento: 2, reputacao: 1, fases: ["estagio"], periodos: [0, 1] },
    hora_extra: { nome: "Fazer hora extra", energia: -28, humor: -10, reputacao: 2, fases: ["estagio"], periodos: [2], cat: "pressao" }
  };

  function podeAcao(e, id) {
    const a = ACOES[id];
    if (!a) return { ok: false, motivo: "Ação desconhecida." };
    if (a.fases && !a.fases.includes(e.fase)) return { ok: false, motivo: "Isso não está disponível agora." };
    if (a.periodos && !a.periodos.includes(e.periodo)) return { ok: false, motivo: a.periodos.includes(2) ? "Isso só acontece à noite." : "Isso só acontece de manhã ou à tarde." };
    if (a.precisa && !e.moveis.includes(a.precisa)) return { ok: false, motivo: "Você ainda não tem isso." };
    if (a.flag && !e.flags[a.flag]) return { ok: false, motivo: "Você não participa disso." };
    if (a.energia < 0 && e.energia + a.energia < 0) return { ok: false, motivo: "Sem energia pra isso. Descanse ou coma alguma coisa." };
    if (a.custo && e.dinheiro < preco(e, a.custo)) return { ok: false, motivo: "Falta dinheiro: custa " + reais(preco(e, a.custo)) + "." };
    return { ok: true };
  }

  /* rendimento: cansaço e mau humor atrapalham; o traço ajuda */
  function fatorRendimento(e) {
    let f = 1;
    if (e.energia < 20) f *= 0.5;
    if (e.humor < 20) f *= 0.7;
    return f;
  }

  function aplicarAcao(e, id) {
    const p = podeAcao(e, id);
    if (!p.ok) return { ok: false, motivo: p.motivo };
    const a = ACOES[id], f = fatorRendimento(e), t = e.perso.traco, d = {};
    if (a.energia) d.energia = a.energia + (id === "descansar" && e.moveis.includes("sofa") ? 10 : 0);
    if (a.humor) d.humor = a.humor;
    if (a.conhecimento) {
      let k = a.conhecimento + (id === "estudar" && e.moveis.includes("luminaria") ? 1 : 0);
      if (t === "curioso") k *= 1.25;
      d.conhecimento = Math.round(k * f * 10) / 10;
    }
    if (a.contatos) d.contatos = Math.round(a.contatos * (t === "sociavel" ? 1.5 : 1) * f * 10) / 10;
    if (a.reputacao) d.reputacao = Math.round(a.reputacao * (t === "pratico" ? 1.5 : 1) * f * 10) / 10;
    if (a.custo) d.dinheiro = -preco(e, a.custo);
    const r = mudar(e, d);
    e.contagem[id] = int(e.contagem[id], 0) + 1;
    return { ok: true, efeitos: r, cansado: f < 1 };
  }

  /* coisas que não gastam período, mas rendem menos a cada vez no mês (utilidade marginal) */
  const RAPIDAS = {
    comer:  { nome: "Comer alguma coisa", energia: [14, 8, 3, 0], humor: [3, 1, 0, -2] },
    lanche: { nome: "Lanche da cantina", energia: [18, 10, 4, 0], humor: [6, 3, 0, -3], custo: 12 },
    cafe:   { nome: "Café", energia: [12, 7, 3, 1, 0], humor: [2, 1, 0, -2, -4], custo: 6 },
    pizza:  { nome: "Pedaço de pizza", energia: [0], humor: [10, 5, 1, -4] }
  };
  function rapida(e, id) {
    const a = RAPIDAS[id];
    if (!a) return { ok: false, motivo: "?" };
    const custo = a.custo ? preco(e, a.custo) : 0;
    if (custo && e.dinheiro < custo) return { ok: false, motivo: "Falta dinheiro: custa " + reais(custo) + "." };
    const n = int(e.mesUso[id], 0);
    const pega = l => l[Math.min(n, l.length - 1)];
    const r = mudar(e, { energia: pega(a.energia), humor: pega(a.humor), dinheiro: -custo });
    e.mesUso[id] = n + 1;
    return { ok: true, efeitos: r, vez: n + 1, ganhoEnergia: pega(a.energia), ganhoHumor: pega(a.humor), custo };
  }

  /* ---------- tempo ---------- */
  function avancarPeriodo(e) {
    e.periodo += 1;
    return e.periodo > 2;   // true: o mês acabou e é hora do fechamento
  }

  const ETAPA_FIM = { prologo: "vestibular", faculdade: "prova", estagio: "avaliacao" };
  const JUROS_CARTAO = 0.12;   // 12% ao mês no rotativo (perto do que se vê no Brasil)
  const taxaInvest = e => num(e.selic, 12) / 100 / 12 * 0.85;   // simplificado, já descontando imposto

  function receitasDespesas(e) {
    const r = [], d = [];
    const R = (n, v) => r.push({ nome: n, v: Math.round(v) });
    const D = (n, v) => d.push({ nome: n, v: -Math.round(v) });
    if (e.fase === "prologo") { R("Mesada da família", 150); D("Celular", preco(e, 50)); return { r, d }; }
    const rep = e.moradia === "republica";
    if (e.fase === "faculdade") R(rep ? "Ajuda da família" : "Mesada da família", rep ? 1100 : 400);
    if (e.fase === "estagio" || e.fase === "fim") {
      R("Salário do estágio", SALARIO[e.estagio] || 1500);
      if (rep) R("Ajuda da família", 300);
    }
    if (e.flags.ic && e.fase === "faculdade") R("Bolsa de iniciação científica", 700);
    D("Celular", preco(e, 60));
    if (rep) { D("Aluguel da república", 550); D("Contas da casa", preco(e, 100)); D("Mercado", preco(e, 300)); }
    else { D("Ajuda em casa", e.fase === "faculdade" ? 100 : 300); D("Transporte", preco(e, 150)); }
    if (e.faculdade === "particular" && e.fase === "faculdade") D("Mensalidade (com bolsa)", 200);
    if (e.faculdade === "particular" && e.fase === "faculdade") R("Família ajuda na mensalidade", 100);
    return { r, d };
  }
  const SALARIO = { banco: 2000, consultoria: 1800, instituto: 1500 };

  function fecharMes(e) {
    const { r, d } = receitasDespesas(e);
    const itens = r.concat(d);
    // cartão: parcelas do mês entram na fatura
    let fatura = num(e.cartao.fatura, 0);
    e.cartao.parcelas = (e.cartao.parcelas || []).map(p => { fatura += p.valor; return Object.assign({}, p, { restantes: p.restantes - 1 }); }).filter(p => p.restantes > 0);
    fatura = Math.round(fatura);
    if (fatura > 0) itens.push({ nome: "Fatura do cartão", v: -fatura });
    e.cartao.fatura = 0;
    // juros da dívida que já existia (juros sobre juros)
    const jurosDivida = Math.round(e.divida * JUROS_CARTAO);
    e.divida = Math.round(e.divida + jurosDivida);
    const saldoAntes = e.dinheiro;
    let saldo = saldoAntes + itens.reduce((s, i) => s + i.v, 0);
    let virouDivida = 0;
    if (saldo < 0) { virouDivida = -saldo; e.divida += virouDivida; saldo = 0; }
    e.dinheiro = Math.round(saldo);
    // investimento rende (juros a favor)
    const rendimento = Math.round(e.investido * taxaInvest(e) * 100) / 100;
    e.investido = Math.round((e.investido + rendimento) * 100) / 100;
    // descanso do fim do mês
    const sono = 45 + (e.moveis.includes("cama_boa") ? 15 : 0);
    const humorMes = -5 + (e.moveis.includes("planta") ? 3 : 0) + (e.moveis.includes("poster") ? 2 : 0);
    mudar(e, { energia: sono, humor: humorMes });
    if (e.moveis.includes("estante")) mudar(e, { conhecimento: 1 });
    // inflação do jogo: um pouco mais rápida que a real, para dar para perceber
    e.indice = Math.round(e.indice * 1.008 * 10000) / 10000;
    e.mesUso = {};
    e.periodo = 0; e.mes += 1; e.mesesJogados += 1;
    if (e.mes > (LIMITE_MESES[e.fase] || 99) && ETAPA_FIM[e.fase]) e.pendente = ETAPA_FIM[e.fase];
    const ext = { itens, saldoAntes, saldoDepois: e.dinheiro, jurosDivida, virouDivida, divida: e.divida, rendimento, investido: e.investido, sono, mes: e.mesesJogados };
    e.ultimoExtrato = ext;
    return ext;
  }

  /* ---------- cartão, banco e casa ---------- */
  function usadoCartao(e) { return Math.round(e.cartao.fatura + (e.cartao.parcelas || []).reduce((s, p) => s + p.valor * p.restantes, 0)); }
  function abrirCartao(e) { e.cartao.tem = true; e.cartao.limite = e.fase === "estagio" ? 2000 : 800; return e.cartao; }

  function pagar(e, valor, forma, parcelas) {
    valor = Math.round(valor);
    if (forma === "cartao") {
      if (!e.cartao.tem) return { ok: false, motivo: "Você não tem cartão de crédito." };
      if (usadoCartao(e) + valor > e.cartao.limite) return { ok: false, motivo: "Passa do limite do cartão (" + reais(e.cartao.limite) + ")." };
      const n = lim(int(parcelas, 1), 1, 10);
      if (n === 1) e.cartao.fatura += valor;
      else e.cartao.parcelas.push({ valor: Math.round(valor / n * 100) / 100, restantes: n });
      return { ok: true };
    }
    if (e.dinheiro < valor) return { ok: false, motivo: "Falta dinheiro: você tem " + reais(e.dinheiro) + "." };
    e.dinheiro -= valor;
    return { ok: true };
  }

  const MOVEIS = {
    poster:    { nome: "Pôster", preco: 30, desc: "Deixa o quarto com a sua cara. +2 de humor por mês." },
    planta:    { nome: "Planta", preco: 40, desc: "Um verdinho no quarto. +3 de humor por mês." },
    luminaria: { nome: "Luminária", preco: 120, desc: "Estudar em casa rende +1 de conhecimento." },
    estante:   { nome: "Estante de livros", preco: 250, desc: "Você folheia sem querer: +1 de conhecimento por mês." },
    cama_boa:  { nome: "Cama boa", preco: 600, desc: "Dormir bem: +15 de energia no fim do mês." },
    sofa:      { nome: "Sofá", preco: 900, desc: "Descansar em casa recupera +10 de energia." },
    videogame: { nome: "Videogame", preco: 1400, desc: "Libera 'Jogar videogame' em casa: muito humor." }
  };
  function comprar(e, id, forma, parcelas) {
    const m = MOVEIS[id];
    if (!m) return { ok: false, motivo: "?" };
    if (e.moveis.includes(id)) return { ok: false, motivo: "Você já tem." };
    const r = pagar(e, preco(e, m.preco), forma, parcelas);
    if (r.ok) e.moveis.push(id);
    return r;
  }
  function investir(e, v) { v = Math.round(v); if (v <= 0 || v > e.dinheiro) return { ok: false, motivo: "Valor inválido." }; e.dinheiro -= v; e.investido = Math.round((e.investido + v) * 100) / 100; return { ok: true }; }
  function resgatar(e, v) { v = Math.min(Math.round(v), Math.floor(e.investido)); if (v <= 0) return { ok: false, motivo: "Nada para resgatar." }; e.investido = Math.round((e.investido - v) * 100) / 100; e.dinheiro += v; return { ok: true }; }
  function pagarDivida(e, v) { v = Math.min(Math.round(v), e.dinheiro, Math.ceil(e.divida)); if (v <= 0) return { ok: false, motivo: e.divida > 0 ? "Sem dinheiro para pagar." : "Você não tem dívida." }; e.dinheiro -= v; e.divida = Math.max(0, Math.round(e.divida - v)); return { ok: true, pago: v }; }

  /* ---------- etapas: vestibular, provas, feira, avaliação ---------- */
  function resultadoVestibular(e, acertos) {
    const pts = e.conhecimento + int(acertos, 0) * 4;
    return pts >= 26 ? "publica" : "particular";
  }
  function notaProva(e, acertos, total) {
    total = Math.max(1, int(total, 3));
    const n = 2 + Math.min(5, e.estudoSemestre / 6) + 3 * int(acertos, 0) / total - (e.energia < 15 ? 1 : 0);
    return lim(Math.round(n * 10) / 10, 0, 10);
  }
  function ofertasEstagio(e) {
    const o = [];
    if (e.conhecimento >= 80 || e.reputacao >= 12) o.push("banco");
    if (e.contatos >= 20 || e.flags.ej) o.push("consultoria");
    if (e.conhecimento >= 45 || e.flags.ic || !o.length) o.push("instituto");
    return o;
  }

  /* avança a vida depois de uma etapa resolvida */
  function concluirEtapa(e, tipo, dados) {
    dados = dados || {};
    if (tipo === "intro") { e.pendente = ""; return; }
    if (tipo === "vestibular") {
      e.faculdade = dados.faculdade || resultadoVestibular(e, dados.acertos);
      e.fase = "faculdade"; e.semestre = 1; e.mes = 1; e.estudoSemestre = 0;
    } else if (tipo === "prova") {
      e.notas.push({ semestre: e.semestre, nota: num(dados.nota, 0) });
      if (e.semestre >= 4) { e.pendente = "feira"; return; }
      e.semestre += 1; e.mes = 1; e.estudoSemestre = 0;
    } else if (tipo === "feira") {
      e.estagio = dados.estagio || ofertasEstagio(e)[0];
      e.fase = "estagio"; e.mes = 1; e.semestre = 4;
      if (e.cartao.tem) e.cartao.limite = Math.max(e.cartao.limite, 2000);
    } else if (tipo === "avaliacao") {
      e.fase = "fim"; e.flags.efetivacao = !!dados.efetivado;
    }
    e.periodo = 0;
    e.pendente = "";
  }

  /* ---------- conceitos (o Caderno do Economista) ---------- */
  const CONCEITOS = [
    { id: "escassez", titulo: "Escassez", texto: "Tempo, energia e dinheiro são limitados; as vontades, não. A economia estuda como a gente escolhe o que fazer com o pouco que tem.", exemplo: "Seu mês só tem manhã, tarde e noite. Não dá para fazer tudo.",
      perguntas: [{ p: "O que é escassez?", o: ["Recursos limitados para vontades ilimitadas", "Quando falta dinheiro no banco", "Um tipo de imposto"], c: 0 }] },
    { id: "custo_oportunidade", titulo: "Custo de oportunidade", texto: "Toda escolha tem um preço escondido: aquilo que você deixou de fazer. É o valor da melhor alternativa que ficou para trás.", exemplo: "Ir ao show custou dinheiro e também a noite de estudo.",
      perguntas: [{ p: "Você trocou estudar por uma festa. O custo de oportunidade foi:", o: ["O que você aprenderia estudando", "Só o preço do ingresso", "Nada, festa é de graça"], c: 0 }] },
    { id: "capital_humano", titulo: "Capital humano", texto: "Conhecimento e habilidades também são um tipo de capital: você investe tempo agora e eles rendem trabalho melhor no futuro.", exemplo: "Cada tarde de estudo foi um investimento em você.",
      perguntas: [{ p: "Por que estudar é chamado de investimento em capital humano?", o: ["Porque aumenta o que você consegue produzir no futuro", "Porque o governo paga", "Porque a faculdade é cara"], c: 0 }] },
    { id: "oferta_demanda", titulo: "Oferta e demanda", texto: "Quanto mais caro, mais gente quer vender e menos gente quer comprar. O preço tende a parar onde as duas quantidades se encontram: o equilíbrio.", exemplo: "No microjogo, o preço certo era onde as curvas se cruzavam.",
      perguntas: [{ p: "Uma geada destrói metade do café do país. O que tende a acontecer com o preço do café?", o: ["Sobe", "Cai", "Fica igual"], c: 0 },
        { p: "Se o preço está acima do equilíbrio, o que acontece?", o: ["Sobra produto", "Falta produto", "Nada muda"], c: 0 }] },
    { id: "orcamento", titulo: "Orçamento", texto: "Orçamento é colocar no papel o que entra (receitas) e o que sai (despesas). Se sai mais do que entra, a diferença vira dívida.", exemplo: "O extrato do fim do mês é o seu orçamento.",
      perguntas: [{ p: "Receitas de R$ 1.000 e despesas de R$ 1.200. O que acontece?", o: ["Faltam R$ 200, que viram dívida", "Sobram R$ 200", "Fica tudo certo"], c: 0 }] },
    { id: "utilidade_marginal", titulo: "Utilidade marginal decrescente", texto: "A primeira fatia de pizza é maravilhosa; a quarta, nem tanto. Cada unidade a mais de uma coisa satisfaz menos que a anterior.", exemplo: "Cada café no mesmo mês deu menos energia.",
      perguntas: [{ p: "Por que o terceiro café do dia anima menos que o primeiro?", o: ["Utilidade marginal decrescente", "Inflação", "Custo afundado"], c: 0 }] },
    { id: "juros_compostos", titulo: "Juros compostos", texto: "Juros sobre juros. Numa dívida, ela cresce mais rápido a cada mês; num investimento, o dinheiro cresce sozinho. O mesmo efeito, de lados opostos.", exemplo: "O rotativo do cartão cobra cerca de 12% ao mês: em um ano, a dívida quase quadruplica.",
      perguntas: [{ p: "Uma dívida de R$ 100 com juros de 10% ao mês, depois de 2 meses, fica em:", o: ["R$ 121", "R$ 120", "R$ 110"], c: 0 }] },
    { id: "inflacao", titulo: "Inflação", texto: "Inflação é a alta geral dos preços: o mesmo dinheiro compra menos com o tempo. No Brasil, o índice oficial é o IPCA, medido pelo IBGE.", exemplo: "O lanche da cantina ficou mais caro, e a sua mesada continuou igual.",
      perguntas: [{ p: "Com inflação alta e salário parado, o que acontece?", o: ["Você consegue comprar menos coisas", "Você fica mais rico", "Os preços caem"], c: 0 }] },
    { id: "pib", titulo: "PIB", texto: "Produto Interno Bruto: a soma do valor de todos os bens e serviços finais produzidos num país num período. É o termômetro do tamanho da economia.", exemplo: "O pastel vendido na cantina entra no PIB. Ganhar no bingo, não.",
      perguntas: [{ p: "O que entra no PIB?", o: ["Um corte de cabelo pago na barbearia", "Dinheiro dado de presente pela avó", "A revenda de um carro usado entre amigos"], c: 0 }] },
    { id: "incentivos", titulo: "Incentivos", texto: "As pessoas reagem a recompensas e custos. Mude o incentivo e o comportamento muda: bolsa, multa, desconto, promoção.", exemplo: "A bolsa da iniciação científica fez você topar a pesquisa.",
      perguntas: [{ p: "A cantina dá 50% de desconto até às 19h. O que é isso?", o: ["Um incentivo para ir mais cedo", "Inflação", "Escassez"], c: 0 }] },
    { id: "custo_afundado", titulo: "Custo afundado", texto: "Dinheiro ou tempo que já foi gasto e não volta. Ele não deveria pesar na decisão: o que importa é o que vem pela frente.", exemplo: "Já ter pago o curso ruim não é motivo para perder mais tempo nele.",
      perguntas: [{ p: "Você pagou um ingresso e o filme é péssimo. Pensando como economista:", o: ["O ingresso já foi; fique só se o resto valer a pena", "Fique até o fim para não desperdiçar", "Peça para o cinema baixar o preço do ingresso"], c: 0 }] },
    { id: "externalidade", titulo: "Externalidade", texto: "Quando a sua ação afeta quem não participou da decisão. Pode ser ruim (barulho, poluição) ou boa (vacina, jardim bonito na rua).", exemplo: "A bateria da Duda às 2h da manhã afetou o seu sono.",
      perguntas: [{ p: "Uma fábrica polui o rio de uma cidade vizinha. Isso é:", o: ["Externalidade negativa", "Externalidade positiva", "Oferta e demanda"], c: 0 }] },
    { id: "selic", titulo: "Selic e Copom", texto: "A Selic é a taxa básica de juros do país. O Copom, do Banco Central, sobe a Selic para frear a inflação (crédito fica caro, guardar dinheiro rende mais) e baixa para estimular a economia.", exemplo: "Quando a Selic subiu, o seu investimento passou a render mais.",
      perguntas: [{ p: "Para segurar a inflação, o Copom normalmente:", o: ["Sobe a Selic", "Baixa a Selic", "Imprime mais dinheiro"], c: 0 }] }
  ];
  const conceito = id => CONCEITOS.find(c => c.id === id) || null;
  function desbloquear(e, id) {
    if (!conceito(id) || e.conceitos.includes(id)) return false;
    e.conceitos.push(id);
    return true;
  }
  /* perguntas para a prova: só de conceitos que a pessoa já viu */
  function perguntasProva(e, n) {
    const todas = [];
    e.conceitos.forEach(id => { const c = conceito(id); if (c) c.perguntas.forEach(q => todas.push(q)); });
    return embaralhar(e, todas).slice(0, n).map(q => {
      const ordem = embaralhar(e, [0, 1, 2]);
      return { p: q.p, o: ordem.map(i => q.o[i]), c: ordem.indexOf(q.c) };
    });
  }

  /* ---------- "Isso é pra mim?" ---------- */
  function curtir(e, cat, v) {
    if (!CATS[cat]) return false;
    const c = e.curtidas[cat] || [0, 0];
    if (v > 0) c[0] += 1; else if (v < 0) c[1] += 1;
    e.curtidas[cat] = c;
    return true;
  }
  const perguntouDemais = (e, cat) => { const c = e.curtidas[cat] || [0, 0]; return c[0] + c[1] >= 4; };

  const CARREIRAS = [
    { id: "pesquisa", nome: "Pesquisa e vida acadêmica", pesos: { pesquisa: 2, teoria: 2, analise: 1 },
      dia: "Ler artigos, montar bases de dados, testar hipóteses e escrever. Caminho comum: mestrado (prova da ANPEC) e doutorado." },
    { id: "mercado", nome: "Mercado financeiro", pesos: { analise: 2, planilha: 1, pressao: 2, comunicacao: 1 },
      dia: "Acompanhar juros, câmbio e empresas, montar modelos e recomendar decisões. Ritmo intenso e salários altos." },
    { id: "publico", nome: "Setor público (Banco Central, Tesouro, IPEA)", pesos: { teoria: 2, pesquisa: 1, analise: 1 },
      dia: "Estudar a economia do país e ajudar a decidir políticas. Entrada por concurso, com estabilidade." },
    { id: "consultoria", nome: "Consultoria", pesos: { comunicacao: 2, social: 2, planilha: 1, pressao: 1 },
      dia: "Projetos curtos em empresas diferentes: entender o problema, fazer contas e apresentar soluções. Muita reunião." },
    { id: "empresa", nome: "Economista dentro de uma empresa", pesos: { planilha: 2, analise: 1, comunicacao: 1 },
      dia: "Orçamento, previsão de vendas, preços e custos. Rotina mais estável, perto das decisões do negócio." }
  ];
  function saldoCat(e, cat) {
    const c = e.curtidas[cat] || [0, 0];
    let s = c[0] - c[1];
    const k = e.contagem || {};
    if (cat === "teoria") s += Math.min(2, ((k.aula || 0) + (k.biblioteca || 0)) / 8);
    if (cat === "social") s += Math.min(2, ((k.festa || 0) + (k.praca || 0)) / 6);
    if (cat === "pesquisa") s += Math.min(1, (k.ic || 0) / 4);
    if (cat === "comunicacao") s += Math.min(1, (k.ej || 0) / 4);
    if (cat === "pressao") s += Math.min(1, (k.hora_extra || 0) / 2);
    return Math.round(s * 10) / 10;
  }
  function relatorio(e) {
    const cats = Object.keys(CATS).map(id => ({ id, nome: CATS[id], saldo: saldoCat(e, id), curtiu: (e.curtidas[id] || [0, 0])[0], naoCurtiu: (e.curtidas[id] || [0, 0])[1] }));
    const carreiras = CARREIRAS.map(c => ({ id: c.id, nome: c.nome, dia: c.dia, pontos: Object.keys(c.pesos).reduce((s, k) => s + c.pesos[k] * saldoCat(e, k), 0) }))
      .sort((a, b) => b.pontos - a.pontos);
    const respostas = cats.reduce((s, c) => s + c.curtiu + c.naoCurtiu, 0);
    return {
      cats: cats.slice().sort((a, b) => b.saldo - a.saldo),
      carreiras,
      gostou: cats.filter(c => c.saldo > 0).sort((a, b) => b.saldo - a.saldo).map(c => c.nome),
      naoGostou: cats.filter(c => c.saldo < 0).sort((a, b) => a.saldo - b.saldo).map(c => c.nome),
      respostas,
      media: e.notas.length ? Math.round(e.notas.reduce((s, n) => s + num(n.nota, 0), 0) / e.notas.length * 10) / 10 : null,
      conceitos: e.conceitos.length, totalConceitos: CONCEITOS.length
    };
  }

  /* ---------- microjogos ---------- */
  /* Curva: demanda Qd = a - b·P, oferta Qs = c + d·P. Preço de 0 a 10. */
  const RODADAS_CURVA = [
    { produto: "Café", a: 90, b: 7, c: 10, d: 9, choque: "" },
    { produto: "Café", a: 90, b: 7, c: -14, d: 9, choque: "Uma geada destruiu cafezais: a oferta caiu." },
    { produto: "Guarda-chuva", a: 50, b: 6, c: 4, d: 5, choque: "Previsão de semana de sol: a demanda caiu." },
    { produto: "Ingresso de show", a: 110, b: 8, c: 20, d: 7, choque: "Banda famosa anunciada: a demanda subiu." }
  ];
  function equilibrio(r) { const p = (r.a - r.c) / (r.b + r.d); return { p: Math.round(p * 100) / 100, q: Math.round((r.a - r.b * p) * 10) / 10 }; }
  function situacaoCurva(r, p) {
    const qd = r.a - r.b * p, qs = r.c + r.d * p, dif = qs - qd;
    return { qd: Math.max(0, qd), qs: Math.max(0, qs), estado: Math.abs(dif) < 4 ? "equilibrio" : dif > 0 ? "sobra" : "falta" };
  }
  function pontosCurva(r, p) { const d = Math.abs(p - equilibrio(r).p); return Math.max(0, Math.round(100 - d * 45)); }

  function rodadaPlanilha(e, i) {
    const R = (a, b) => a + Math.floor(aleatorio(e) * (b - a + 1));
    const tipos = ["soma", "sobra", "maior", "porcentagem", "sobra"];
    const tipo = tipos[i % tipos.length];
    const nomes = embaralhar(e, ["Aluguel", "Mercado", "Transporte", "Internet", "Lazer", "Luz", "Academia", "Lanches"]);
    const itens = nomes.slice(0, 3).map(n => ({ nome: n, v: R(2, 9) * 10 }));
    let pergunta, certa;
    if (tipo === "soma") { pergunta = "Quanto deu o total de gastos?"; certa = itens.reduce((s, x) => s + x.v, 0); }
    else if (tipo === "sobra") { const renda = Math.ceil((itens.reduce((s, x) => s + x.v, 0) + R(1, 5) * 10) / 10) * 10; itens.unshift({ nome: "Renda", v: renda, receita: true }); pergunta = "Quanto sobra depois dos gastos?"; certa = renda - itens.filter(x => !x.receita).reduce((s, x) => s + x.v, 0); }
    else if (tipo === "maior") { pergunta = "Qual é o maior gasto?"; const m = itens.reduce((a, b) => (b.v > a.v ? b : a)); itens.forEach((x, k) => { if (x !== m && x.v === m.v) x.v -= 10 * (k + 1); }); certa = m.nome; }
    else { const base = R(2, 8) * 50, pct = [10, 20, 50][R(0, 2)]; itens.length = 0; itens.push({ nome: "Preço antigo", v: base }, { nome: "Aumento", v: pct, pct: true }); pergunta = "Qual é o preço novo?"; certa = base + base * pct / 100; }
    let opcoes;
    if (typeof certa === "string") opcoes = embaralhar(e, itens.map(x => x.nome));
    else { const d = [certa, certa + 10 * R(1, 3), certa - 10 * R(1, 3)]; opcoes = embaralhar(e, d.map(v => Math.max(0, v))); }
    return { tipo, itens, pergunta, opcoes, certa };
  }
  function pontosPlanilha(acertos, total, tempoSobra) { return lim(Math.round(acertos / Math.max(1, total) * 85 + lim(num(tempoSobra, 0), 0, 1) * 15), 0, 100); }
  function pontosCaca(bons, ruins, total) { return lim(Math.round(bons / Math.max(1, total) * 110 - ruins * 12), 0, 100); }
  function pontosApresentacao(acertos, total) { return lim(Math.round(acertos / Math.max(1, total) * 100), 0, 100); }
  const reputacaoPorPontos = p => (p >= 85 ? 4 : p >= 65 ? 3 : p >= 40 ? 2 : 1);
  const conceitoPorPontos = p => (p >= 85 ? "Excelente!" : p >= 65 ? "Muito bom" : p >= 40 ? "Deu pro gasto" : "Precisa treinar");

  /* diário de bordo: frases curtas do que aconteceu */
  function anotar(e, t) { e.diario.push(String(t).slice(0, 140)); if (e.diario.length > 80) e.diario = e.diario.slice(-80); }

  function quando(e) {
    if (e.fase === "prologo") return "3º ano · Mês " + e.mes + "/2";
    if (e.fase === "faculdade") return e.semestre + "º semestre · Mês " + e.mes + "/3";
    if (e.fase === "estagio") return "Estágio · Mês " + e.mes + "/3";
    return "Fim do capítulo 1";
  }

  const L = {
    CHAVE, VERSAO, PERIODOS, LIMITE_MESES, CATS, OPCOES, ACOES, RAPIDAS, MOVEIS, CONCEITOS, CARREIRAS, SALARIO, RODADAS_CURVA, JUROS_CARTAO,
    lim, clone, aleatorio, embaralhar, limparPerso, texto, novoJogo, limpar, pacote, preco, reais, mudar,
    podeAcao, aplicarAcao, rapida, avancarPeriodo, receitasDespesas, fecharMes, taxaInvest,
    usadoCartao, abrirCartao, pagar, comprar, investir, resgatar, pagarDivida,
    resultadoVestibular, notaProva, ofertasEstagio, concluirEtapa,
    conceito, desbloquear, perguntasProva, curtir, perguntouDemais, saldoCat, relatorio,
    equilibrio, situacaoCurva, pontosCurva, rodadaPlanilha, pontosPlanilha, pontosCaca, pontosApresentacao, reputacaoPorPontos, conceitoPorPontos,
    anotar, quando
  };
  if (typeof module !== "undefined" && module.exports) module.exports = L; else raiz.Logica = L;
})(typeof window !== "undefined" ? window : this);
