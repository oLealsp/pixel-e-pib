// Testes da lógica do Pixel & PIB: rode com  node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../logica.js");

const perso = { nome: "Lia", pronome: "a", cabelo: 2, corCabelo: 1, pele: 3, roupa: 0, origem: "interior", traco: "curioso" };
const novo = (p = {}) => L.novoJogo(Object.assign({}, perso, p), 42);

test("jogo novo começa no prólogo, com a introdução pendente", () => {
  const e = novo();
  assert.equal(e.fase, "prologo");
  assert.equal(e.pendente, "intro");
  assert.equal(e.moradia, "republica");
  assert.equal(L.novoJogo(Object.assign({}, perso, { origem: "capital" })).moradia, "familia");
  assert.equal(e.conhecimento, 14);   // curioso começa sabendo um pouco mais
});

test("texto troca o gênero pelo pronome e põe o nome", () => {
  assert.equal(L.texto("{nome}, você está pront[o|a|e]?", novo()), "Lia, você está pronta?");
  assert.equal(L.texto("pront[o|a|e]", novo({ pronome: "o" })), "pronto");
  assert.equal(L.texto("pront[o|a|e]", novo({ pronome: "e" })), "pronte");
});

test("personagem: nome é limpo e opções fora da faixa voltam ao padrão", () => {
  const p = L.limparPerso({ nome: "  <b>Nome muito comprido demais</b> ", pronome: "x", cabelo: 99, pele: -3 });
  assert.ok(!p.nome.includes("<"));
  assert.ok(p.nome.length <= 14);
  assert.equal(p.pronome, "e");
  assert.equal(p.cabelo, L.OPCOES.cabelo - 1);
  assert.equal(p.pele, 0);
});

test("limpar: aceita o arquivo exportado e o estado puro, e mantém campos desconhecidos", () => {
  const e = novo();
  e.campoDoFuturo = { algo: 1 };
  e.flags.ic = true;
  const de1 = L.limpar(L.pacote(e));
  const de2 = L.limpar(JSON.parse(JSON.stringify(e)));
  for (const r of [de1, de2]) {
    assert.deepEqual(r.campoDoFuturo, { algo: 1 });
    assert.equal(r.flags.ic, true);
    assert.equal(r.perso.nome, "Lia");
  }
});

test("limpar: estado antigo e incompleto ganha os campos que faltam sem perder nada", () => {
  const antigo = { perso: { nome: "Rui" }, fase: "faculdade", semestre: 2, dinheiro: 333, conceitos: ["escassez"], curtidas: { teoria: [2, 1] }, notas: [{ semestre: 1, nota: 7 }] };
  const r = L.limpar(antigo);
  assert.equal(r.perso.nome, "Rui");
  assert.equal(r.dinheiro, 333);
  assert.deepEqual(r.conceitos, ["escassez"]);
  assert.deepEqual(r.curtidas.teoria, [2, 1]);
  assert.equal(r.notas.length, 1);
  assert.ok(r.cartao && Array.isArray(r.cartao.parcelas));
  assert.equal(r.energia, 80);
  assert.equal(L.limpar(null), null);
  assert.equal(L.limpar({ qualquer: 1 }), null);
});

test("limpar: valores absurdos são corrigidos", () => {
  const r = L.limpar(Object.assign(novo(), { energia: 900, humor: -5, dinheiro: -10, periodo: 7, dir: "lado" }));
  assert.equal(r.energia, 100);
  assert.equal(r.humor, 0);
  assert.equal(r.dinheiro, 0);
  assert.equal(r.periodo, 2);
  assert.equal(r.dir, "baixo");
});

test("ações: gastam energia, dão ganhos e respeitam horário e fase", () => {
  const e = novo();
  const r = L.aplicarAcao(e, "estudar");
  assert.ok(r.ok);
  assert.equal(e.energia, 60);
  assert.equal(e.conhecimento, 19);   // 14 + 4 × 1,25
  assert.equal(L.podeAcao(e, "aula").ok, false);         // ainda não está na faculdade
  assert.equal(L.podeAcao(e, "festa").ok, false);        // festa só à noite
  e.periodo = 2;
  assert.equal(L.podeAcao(e, "festa").ok, true);
  e.energia = 10;
  assert.equal(L.podeAcao(e, "estudar").ok, false);      // sem energia
  assert.equal(L.podeAcao(e, "descansar").ok, true);
});

test("cansaço e mau humor reduzem o que se aprende", () => {
  const a = novo({ traco: "pratico" });
  assert.equal(L.aplicarAcao(a, "estudar").efeitos.conhecimento, 4);
  const b = novo({ traco: "pratico" });
  b.energia = 19;   // abaixo de 20 está cansado, mas também não tem energia para estudar
  assert.equal(L.podeAcao(b, "estudar").ok, false);
  const c = novo({ traco: "pratico" });
  c.humor = 10;     // humor baixo: rende 70%
  assert.equal(L.aplicarAcao(c, "estudar").efeitos.conhecimento, 2.8);
});

