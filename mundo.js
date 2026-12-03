/* Pixel & PIB · o mundo: salas 10×9 (cada célula tem 16 px), objetos e personagens. */
(function (raiz) {
  "use strict";

  /* legenda comum das salas internas: letra -> tile, se bloqueia e com que objeto se interage */
  const COMUM = {
    "#": { t: "parede", solido: true },
    "j": { t: "janela", solido: true },
    ".": { t: "piso" },
    "_": { t: "saida", saida: true }
  };

  const tem = (e, m) => e.moveis.includes(m);
  const SALAS = {
    casa: {
      nome: "Casa", piso: "madeira", parede: "#d7bf98",
      mapa: ["##jP##j###", "B.....MK.G", "b.........", "..........", "...tttt...", "..........", "Ss..V...Ep", "..........", "....__...."],
      legenda: {
        P: e => ({ t: "poster", o: { tem: tem(e, "poster") }, solido: true, obj: tem(e, "poster") ? "poster" : null }),
        B: e => ({ t: "camaCab", o: { boa: tem(e, "cama_boa") }, solido: true, obj: "cama" }),
        b: e => ({ t: "camaPe", o: { boa: tem(e, "cama_boa") }, solido: true, obj: "cama" }),
        M: e => ({ t: "mesa", o: { luminaria: tem(e, "luminaria") }, solido: true, obj: "escrivaninha" }),
        K: { t: "computador", solido: true, obj: "computador" },
        G: { t: "geladeira", solido: true, obj: "geladeira" },
        t: { t: "tapete" },
        S: e => (tem(e, "sofa") ? { t: "sofaE", solido: true, obj: "sofa" } : { t: "piso" }),
        s: e => (tem(e, "sofa") ? { t: "sofaD", solido: true, obj: "sofa" } : { t: "piso" }),
        V: e => (tem(e, "videogame") ? { t: "tv", o: { ligada: true }, solido: true, obj: "videogame" } : { t: "tv", solido: true, obj: "tv" }),
        E: e => (tem(e, "estante") ? { t: "estante", solido: true, obj: "estante" } : { t: "piso" }),
        p: e => (tem(e, "planta") ? { t: "planta", solido: true, obj: "planta" } : { t: "piso" })
      },
      saida: "casa"
    },
    faculdade: {
      nome: "Universidade", piso: "carpete", parede: "#a9b4cf",
      mapa: ["#Qq#j##M##", "........RR", "..........", ".cc.cc....", "..........", ".cc.cc..RR", "..........", "..........", "....__...."],
      legenda: {
        Q: { t: "quadroE", solido: true, obj: "quadro" }, q: { t: "quadroD", solido: true, obj: "quadro" },
        M: { t: "mural", solido: true, obj: "mural" },
        R: { t: "estante", solido: true, obj: "biblioteca" },
        c: { t: "carteira", solido: true, obj: "carteira" }
      },
      saida: "faculdade"
    },
    cantina: {
      nome: "Cantina do Seu Zé", piso: "xadrez", parede: "#e3b56b",
      mapa: ["#C##j##j##", ".........X", "OOOO......", "..........", "......m.m.", "..........", ".m.m......", "..........", "....__...."],
      legenda: {
        C: { t: "cardapio", solido: true, obj: "cardapio" },
        X: { t: "caixaSom", solido: true, obj: "festa" },
        O: { t: "balcao", o: { pastel: false }, solido: true, obj: "balcao" },
        m: { t: "mesaBar", solido: true, obj: "mesa" }
      },
      saida: "cantina"
    },
    banco: {
      nome: "Banco Ponte", piso: "marmore", parede: "#b5bfb0",
      mapa: ["#j##$##j##", "p........p", "..OOOOOO..", "..........", "..........", "A.........", "..........", "p........p", "....__...."],
      legenda: {
        $: { t: "logo", solido: true },
        p: { t: "planta", solido: true, obj: "plantinha" },
        O: { t: "balcao", o: { marmore: true }, solido: true, obj: "balcao_banco" },
        A: { t: "atm", solido: true, obj: "balcao_banco" }
      },
      saida: "banco"
    },
    escritorio: {
      nome: "Torre Empresarial", piso: "cinza", parede: "#c9ced6",
      mapa: ["#j##j##j#W", ".......c..", ".KK..KK...", "..........", ".KK..KK...", "..........", "p........p", "..........", "....__...."],
      legenda: {
        W: { t: "quadroBranco", solido: true, obj: "quadro_branco" },
        c: { t: "cafeteira", solido: true, obj: "cafe" },
        K: { t: "computador", o: { mesaCor: "#8b8580" }, solido: true, obj: "mesa_trabalho" },
        p: { t: "planta", solido: true, obj: "plantinha" }
      },
      saida: "escritorio"
    }
  };

  /* a rua: cinco prédios lado a lado, a praça embaixo */
  const PREDIOS = [
    { id: "casa", x: 0, porta: 1, cor: "#c4553a", parede: "#ead9b9", icone: "casa", nome: "Casa" },
    { id: "faculdade", x: 2, porta: 2, cor: "#3f5591", parede: "#d6dbe8", icone: "livro", nome: "Universidade" },
    { id: "cantina", x: 4, porta: 5, cor: "#e2a83c", parede: "#f0dfc0", icone: "xicara", nome: "Cantina" },
    { id: "banco", x: 6, porta: 6, cor: "#33573a", parede: "#d4dccf", icone: "moeda", nome: "Banco Ponte" },
    { id: "escritorio", x: 8, porta: 8, cor: "#4e4844", parede: "#c9ced6", icone: "maleta", nome: "Torre Empresarial" }
  ];
  const PRACA = ["==========", "----------", "==========", "T.v....v.T", "T...nN...T", "TTv.l..vTT"];

  function celulaRua(x, y) {
    if (y <= 2) {
      const p = PREDIOS.find(b => x >= b.x && x <= b.x + 1);
      const lado = x === p.x ? "E" : "D";
      if (y === 0) return { t: "telhado", o: { cor: p.cor, lado }, solido: true };
      if (y === 1) return { t: "fachada", o: { parede: p.parede, lado, icone: lado === "E" ? p.icone : "" }, solido: true, placa: p.nome };
      if (x === p.porta) return { t: "porta", o: { parede: p.parede, lado }, porta: p.id };
      return { t: "janelaFachada", o: { parede: p.parede, lado }, solido: true };
    }
    const ch = PRACA[y - 3][x];
    switch (ch) {
      case "=": return { t: "piso", o: { piso: "calcada" } };
      case "-": return { t: "piso", o: { piso: "rua" } };
      case "T": return { t: "arvore", solido: true };
      case "v": return { t: "flores" };
      case "n": return { t: "bancoPracaE", solido: true, obj: "praca" };
      case "N": return { t: "bancoPracaD", solido: true, obj: "praca" };
      case "l": return { t: "poste", solido: true };
      default: return { t: "piso", o: { piso: "grama" } };
    }
  }

  /* informação completa de uma célula: tile (nome + opções), se bloqueia, objeto, porta, saída */
  function celula(sala, x, y, e) {
    if (x < 0 || y < 0 || x > 9 || y > 8) return { t: "piso", solido: true };
    if (sala === "rua") return celulaRua(x, y);
    const s = SALAS[sala];
    const ch = s.mapa[y][x];
    let def = s.legenda[ch] || COMUM[ch] || COMUM["."];
    if (typeof def === "function") def = def(e);
    const o = Object.assign({ piso: s.piso, parede: s.parede }, def.o || {});
    return Object.assign({}, def, { o });
  }

  /* personagens em cada sala; aparecem conforme o momento da vida */
  const NPCS = [
    { id: "mae", sala: "casa", x: 8, y: 3, dir: "esq", visual: { pele: 1, cabelo: 1, corCabelo: 1, roupaHex: "#7a4f8f", extra: "avental" },
      quando: e => e.fase === "prologo" || e.moradia === "familia" },
    { id: "duda", sala: "casa", x: 8, y: 4, dir: "esq", visual: { pele: 2, cabelo: 2, corCabelo: 0, roupaHex: "#c4553a", calcaHex: "#3a2e27" },
      quando: e => e.fase !== "prologo" && e.moradia === "republica" },
    { id: "moeda", sala: "faculdade", x: 1, y: 1, dir: "baixo", coruja: true, quando: e => e.fase === "faculdade" || e.fase === "estagio" || e.fase === "fim" },
    { id: "caio", sala: "faculdade", x: 6, y: 4, dir: "esq", visual: { pele: 0, cabelo: 0, corCabelo: 2, roupaHex: "#e2a83c", extra: "escuro" },
      quando: e => e.fase === "faculdade" && e.periodo < 2 },
    { id: "caio", sala: "cantina", x: 7, y: 5, dir: "cima", visual: { pele: 0, cabelo: 0, corCabelo: 2, roupaHex: "#e2a83c", extra: "escuro" },
      quando: e => (e.fase === "faculdade" && e.periodo === 2) || e.fase === "estagio" || e.fase === "fim" },
    { id: "ze", sala: "cantina", x: 1, y: 1, dir: "baixo", visual: { pele: 2, cabelo: 4, corCabelo: 5, roupaHex: "#f6f1e6", extra: "avental" }, quando: () => true },
    { id: "gerente", sala: "banco", x: 4, y: 1, dir: "baixo", visual: { pele: 3, cabelo: 3, corCabelo: 0, roupaHex: "#33573a", extra: "oculos" }, quando: () => true },
    { id: "chefe", sala: "escritorio", x: 8, y: 4, dir: "esq", visual: { pele: 1, cabelo: 1, corCabelo: 5, roupaHex: "#4e4844", calcaHex: "#3a2e27", extra: "oculos gravata" }, quando: () => true },
    { id: "ana", sala: "escritorio", x: 6, y: 3, dir: "baixo", visual: { pele: 3, cabelo: 2, corCabelo: 1, roupaHex: "#3f5591" }, quando: () => true },
    { id: "caio", sala: "rua", x: 2, y: 7, dir: "dir", visual: { pele: 0, cabelo: 0, corCabelo: 2, roupaHex: "#e2a83c", extra: "escuro" }, quando: e => e.fase === "prologo" }
  ];
  const npcsDa = (sala, e) => NPCS.filter(n => n.sala === sala && n.quando(e));

  /* onde aparecer ao entrar e sair */
  const entradaSala = () => ({ x: 4, y: 7, dir: "cima" });
  function saidaPara(sala) { const p = PREDIOS.find(b => b.id === sala); return { x: p ? p.porta : 4, y: 3, dir: "baixo" }; }

  raiz.Mundo = { SALAS, PREDIOS, NPCS, celula, npcsDa, entradaSala, saidaPara, nomeSala: s => (s === "rua" ? "Rua" : SALAS[s] ? SALAS[s].nome : s) };
})(typeof window !== "undefined" ? window : this);
