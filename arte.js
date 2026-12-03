/* Pixel & PIB · arte em pixel, desenhada em código (sem imagens externas).
   Personagens 16×16 a partir de grades de letras; móveis, pisos e prédios com retângulos. */
(function (raiz) {
  "use strict";

  const COR = {
    contorno: "#1b1512", sapato: "#2a201b", escuro: "#3a2e27", madeira: "#7a5a41", madeiraClara: "#b08559",
    creme: "#ead9b9", branco: "#f6f1e6", azul: "#8fa9e0", azulEscuro: "#3f5591", azulNoite: "#283252",
    vermelho: "#c4553a", ouro: "#e2a83c", verde: "#5f9150", verdeEscuro: "#33573a", verdeClaro: "#8cbf6a",
    cinza: "#8b8580", cinzaEscuro: "#4e4844", cinzaClaro: "#c9c2b8", rosa: "#e38b8b", jeans: "#34406a", roxo: "#7a4f8f"
  };
  const PELES = ["#f3cfa6", "#dca777", "#a9703f", "#6a4228"];
  const CABELOS = ["#1b1512", "#5a3a24", "#d29b45", "#b5482c", "#8fa9e0", "#d9d2c5"];
  const NOMES_CABELO = ["Curto", "Longo", "Volumoso", "Coque", "Raspado"];
  const NOMES_COR_CABELO = ["Preto", "Castanho", "Loiro", "Ruivo", "Azul", "Grisalho"];
  const ROUPAS = ["#3f5591", "#c4553a", "#5f9150", "#e2a83c", "#7a4f8f"];
  const NOMES_ROUPA = ["Azul", "Vermelha", "Verde", "Amarela", "Roxa"];

  const novaTela = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; return [c, g]; };
  const R = (g, x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };

  /* ---------- personagens: grades 16×16 ---------- */
  const CABECA = {
    baixo: ["................", ".....KKKKKK.....", "....KHHHHHHK....", "...KHHHHHHHHK...", "...KHSSSSSSHK...", "...KSSSSSSSSK...", "...KSSESSESSK...", "...KSSSSSSSSK...", "....KSSSSSSK...."],
    cima:  ["................", ".....KKKKKK.....", "....KHHHHHHK....", "...KHHHHHHHHK...", "...KHHHHHHHHK...", "...KHHHHHHHHK...", "...KHHHHHHHHK...", "...KSHHHHHHSK...", "....KSSSSSSK...."],
    esq:   ["................", ".....KKKKKK.....", "....KHHHHHHK....", "...KHHHHHHHHK...", "...KSSSHHHHHK...", "...KSSSSHHHHK...", "...KSESSSHHHK...", "...KSSSSSSHHK...", "....KSSSSSSK...."]
  };
  /* penteados: substituem as linhas da cabeça (e às vezes descem pelas costas) */
  const PENTEADOS = [
    null,
    { baixo: ["................", ".....KKKKKK.....", "....KHHHHHHK....", "...KHHHHHHHHK...", "..KHHSSSSSSHHK..", "..KHSSSSSSSSHK..", "..KHSSESSESSHK..", "..KHSSSSSSSSHK..", "..KHKSSSSSSKHK.."],
      cima: ["................", ".....KKKKKK.....", "....KHHHHHHK....", "...KHHHHHHHHK...", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "...KHHHHHHHHK..."],
      esq: ["................", ".....KKKKKK.....", "....KHHHHHHK....", "...KHHHHHHHHK...", "...KSSSHHHHHHK..", "...KSSSSHHHHHK..", "...KSESSSHHHHK..", "...KSSSSSHHHHK..", "....KSSSSKHHHK..", "........KHHHK..."] },
    { baixo: ["....KKKKKKKK....", "...KHHHHHHHHK...", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "..KHHSSSSSSHHK..", "..KHSSSSSSSSHK..", "..KHSSESSESSHK..", "...KSSSSSSSSK...", "....KSSSSSSK...."],
      cima: ["....KKKKKKKK....", "...KHHHHHHHHK...", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "...KHHHHHHHHK...", "....KSSSSSSK...."],
      esq: ["....KKKKKKKK....", "...KHHHHHHHHK...", "..KHHHHHHHHHHK..", "..KHHHHHHHHHHK..", "...KSSSHHHHHHK..", "...KSSSSHHHHHK..", "...KSESSSHHHHK..", "...KSSSSSSHHK...", "....KSSSSSSK...."] },
    { baixo: ["......KKKK......", ".....KHHHHK.....", "....KHHHHHHK....", "...KHHHHHHHHK...", "...KHSSSSSSHK...", "...KSSSSSSSSK...", "...KSSESSESSK...", "...KSSSSSSSSK...", "....KSSSSSSK...."],
      cima: ["......KKKK......", ".....KHHHHK.....", "....KHHHHHHK....", "...KHHHHHHHHK...", "...KHHHHHHHHK...", "...KHHHHHHHHK...", "...KHHHHHHHHK...", "...KSHHHHHHSK...", "....KSSSSSSK...."],
      esq: [".........KKK....", "....KKKKKHHHK...", "....KHHHHHHHK...", "...KHHHHHHHHK...", "...KSSSHHHHHK...", "...KSSSSHHHHK...", "...KSESSSHHHK...", "...KSSSSSSHHK...", "....KSSSSSSK...."] },
    { baixo: ["................", ".....KKKKKK.....", "....KHHHHHHK....", "...KSHHHHHHSK...", "...KSSSSSSSSK...", "...KSSSSSSSSK...", "...KSSESSESSK...", "...KSSSSSSSSK...", "....KSSSSSSK...."],
      cima: ["................", ".....KKKKKK.....", "....KHHHHHHK....", "...KHHHHHHHHK...", "...KHHHHHHHHK...", "...KSHHHHHHSK...", "...KSSSSSSSSK...", "...KSSSSSSSSK...", "....KSSSSSSK...."],
      esq: ["................", ".....KKKKKK.....", "....KHHHHHHK....", "...KSHHHHHHHK...", "...KSSSSHHHHK...", "...KSSSSSSHHK...", "...KSESSSSSHK...", "...KSSSSSSSSK...", "....KSSSSSSK...."] }
  ];
  const CORPO = {
    frente: [
      ["....KKKKKKKK....", "...KRRRRRRRRK...", "..KSKRRRRRRKSK..", "..KSKRRRRRRKSK..", "...KKPPPPPPKK...", "....KPPKKPPK....", "....KBBKKBBK...."],
      ["....KKKKKKKK....", "...KRRRRRRRRK...", "..KSKRRRRRRKSK..", "..KSKRRRRRRKSK..", "...KKPPPPPPKK...", "....KPPKKBBK....", "....KBBK........"],
      ["....KKKKKKKK....", "...KRRRRRRRRK...", "..KSKRRRRRRKSK..", "..KSKRRRRRRKSK..", "...KKPPPPPPKK...", "....KBBKKPPK....", "........KBBK...."]
    ],
    lado: [
      [".....KKKKKK.....", "....KRRRRRRK....", "....KRRRRRRK....", "....KSRRRRRK....", "....KPPPPPPK....", "....KPPKKPPK....", "....KBBKKBBK...."],
      [".....KKKKKK.....", "....KRRRRRRK....", "....KRRRRRRK....", "....KSRRRRRK....", "....KPPPPPPK....", "...KPPK.KPPK....", "...KBBK.KBBK...."],
      [".....KKKKKK.....", "....KRRRRRRK....", "....KRRRRRRK....", "....KSRRRRRK....", "....KPPPPPPK....", "....KPPKKPPK....", "....KBBKKBBK...."]
    ]
  };

  function corDe(o, l) {
    switch (l) {
      case "K": return COR.contorno; case "B": return COR.sapato; case "E": return COR.contorno;
      case "H": return o.corCabeloHex || CABELOS[o.corCabelo || 0];
      case "S": return o.peleHex || PELES[o.pele || 0];
      case "R": return o.roupaHex || ROUPAS[o.roupa || 0];
      case "P": return o.calcaHex || COR.jeans;
      case "W": return COR.branco; case "T": return COR.vermelho; case "A": return COR.creme;
      default: return null;
    }
  }

  /* monta a grade 16×16 de uma pessoa */
  function gradePessoa(o, dir, passo) {
    const d = dir === "dir" ? "esq" : dir;
    const pen = PENTEADOS[o.cabelo || 0];
    const cab = (pen && pen[d]) || CABECA[d];
    const corpo = (d === "esq" ? CORPO.lado : CORPO.frente)[passo % 3];
    const linhas = [];
    for (let y = 0; y < 16; y++) {
      let l = y < 9 ? CABECA[d][y] : corpo[y - 9];
      if (y < cab.length && cab[y]) {
        // linhas do penteado substituem; abaixo da cabeça só onde não é "."
        if (y < 9) l = cab[y];
        else l = l.split("").map((ch, x) => (cab[y][x] !== "." ? cab[y][x] : ch)).join("");
      }
      linhas.push(l.split(""));
    }
    const set = (x, y, ch) => { if (linhas[y] && linhas[y][x] !== undefined) linhas[y][x] = ch; };
    const ex = o.extra || "";
    if (d === "baixo") {
      if (ex.includes("escuro")) for (let x = 5; x <= 10; x++) set(x, 6, "K");
      if (ex.includes("oculos")) { set(5, 6, "K"); set(6, 6, "W"); set(7, 6, "K"); set(8, 6, "K"); set(9, 6, "W"); set(10, 6, "K"); }
      if (ex.includes("gravata")) { set(7, 10, "T"); set(8, 10, "T"); set(7, 11, "T"); set(8, 11, "T"); set(7, 12, "T"); }
      if (ex.includes("avental")) { for (let x = 6; x <= 9; x++) { set(x, 11, "A"); set(x, 12, "A"); } }
    } else if (d === "esq") {
      if (ex.includes("escuro")) { set(4, 6, "K"); set(5, 6, "K"); set(6, 6, "K"); }
      if (ex.includes("oculos")) { set(4, 6, "K"); set(5, 6, "W"); set(6, 6, "K"); }
      if (ex.includes("avental")) { set(5, 11, "A"); set(5, 12, "A"); }
    }
    return linhas;
  }

  const cache = new Map();
  function pessoa(o, dir, passo) {
    const k = "p|" + JSON.stringify(o) + "|" + dir + "|" + passo;
    if (cache.has(k)) return cache.get(k);
    const [c, g] = novaTela(16, 16);
    R(g, 4, 15, 8, 1, "rgba(0,0,0,.22)");
    const linhas = gradePessoa(o, dir, passo || 0);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const cor = corDe(o, linhas[y][x]);
      if (!cor) continue;
      const xx = dir === "dir" ? 15 - x : x;
      R(g, xx, y, 1, 1, cor);
    }
    cache.set(k, c);
    return c;
  }

  /* coruja: Prof. Moeda */
  const CORUJA = ["................", "...KK......KK...", "...KAK....KAK...", "...KAAKKKKAAK...", "..KAAAAAAAAAAK..", "..KAWWWAAWWWAK..", "..KAWKWAAWKWAK..", "..KAWWWAAWWWAK..", "..KAAAAOOAAAAK..", "..KAALLOOLLAAK..", "..KAALLLLLLAAK..", "..KAALLLLLLAAK..", "...KALLLLLLAK...", "....KKLLLLKK....", ".....KOOKOOK....", "................"];
  function coruja(piscar) {
    const k = "coruja" + (piscar ? 1 : 0);
    if (cache.has(k)) return cache.get(k);
    const [c, g] = novaTela(16, 16);
    const cores = { K: COR.contorno, A: COR.azulEscuro, L: COR.azul, W: COR.branco, O: COR.ouro };
    R(g, 4, 15, 8, 1, "rgba(0,0,0,.22)");
    CORUJA.forEach((l, y) => l.split("").forEach((ch, x) => {
      let cor = cores[ch];
      if (piscar && (y === 5 || y === 6 || y === 7) && (ch === "W" || ch === "K") && x > 3 && x < 12 && x !== 7 && x !== 8) cor = y === 6 ? COR.contorno : COR.azulEscuro;
      if (cor) R(g, x, y, 1, 1, cor);
    }));
    cache.set(k, c);
    return c;
  }

  /* ---------- ícones 8×8 para a interface ---------- */
  const ICONES = {
    energia: ["...OOO..", "..OOO...", ".OOO....", "OOOOOO..", "..OOO...", ".OOO....", "OO......", "O......."],
    humor: ["..YYYY..", ".YYYYYY.", "YYKYYKYY", "YYYYYYYY", "YKYYYYKY", "YYKKKKYY", ".YYYYYY.", "..YYYY.."],
    dinheiro: ["..KKKK..", ".KOOOOK.", "KOOWOOOK", "KOWOOOOK", "KOOOOOOK", "KOOOOOOK", ".KOOOOK.", "..KKKK.."],
    livro: ["........", ".KKKKKK.", ".KRRRRWK", ".KRRRRWK", ".KRRRRWK", ".KRRRRWK", ".KKKKKKK", "........"],
    estrela: ["...OO...", "...OO...", "OOOOOOOO", ".OOOOOO.", "..OOOO..", ".OOOOOO.", ".OO..OO.", "OO....OO"],
    sol: ["...O....", ".O.O.O..", "..OOO...", "OOOOOOO.", "..OOO...", ".O.O.O..", "...O....", "........"],
    lua: ["..LLL...", ".LL.....", "LL......", "LL......", "LL......", ".LL.....", "..LLL...", "........"],
    contatos: [".KK..KK.", "KSSKKSSK", "KSSKKSSK", ".KK..KK.", "KRRKKRRK", "KRRKKRRK", "KRRKKRRK", "........"],
    coracao: [".RR.RR..", "RRRRRRR.", "RRRRRRR.", "RRRRRRR.", ".RRRRR..", "..RRR...", "...R....", "........"]
  };
  const COR_ICONE = { O: COR.ouro, Y: COR.ouro, K: COR.contorno, W: COR.branco, R: COR.vermelho, L: COR.azul, S: PELES[1] };
  function icone(nome, escala) {
    const k = "i|" + nome + "|" + (escala || 1);
    if (cache.has(k)) return cache.get(k);
    const s = escala || 1, [c, g] = novaTela(8 * s, 8 * s);
    (ICONES[nome] || []).forEach((l, y) => l.split("").forEach((ch, x) => { const cor = COR_ICONE[ch]; if (cor) R(g, x * s, y * s, s, s, cor); }));
    const url = c.toDataURL();
    cache.set(k, url);
    return url;
  }

  /* ---------- tiles 16×16 ---------- */
  function piso(g, tipo) {
    if (tipo === "madeira") {
      R(g, 0, 0, 16, 16, COR.madeiraClara);
      for (let y = 0; y < 16; y += 4) { R(g, 0, y + 3, 16, 1, "#987049"); }
      R(g, 5, 0, 1, 3, "#987049"); R(g, 12, 4, 1, 3, "#987049"); R(g, 2, 8, 1, 3, "#987049"); R(g, 9, 12, 1, 3, "#987049");
      R(g, 1, 1, 2, 1, "#c4996a"); R(g, 8, 9, 2, 1, "#c4996a");
    } else if (tipo === "xadrez") {
      R(g, 0, 0, 16, 16, COR.creme); R(g, 0, 0, 8, 8, "#c9b48f"); R(g, 8, 8, 8, 8, "#c9b48f");
    } else if (tipo === "carpete") {
      R(g, 0, 0, 16, 16, "#56679a"); R(g, 3, 3, 1, 1, "#6a7bb0"); R(g, 11, 6, 1, 1, "#6a7bb0"); R(g, 6, 12, 1, 1, "#6a7bb0"); R(g, 14, 13, 1, 1, "#4a5a8a");
    } else if (tipo === "marmore") {
      R(g, 0, 0, 16, 16, "#d4cfc6"); R(g, 0, 15, 16, 1, "#bdb7ad"); R(g, 15, 0, 1, 16, "#bdb7ad"); R(g, 3, 4, 4, 1, "#e6e2da"); R(g, 9, 10, 3, 1, "#c4beb4");
    } else if (tipo === "cinza") {
      R(g, 0, 0, 16, 16, "#b9bcc2"); R(g, 0, 15, 16, 1, "#a3a6ad"); R(g, 15, 0, 1, 16, "#a3a6ad"); R(g, 2, 2, 2, 1, "#c8cbd0");
    } else if (tipo === "grama") {
      R(g, 0, 0, 16, 16, COR.verde); R(g, 2, 3, 1, 2, COR.verdeClaro); R(g, 10, 7, 1, 2, COR.verdeClaro); R(g, 6, 12, 1, 2, COR.verdeClaro); R(g, 13, 2, 1, 1, "#4f7d43");
    } else if (tipo === "calcada") {
      R(g, 0, 0, 16, 16, "#b8ab98"); R(g, 0, 7, 16, 1, "#9c8f7d"); R(g, 7, 0, 1, 7, "#9c8f7d"); R(g, 3, 8, 1, 8, "#9c8f7d"); R(g, 11, 8, 1, 8, "#9c8f7d"); R(g, 0, 15, 16, 1, "#9c8f7d");
    } else if (tipo === "rua") {
      R(g, 0, 0, 16, 16, "#5c5650"); R(g, 2, 7, 5, 2, "#d9cdb4"); R(g, 10, 7, 5, 2, "#d9cdb4");
    }
  }
  function parede(g, cor) {
    R(g, 0, 0, 16, 16, cor);
    R(g, 0, 0, 16, 1, "rgba(0,0,0,.12)");
    for (let x = 3; x < 16; x += 8) R(g, x, 1, 1, 11, "rgba(0,0,0,.06)");
    R(g, 0, 12, 16, 4, COR.madeira); R(g, 0, 12, 16, 1, COR.madeiraClara); R(g, 0, 15, 16, 1, COR.escuro);
  }
  const caixa = (g, x, y, w, h, cor) => { R(g, x, y, w, h, COR.contorno); R(g, x + 1, y + 1, w - 2, h - 2, cor); };

  const DESENHOS = {
    janela(g, o) { parede(g, o.parede); caixa(g, 3, 2, 10, 9, COR.madeira); R(g, 4, 3, 8, 7, COR.azul); R(g, 7, 3, 2, 7, COR.madeira); R(g, 4, 6, 8, 1, COR.madeira); R(g, 5, 4, 1, 2, COR.branco); },
    poster(g, o) { parede(g, o.parede); if (!o.tem) return; caixa(g, 4, 2, 8, 9, COR.roxo); R(g, 6, 4, 4, 3, COR.ouro); R(g, 6, 8, 4, 1, COR.branco); },
    quadroE(g, o) { parede(g, o.parede); R(g, 1, 2, 15, 10, COR.madeira); R(g, 2, 3, 14, 8, "#2f5a44"); R(g, 4, 5, 6, 1, "#dfe8de"); R(g, 4, 7, 9, 1, "#dfe8de"); R(g, 5, 9, 3, 1, "#dfe8de"); },
    quadroD(g, o) { parede(g, o.parede); R(g, 0, 2, 15, 10, COR.madeira); R(g, 0, 3, 14, 8, "#2f5a44"); for (let i = 0; i < 6; i++) R(g, 2 + i * 2, 9 - i, 2, 1, "#dfe8de"); R(g, 2, 4, 1, 6, "#dfe8de"); R(g, 2, 9, 11, 1, "#dfe8de"); },
    mural(g, o) { parede(g, o.parede); caixa(g, 2, 2, 12, 9, "#b88a5a"); R(g, 4, 4, 3, 3, COR.branco); R(g, 8, 3, 4, 3, COR.ouro); R(g, 9, 7, 3, 3, COR.rosa); R(g, 4, 8, 3, 2, COR.azul); },
    cardapio(g, o) { parede(g, o.parede); caixa(g, 2, 1, 12, 10, "#2c2a28"); for (let i = 0; i < 4; i++) { R(g, 4, 3 + i * 2, 5, 1, COR.creme); R(g, 10, 3 + i * 2, 2, 1, COR.ouro); } },
    logo(g, o) { parede(g, o.parede); caixa(g, 4, 2, 8, 8, COR.ouro); R(g, 7, 3, 2, 6, COR.contorno); R(g, 6, 4, 4, 1, COR.contorno); R(g, 6, 7, 4, 1, COR.contorno); },
    quadroBranco(g, o) { parede(g, o.parede); caixa(g, 1, 2, 14, 9, COR.branco); R(g, 3, 8, 2, 1, COR.vermelho); R(g, 5, 6, 2, 1, COR.vermelho); R(g, 7, 7, 2, 1, COR.vermelho); R(g, 9, 4, 2, 1, COR.vermelho); R(g, 11, 4, 2, 1, COR.azulEscuro); },
    saida(g, o) { piso(g, o.piso); R(g, 1, 4, 14, 10, COR.contorno); R(g, 2, 5, 12, 8, COR.vermelho); R(g, 3, 6, 10, 6, "#d8735a"); R(g, 6, 8, 4, 2, COR.vermelho); },
    tapete(g, o) { piso(g, o.piso); R(g, 0, 1, 16, 14, COR.azulEscuro); R(g, 0, 3, 16, 1, COR.azul); R(g, 0, 12, 16, 1, COR.azul); R(g, 6, 6, 4, 4, COR.ouro); },
    camaCab(g, o) { piso(g, o.piso); const boa = o.boa; caixa(g, 1, 0, 14, 16, boa ? COR.ouro : COR.madeira); R(g, 2, 3, 12, 13, boa ? COR.azulEscuro : COR.vermelho); caixa(g, 3, 4, 10, 6, COR.branco); R(g, 4, 9, 8, 1, COR.cinzaClaro); },
    camaPe(g, o) { piso(g, o.piso); const boa = o.boa; R(g, 1, 0, 14, 14, COR.contorno); R(g, 2, 0, 12, 13, boa ? COR.azulEscuro : COR.vermelho); R(g, 2, 2, 12, 1, boa ? COR.azul : "#d8735a"); if (boa) { R(g, 5, 6, 2, 2, COR.ouro); R(g, 9, 9, 2, 2, COR.ouro); } R(g, 1, 14, 2, 2, COR.contorno); R(g, 13, 14, 2, 2, COR.contorno); },
    mesa(g, o) { piso(g, o.piso); caixa(g, 0, 4, 16, 10, COR.madeira); R(g, 1, 5, 14, 2, COR.madeiraClara); R(g, 2, 14, 2, 2, COR.escuro); R(g, 12, 14, 2, 2, COR.escuro); caixa(g, 2, 1, 6, 4, COR.vermelho); R(g, 3, 2, 4, 1, COR.branco); caixa(g, 3, -1, 5, 3, COR.azulEscuro); if (o.luminaria) { R(g, 12, 0, 1, 5, COR.contorno); caixa(g, 10, -1, 5, 3, COR.ouro); R(g, 9, 2, 7, 3, "rgba(255,230,150,.35)"); } },
    computador(g, o) { piso(g, o.piso); caixa(g, 0, 6, 16, 8, o.mesaCor || COR.madeira); R(g, 2, 14, 2, 2, COR.escuro); R(g, 12, 14, 2, 2, COR.escuro); caixa(g, 3, 0, 10, 8, COR.cinzaEscuro); R(g, 4, 1, 8, 5, "#7fb3d9"); R(g, 5, 2, 3, 1, COR.branco); R(g, 7, 8, 2, 1, COR.contorno); R(g, 4, 9, 8, 2, COR.cinzaClaro); },
    geladeira(g, o) { piso(g, o.piso); caixa(g, 2, -2, 12, 17, COR.branco); R(g, 3, 4, 10, 1, COR.cinzaClaro); R(g, 11, 1, 1, 2, COR.cinza); R(g, 11, 7, 1, 4, COR.cinza); R(g, 5, 7, 3, 3, COR.ouro); },
    estante(g, o) { piso(g, o.piso); caixa(g, 1, -2, 14, 17, COR.madeira); [1, 6, 11].forEach((y, i) => { R(g, 2, y + 4, 12, 1, COR.escuro); const cs = [COR.vermelho, COR.azul, COR.ouro, COR.verde, COR.roxo, COR.creme]; for (let b = 0; b < 5; b++) R(g, 3 + b * 2 + (i % 2), y, 2, 4, cs[(b + i * 2) % cs.length]); }); },
    planta(g, o) { piso(g, o.piso); caixa(g, 4, 9, 8, 6, COR.vermelho); R(g, 5, 10, 6, 1, "#d8735a"); R(g, 3, 2, 10, 7, COR.contorno); R(g, 4, 3, 8, 5, COR.verde); R(g, 6, 0, 4, 3, COR.contorno); R(g, 7, 1, 2, 2, COR.verdeClaro); R(g, 5, 4, 2, 2, COR.verdeClaro); },
    tv(g, o) { piso(g, o.piso); caixa(g, 1, 9, 14, 6, COR.madeira); caixa(g, 2, 0, 12, 9, COR.contorno); R(g, 3, 1, 10, 7, o.ligada ? "#7fb3d9" : "#3c4566"); R(g, 4, 11, 4, 2, COR.cinzaEscuro); R(g, 9, 11, 1, 1, COR.vermelho); R(g, 11, 11, 1, 1, COR.verde); },
    sofaE(g, o) { piso(g, o.piso); caixa(g, 1, 2, 16, 13, COR.azulEscuro); R(g, 1, 2, 4, 13, COR.contorno); R(g, 2, 3, 3, 11, COR.azul); R(g, 5, 8, 11, 6, COR.azul); R(g, 5, 3, 11, 5, COR.azulEscuro); },
    sofaD(g, o) { piso(g, o.piso); caixa(g, -1, 2, 16, 13, COR.azulEscuro); R(g, 11, 2, 4, 13, COR.contorno); R(g, 11, 3, 3, 11, COR.azul); R(g, 0, 8, 11, 6, COR.azul); R(g, 0, 3, 11, 5, COR.azulEscuro); },
    carteira(g, o) { piso(g, o.piso); caixa(g, 2, 2, 12, 6, COR.madeiraClara); R(g, 3, 8, 1, 4, COR.contorno); R(g, 12, 8, 1, 4, COR.contorno); caixa(g, 4, 10, 8, 5, COR.cinzaEscuro); R(g, 5, 4, 4, 2, COR.branco); },
    balcao(g, o) { piso(g, o.piso); const m = o.marmore; R(g, 0, 2, 16, 14, COR.contorno); R(g, 0, 3, 16, 4, m ? "#e6e2da" : COR.creme); R(g, 0, 7, 16, 8, m ? "#8a958a" : COR.madeira); R(g, 0, 7, 16, 1, COR.contorno); if (!m) { R(g, 3, 9, 1, 5, COR.madeiraClara); R(g, 11, 9, 1, 5, COR.madeiraClara); } if (o.pastel) { R(g, 4, 0, 6, 4, COR.contorno); R(g, 5, 1, 4, 2, COR.ouro); } },
    mesaBar(g, o) { piso(g, o.piso); R(g, 2, 3, 12, 8, COR.contorno); R(g, 3, 4, 10, 6, COR.madeiraClara); R(g, 7, 11, 2, 3, COR.contorno); R(g, 4, 14, 8, 1, COR.contorno); R(g, 5, 5, 2, 2, COR.branco); },
    caixaSom(g, o) { piso(g, o.piso); caixa(g, 2, -1, 12, 16, COR.cinzaEscuro); R(g, 5, 2, 6, 5, COR.contorno); R(g, 7, 4, 2, 1, COR.cinza); R(g, 4, 9, 8, 5, COR.contorno); R(g, 7, 11, 2, 1, COR.cinza); },
    cafeteira(g, o) { piso(g, o.piso); caixa(g, 0, 6, 16, 9, COR.cinzaClaro); caixa(g, 4, -1, 8, 9, COR.contorno); R(g, 5, 1, 6, 2, COR.vermelho); R(g, 7, 5, 2, 1, COR.cinza); caixa(g, 6, 8, 4, 3, COR.branco); },
    plantaGrande(g, o) { DESENHOS.planta(g, o); },
    atm(g, o) { piso(g, o.piso); caixa(g, 2, -2, 12, 17, "#5c6a5c"); R(g, 4, 1, 8, 5, "#7fb3d9"); R(g, 4, 8, 8, 2, COR.contorno); R(g, 5, 11, 6, 2, COR.cinzaClaro); },
    arvore(g, o) { piso(g, "grama"); R(g, 6, 10, 4, 6, COR.contorno); R(g, 7, 10, 2, 6, COR.madeira); R(g, 1, 0, 14, 12, COR.contorno); R(g, 2, 1, 12, 10, COR.verdeEscuro); R(g, 4, 2, 6, 4, COR.verde); R(g, 5, 3, 2, 1, COR.verdeClaro); },
    flores(g, o) { piso(g, "grama"); [[3, 4, COR.vermelho], [10, 3, COR.ouro], [6, 10, COR.branco], [12, 11, COR.rosa]].forEach(([x, y, c]) => { R(g, x, y, 2, 2, c); R(g, x, y + 2, 1, 2, COR.verdeEscuro); }); },
    bancoPracaE(g, o) { piso(g, "grama"); R(g, 2, 5, 14, 3, COR.contorno); R(g, 3, 6, 13, 1, COR.madeiraClara); R(g, 2, 9, 14, 3, COR.contorno); R(g, 3, 10, 13, 1, COR.madeiraClara); R(g, 3, 12, 2, 3, COR.contorno); },
    bancoPracaD(g, o) { piso(g, "grama"); R(g, 0, 5, 14, 3, COR.contorno); R(g, 0, 6, 13, 1, COR.madeiraClara); R(g, 0, 9, 14, 3, COR.contorno); R(g, 0, 10, 13, 1, COR.madeiraClara); R(g, 11, 12, 2, 3, COR.contorno); },
    poste(g, o) { piso(g, "grama"); R(g, 7, 3, 2, 13, COR.contorno); caixa(g, 5, 0, 6, 4, COR.ouro); },
    /* prédios da rua: o: { cor (telhado), parede, lado: 'E'|'D', icone } */
    telhado(g, o) {
      R(g, 0, 0, 16, 16, COR.contorno);
      R(g, o.lado === "E" ? 1 : 0, 1, 15, 14, o.cor);
      for (let y = 3; y < 15; y += 4) R(g, 0, y, 16, 1, "rgba(0,0,0,.18)");
      R(g, 0, 14, 16, 2, COR.contorno);
    },
    fachada(g, o) {
      R(g, 0, 0, 16, 16, o.parede); R(g, o.lado === "E" ? 0 : 15, 0, 1, 16, COR.contorno);
      if (o.icone) { caixa(g, 2, 3, 12, 10, COR.creme); DESENHOS["ic_" + o.icone](g); }
      else { caixa(g, 3, 3, 10, 9, COR.madeira); R(g, 4, 4, 8, 7, COR.azul); R(g, 7, 4, 2, 7, COR.madeira); }
    },
    porta(g, o) {
      R(g, 0, 0, 16, 16, o.parede); R(g, o.lado === "E" ? 0 : 15, 0, 1, 16, COR.contorno);
      caixa(g, 3, 2, 10, 14, o.portaCor || COR.madeira); R(g, 4, 3, 8, 13, o.portaCor || COR.madeira); R(g, 10, 9, 1, 2, COR.ouro); R(g, 4, 3, 8, 1, "rgba(255,255,255,.2)");
      if (o.fechada) { R(g, 2, 7, 12, 2, COR.vermelho); }
    },
    janelaFachada(g, o) { R(g, 0, 0, 16, 16, o.parede); R(g, o.lado === "E" ? 0 : 15, 0, 1, 16, COR.contorno); caixa(g, 3, 3, 10, 9, COR.madeira); R(g, 4, 4, 8, 7, COR.azul); R(g, 4, 7, 8, 1, COR.madeira); R(g, 5, 5, 1, 1, COR.branco); R(g, 2, 12, 12, 2, COR.contorno); R(g, 3, 12, 10, 1, COR.vermelho); },
    ic_casa(g) { R(g, 7, 4, 2, 1, COR.contorno); R(g, 5, 5, 6, 1, COR.contorno); R(g, 4, 6, 8, 1, COR.contorno); R(g, 5, 7, 6, 4, COR.vermelho); R(g, 7, 8, 2, 3, COR.contorno); },
    ic_livro(g) { R(g, 4, 5, 8, 6, COR.contorno); R(g, 5, 6, 3, 4, COR.branco); R(g, 8, 6, 3, 4, COR.branco); R(g, 8, 5, 0, 6, COR.contorno); R(g, 6, 7, 1, 1, COR.azulEscuro); R(g, 9, 7, 1, 1, COR.azulEscuro); },
    ic_xicara(g) { R(g, 5, 6, 5, 5, COR.contorno); R(g, 6, 7, 3, 3, COR.vermelho); R(g, 10, 7, 2, 2, COR.contorno); R(g, 6, 4, 1, 1, COR.cinza); R(g, 8, 4, 1, 1, COR.cinza); },
    ic_moeda(g) { R(g, 5, 4, 6, 8, COR.contorno); R(g, 4, 5, 8, 6, COR.contorno); R(g, 5, 5, 6, 6, COR.ouro); R(g, 7, 5, 2, 6, COR.contorno); R(g, 6, 6, 4, 1, COR.contorno); R(g, 6, 9, 4, 1, COR.contorno); },
    ic_maleta(g) { R(g, 4, 6, 8, 6, COR.contorno); R(g, 5, 7, 6, 4, COR.madeira); R(g, 6, 4, 4, 2, COR.contorno); R(g, 7, 5, 2, 1, COR.creme); R(g, 5, 8, 6, 1, COR.contorno); }
  };

  function tile(nome, o) {
    const k = "t|" + nome + "|" + JSON.stringify(o || {});
    if (cache.has(k)) return cache.get(k);
    const [c, g] = novaTela(16, 16);
    o = o || {};
    if (nome === "piso") piso(g, o.piso);
    else if (nome === "parede") parede(g, o.parede);
    else if (DESENHOS[nome]) DESENHOS[nome](g, o);
    else { R(g, 0, 0, 16, 16, "#f0f"); }
    cache.set(k, c);
    return c;
  }

  raiz.Arte = { COR, PELES, CABELOS, ROUPAS, NOMES_CABELO, NOMES_COR_CABELO, NOMES_ROUPA, PENTEADOS, CABECA, CORPO, CORUJA, ICONES, novaTela, R, pessoa, coruja, icone, tile, gradePessoa };
})(typeof window !== "undefined" ? window : this);