test("utilidade marginal: cada café no mesmo mês rende menos, e o mês seguinte zera", () => {
  const e = novo();
  e.energia = 10;
  const ganhos = [1, 2, 3, 4].map(() => L.rapida(e, "cafe").ganhoEnergia);
  assert.deepEqual(ganhos, [12, 7, 3, 1]);
  L.fecharMes(e);
  assert.equal(L.rapida(e, "cafe").ganhoEnergia, 12);
});

test("fechamento do mês: receitas, despesas, sono e inflação", () => {
  const e = novo();
  e.energia = 20;
  const ext = L.fecharMes(e);
  assert.equal(e.dinheiro, 120 + 150 - 50);
  assert.equal(ext.saldoDepois, 220);
  assert.equal(e.energia, 65);
  assert.equal(e.mes, 2);
  assert.equal(e.periodo, 0);
  assert.ok(e.indice > 1);
  assert.equal(e.pendente, "intro");   // a introdução continua pendente até ser vista
});

test("o prólogo termina no vestibular e a vida segue até o fim do capítulo", () => {
  const e = novo();
  L.concluirEtapa(e, "intro");
  L.fecharMes(e); L.fecharMes(e);
  assert.equal(e.pendente, "vestibular");
  L.concluirEtapa(e, "vestibular", { acertos: 2 });
  assert.equal(e.fase, "faculdade");
  assert.equal(e.semestre, 1);
  for (let s = 1; s <= 4; s++) {
    L.fecharMes(e); L.fecharMes(e); L.fecharMes(e);
    assert.equal(e.pendente, "prova", "semestre " + s);
    L.concluirEtapa(e, "prova", { nota: 7 });
  }
  assert.equal(e.pendente, "feira");
  assert.equal(e.notas.length, 4);
  L.concluirEtapa(e, "feira", { estagio: "consultoria" });
  assert.equal(e.fase, "estagio");
  L.fecharMes(e); L.fecharMes(e); L.fecharMes(e);
  assert.equal(e.pendente, "avaliacao");
  L.concluirEtapa(e, "avaliacao", { efetivado: true });
  assert.equal(e.fase, "fim");
  assert.equal(e.flags.efetivacao, true);
});

test("república na faculdade: o orçamento fecha com pouca sobra", () => {
  const e = novo();
  e.fase = "faculdade"; e.semestre = 1; e.faculdade = "publica";
  const { r, d } = L.receitasDespesas(e);
  const saldo = r.concat(d).reduce((s, i) => s + i.v, 0);
  assert.ok(saldo > 0 && saldo < 150, "sobra " + saldo);
  e.flags.ic = true;
  const com = L.receitasDespesas(e);
  assert.ok(com.r.some(i => /bolsa/i.test(i.nome)));
});

test("faltou dinheiro: vira dívida, que cresce com juros compostos", () => {
  const e = novo();
  e.dinheiro = 0;
  L.abrirCartao(e);
  assert.ok(L.pagar(e, 500, "cartao").ok);
  const ext = L.fecharMes(e);
  assert.equal(ext.virouDivida, 500 - 150 + 50);
  const d1 = e.divida;
  e.dinheiro = 1000;   // não usa para pagar sozinho: a pessoa decide no banco
  L.fecharMes(e);
  assert.equal(e.divida, Math.round(d1 * 1.12));
  assert.ok(L.pagarDivida(e, 10000).ok);
  assert.equal(e.divida, 0);
});

test("cartão: respeita o limite e divide em parcelas", () => {
  const e = novo();
  assert.equal(L.pagar(e, 10, "cartao").ok, false);   // sem cartão
  L.abrirCartao(e);
  assert.equal(e.cartao.limite, 800);
  assert.ok(L.pagar(e, 600, "cartao", 3).ok);
  assert.equal(L.usadoCartao(e), 600);
  assert.equal(L.pagar(e, 300, "cartao").ok, false);  // passaria do limite
  e.dinheiro = 5000;
  const ext = L.fecharMes(e);
  assert.ok(ext.itens.some(i => i.nome === "Fatura do cartão" && i.v === -200));
  assert.equal(e.cartao.parcelas[0].restantes, 2);
});

test("investimento rende todo mês e a Selic mais alta rende mais", () => {
  const e = novo();
  e.dinheiro = 1000;
  assert.ok(L.investir(e, 1000).ok);
  const r1 = L.fecharMes(e).rendimento;
  assert.ok(r1 > 0);
  e.selic = 15;
  const r2 = L.fecharMes(e).rendimento;
  assert.ok(r2 > r1);
  assert.ok(L.resgatar(e, 500).ok);
  assert.ok(e.dinheiro >= 500);
});

test("comprar móvel: à vista tira do dinheiro, e não compra duas vezes", () => {
  const e = novo();
  e.dinheiro = 100;
  assert.ok(L.comprar(e, "planta", "dinheiro").ok);
  assert.equal(e.dinheiro, 60);
  assert.equal(L.comprar(e, "planta", "dinheiro").ok, false);
  assert.equal(L.comprar(e, "videogame", "dinheiro").ok, false);
});

test("móveis mudam o fim do mês", () => {
  const a = novo(), b = novo();
  a.energia = b.energia = 0;
  b.moveis.push("cama_boa", "planta");
  L.fecharMes(a); L.fecharMes(b);
  assert.equal(b.energia - a.energia, 15);
  assert.equal(b.humor - a.humor, 3);
});

test("vestibular: quem estudou mais vai para a pública", () => {
  const e = novo();
  e.conhecimento = 10;
  assert.equal(L.resultadoVestibular(e, 0), "particular");
  e.conhecimento = 26;
  assert.equal(L.resultadoVestibular(e, 0), "publica");
});

test("nota da prova sobe com estudo e acertos e fica entre 0 e 10", () => {
  const e = novo();
  e.estudoSemestre = 0;
  const baixa = L.notaProva(e, 0, 3);
  e.estudoSemestre = 40;
  const alta = L.notaProva(e, 3, 3);
  assert.ok(alta > baixa);
  assert.ok(alta <= 10 && baixa >= 0);
});

test("feira de estágio sempre tem pelo menos uma vaga", () => {
  const e = novo();
  e.conhecimento = 0; e.contatos = 0;
  assert.deepEqual(L.ofertasEstagio(e), ["instituto"]);
  e.conhecimento = 90; e.flags.ej = true;
  assert.deepEqual(L.ofertasEstagio(e), ["banco", "consultoria", "instituto"]);
});

test("conceitos: cada um tem perguntas válidas e só cai na prova o que já foi visto", () => {
  for (const c of L.CONCEITOS) {
    assert.ok(c.perguntas.length >= 1, c.id);
    for (const q of c.perguntas) { assert.equal(q.o.length, 3); assert.ok(q.c >= 0 && q.c < 3); }
  }
  const e = novo();
  assert.deepEqual(L.perguntasProva(e, 3), []);
  assert.ok(L.desbloquear(e, "escassez"));
  assert.equal(L.desbloquear(e, "escassez"), false);
  assert.equal(L.desbloquear(e, "nao-existe"), false);
  L.desbloquear(e, "oferta_demanda");
  const qs = L.perguntasProva(e, 5);
  assert.equal(qs.length, 3);
  const originais = L.CONCEITOS.filter(c => e.conceitos.includes(c.id)).flatMap(c => c.perguntas);
  for (const q of qs) {
    const o = originais.find(x => x.p === q.p);
    assert.equal(q.o[q.c], o.o[o.c]);   // a resposta certa continua certa depois de embaralhar
  }
});

test("relatório: quem curtiu dados e teoria recebe pesquisa no topo", () => {
  const e = novo();
  for (let i = 0; i < 3; i++) { L.curtir(e, "pesquisa", 1); L.curtir(e, "teoria", 1); L.curtir(e, "pressao", -1); L.curtir(e, "social", -1); }
  const r = L.relatorio(e);
  assert.equal(r.carreiras[0].id, "pesquisa");
  assert.ok(r.gostou.includes(L.CATS.pesquisa));
  assert.ok(r.naoGostou.includes(L.CATS.pressao));
  assert.equal(L.curtir(e, "inventada", 1), false);
  assert.equal(L.perguntouDemais(e, "teoria"), false);
  L.curtir(e, "teoria", 1);
  assert.equal(L.perguntouDemais(e, "teoria"), true);
});

test("curva: o melhor preço é o do equilíbrio", () => {
  for (const r of L.RODADAS_CURVA) {
    const eq = L.equilibrio(r);
    assert.ok(eq.p > 0 && eq.p < 10, r.produto + " " + eq.p);
    assert.equal(L.pontosCurva(r, eq.p), 100);
    assert.ok(L.pontosCurva(r, eq.p + 2) < 30);
    assert.equal(L.situacaoCurva(r, eq.p).estado, "equilibrio");
    assert.equal(L.situacaoCurva(r, eq.p + 3).estado, "sobra");
    assert.equal(L.situacaoCurva(r, Math.max(0, eq.p - 3)).estado, "falta");
  }
  // a geada empurra o preço para cima
  assert.ok(L.equilibrio(L.RODADAS_CURVA[1]).p > L.equilibrio(L.RODADAS_CURVA[0]).p);
});

test("planilha: a resposta certa está entre as opções e as opções não se repetem", () => {
  const e = novo();
  for (let i = 0; i < 40; i++) {
    const r = L.rodadaPlanilha(e, i);
    assert.ok(r.opcoes.includes(r.certa), JSON.stringify(r));
    assert.equal(new Set(r.opcoes).size, r.opcoes.length, JSON.stringify(r));
  }
});

test("pontuações dos microjogos ficam entre 0 e 100", () => {
  assert.equal(L.pontosCaca(10, 0, 10), 100);
  assert.equal(L.pontosCaca(0, 5, 10), 0);
  assert.equal(L.pontosPlanilha(5, 5, 1), 100);
  assert.equal(L.pontosApresentacao(2, 3), 67);
  assert.equal(L.reputacaoPorPontos(90), 4);
  assert.equal(L.reputacaoPorPontos(10), 1);
});
