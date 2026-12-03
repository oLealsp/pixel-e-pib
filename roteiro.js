/* Pixel & PIB · roteiro: falas, eventos e o que acontece ao interagir com cada coisa.
   Texto com gênero: "pront[o|a|e]" vira pronto, pronta ou pronte conforme o pronome escolhido. */
(function (raiz) {
  "use strict";
  const L = raiz.Logica;

  const NOMES = { moeda: "Prof. Moeda", mae: "Mãe", caio: "Caio", duda: "Duda", ze: "Seu Zé", gerente: "Lúcia, do banco", chefe: "Dra. Rosa", ana: "Ana", guru: "Guru Lambo" };
  const VISUAIS = { guru: { pele: 1, cabelo: 0, corCabelo: 0, roupaHex: "#e2a83c", extra: "escuro" } };
  const TRACOS = { curioso: "Curiosidade", sociavel: "Sociabilidade", pratico: "Praticidade" };
  const TRACOS_DESC = { curioso: "Aprende 25% mais quando estuda.", sociavel: "Faz 50% mais contatos.", pratico: "Ganha 50% mais reputação no trabalho." };
  const EMPRESAS = {
    banco: { nome: "Banco Ponte", area: "mercado financeiro", micros: ["curva", "planilha"], tarefas: ["prever o preço do café para a mesa de operações", "conferir a planilha de juros do dia"] },
    consultoria: { nome: "Consultoria Lupa", area: "consultoria", micros: ["apresentacao", "planilha"], tarefas: ["apresentar o diagnóstico para o cliente", "fechar as contas do projeto"] },
    instituto: { nome: "Instituto Farol", area: "pesquisa econômica", micros: ["caca", "curva"], tarefas: ["coletar dados de preços pelo país", "analisar o mercado de aluguel"] }
  };
  const CAT_MICRO = { curva: "analise", caca: "pesquisa", planilha: "planilha", apresentacao: "comunicacao" };
  const PERGUNTA_CAT = {
    analise: "Isso é pra mim? Analisar oferta e demanda e achar o preço certo:",
    pesquisa: "Isso é pra mim? Garimpar dados e separar fato de boato:",
    planilha: "Isso é pra mim? Fazer contas e planilhas rápidas:",
    comunicacao: "Isso é pra mim? Explicar e apresentar para os outros:",
    teoria: "Isso é pra mim? Assistir aula e aprender a teoria:",
    social: "Isso é pra mim? Festas, eventos e fazer contatos:",
    pressao: "Isso é pra mim? Prazo apertado e pressão:"
  };

  const per = e => L.PERIODOS[e.periodo].toLowerCase();
  const sorteio = (e, lista) => lista[Math.floor(L.aleatorio(e) * lista.length)];
  const fmtNota = n => n.toFixed(1).replace(".", ",");
  const temConceito = (e, id) => e.conceitos.includes(id);

  /* microjogo de trabalho: pontos viram reputação e a pessoa diz se curtiu */
  async function trabalhoMicro(J, tipo, contexto) {
    const pts = await J.micro(tipo, { contexto });
    J.mudar({ reputacao: L.reputacaoPorPontos(pts) });
    await J.curtiu(CAT_MICRO[tipo], PERGUNTA_CAT[CAT_MICRO[tipo]]);
    return pts;
  }

  async function utilidadeMarginal(J, vez) {
    if (vez < 3 || temConceito(J.e, "utilidade_marginal")) return;
    await J.fala("moeda", "Pi-piu! Repara: o primeiro deu um gás enorme, o terceiro quase nada. Cada unidade a mais satisfaz menos que a anterior.");
    await J.conceito("utilidade_marginal");
  }

  /* ================= etapas da vida ================= */
  async function intro(J) {
    const e = J.e;
    await J.fala("", "Uma manhã qualquer do 3º ano. Faltam dois meses para o vestibular.");
    await J.fala("mae", "{nome}! Acorda! Faltam dois meses pro vestibular e você aí, dormindo que nem urso hibernando.");
    const r = await J.pergunta("mae", "Já decidiu o curso, pelo menos?", ["Economia, eu acho.", "Ainda tô pensando..."]);
    if (r === 0) await J.fala("mae", "Economia! Então vai cuidar do dinheiro da família, né? Brincadeira... ou não.");
    else await J.fala("mae", "Pensa em Economia. Seu tio vive dizendo que economista ganha bem. Seu tio também diz que a Terra é oca, mas enfim.");
    await J.fala("mae", "Mas me explica uma coisa: economista faz o quê, exatamente?");
    await J.fala("eu", "É isso que eu quero descobrir.");
    await J.fala("", "TOC, TOC. Alguém bate na janela. Do lado de fora... uma coruja de óculos?");
    await J.fala("moeda", "Pi-piu! Com licença. Prof. Moeda, coruja economista, ao seu dispor.");
    await J.fala("mae", "...Eu vou fingir que não vi isso e vou fazer o café.");
    await J.fala("moeda", "Vou acompanhar a sua jornada. Sempre que algo da sua vida tiver nome em economia, eu apareço.");
    await J.fala("moeda", "Olha lá em cima da tela. Cada mês tem três períodos: manhã, tarde e noite. Estudar, descansar ou passear gasta um período.");
    await J.fala("moeda", "A barra amarela é a energia: cai quando você se esforça. A azul é o humor: cai se você só trabalha. E o dinheiro... bom, dinheiro acaba.");
    await J.fala("moeda", "Tempo, energia e dinheiro limitados. Vontades, infinitas. Isso tem nome!");
    await J.conceito("escassez");
    await J.fala("moeda", "Dicas: a escrivaninha é para estudar, a cama para descansar e a geladeira para comer (comer não gasta período). Lá fora tem a praça e a cantina.");
    await J.fala("moeda", "Chegue perto das coisas e aperte A para interagir. O B abre o seu celular: lá ficam o Caderno, as finanças e a loja de móveis.");
    await J.fala("moeda", "Meta do momento: passar no vestibular. Estude, mas sem virar um zumbi. Pi-piu!");
    L.concluirEtapa(e, "intro");
    J.anotar("Conheceu o Prof. Moeda, uma coruja economista.");
  }

  async function vestibular(J) {
    const e = J.e;
    await J.fala("", "Chegou o grande dia: VESTIBULAR!");
    await J.fala("", "Você senta, respira fundo e abre a prova. No meio das matérias de sempre, duas perguntas parecem saídas da sua própria vida...");
    const qs = L.perguntasProva(e, 2);
    let ac = 0;
    for (const q of qs) {
      const r = await J.pergunta("", q.p, q.o);
      if (r === q.c) { ac++; J.som("moeda"); await J.fala("", "Essa você sabia!"); }
      else { J.som("erro"); await J.fala("", "Hmm... a resposta era: " + q.o[q.c] + "."); }
    }
    const fac = L.resultadoVestibular(e, ac);
    await J.fala("", "Semanas depois, sai o resultado...");
    if (fac === "publica") {
      J.som("fim");
      await J.fala("", "APROVAD[O|A|E]! Economia na Universidade Federal. Sem mensalidade!");
      J.mudar({ humor: 20 });
    } else {
      J.som("ok");
      await J.fala("", "APROVAD[O|A|E]! Economia numa faculdade particular, com bolsa de 50% do Prouni. Sobra uma mensalidade de R$ 200, e a família ajuda com metade.");
      J.mudar({ humor: 12 });
      await J.fala("moeda", "Com um pouco mais de estudo dava para a federal. Mas faculdade boa é a que você aproveita.");
    }
    await J.fala("mae", "Eu sabia! Vou contar pra família inteira. E pros vizinhos. E pro padeiro.");
    await J.fala("moeda", "Pi-piu! Aqueles meses de estudo viraram uma vaga, e vão virar trabalho melhor lá na frente. Isso é investir em você:");
    await J.conceito("capital_humano");
    if (e.moradia === "republica") {
      await J.fala("", "Hora de mudar para a capital! Você vai dividir uma república com a Duda, estudante de música. O que pode dar errado?");
      await J.fala("mae", "Liga todo dia. E come verdura!");
    } else {
      await J.fala("", "Você vai continuar morando com a família. Mas agora com uma regra nova: ajudar nas contas.");
      await J.fala("mae", "Bem-vind[o|a|e] à vida adulta: R$ 100 por mês pra ajudar em casa. Com carinho.");
    }
    L.concluirEtapa(e, "vestibular", { faculdade: fac });
    J.anotar("Passou no vestibular: " + (fac === "publica" ? "universidade federal" : "faculdade particular com bolsa") + ".");
    await J.ir("casa", 4, 3, "baixo");
  }

  async function prova(J) {
    const e = J.e;
    await J.fala("moeda", "Pi-piu! Semana de provas do " + e.semestre + "º semestre. Respira.");
    const qs = L.perguntasProva(e, 3);
    let ac = 0;
    for (const q of qs) {
      const r = await J.pergunta("", q.p, q.o);
      if (r === q.c) { ac++; J.som("moeda"); } else { J.som("erro"); await J.fala("", "A resposta era: " + q.o[q.c] + "."); }
    }
    const nota = L.notaProva(e, ac, qs.length || 3);
    await J.fala("", "Nota final do semestre: " + fmtNota(nota) + ". (Conta o quanto você estudou no semestre e os acertos.)");
    if (nota >= 7) { J.som("fim"); await J.fala("moeda", "Muito bem! Nota de quem estudou."); J.mudar({ reputacao: 2, humor: 8 }); }
    else if (nota >= 5) await J.fala("moeda", "Passou! Dá para melhorar, mas passou.");
    else { await J.fala("moeda", "Ficou abaixo de 5. Na vida real seria DP, repetir a matéria. Aqui fica a lição: estudar ao longo do semestre faz diferença."); J.mudar({ humor: -8 }); }
    L.concluirEtapa(e, "prova", { nota });
    J.anotar("Prova do semestre: nota " + fmtNota(nota) + ".");
    if (e.fase === "faculdade" && e.pendente !== "feira") await J.fala("", "Férias curtinhas... e começa o " + e.semestre + "º semestre!");
  }

  async function feira(J) {
    const e = J.e;
    await J.fala("", "FEIRA DE ESTÁGIOS! O ginásio da faculdade está cheio de estandes, crachás e canetas de brinde.");
    await J.fala("moeda", "Pi-piu! Três empresas vieram. Ouça cada uma com atenção: isso é uma amostra das carreiras de economista.");
    await J.fala("", "Banco Ponte, mercado financeiro: \"Procuramos quem gosta de números, modelos e ritmo acelerado. Bolsa de R$ 2.000.\"");
    await J.fala("", "Consultoria Lupa: \"Projetos curtos em empresas diferentes, muita apresentação e trabalho em equipe. Bolsa de R$ 1.800.\"");
    await J.fala("", "Instituto Farol, pesquisa econômica: \"Pesquisa com dados sobre a economia do país. Ritmo mais calmo, rigor alto. Bolsa de R$ 1.500.\"");
    await J.fala("", "Você entrega o currículo nos três estandes. Dias depois, chegam as respostas...");
    const of = L.ofertasEstagio(e);
    for (const id of ["banco", "consultoria", "instituto"]) if (!of.includes(id)) await J.fala("", EMPRESAS[id].nome + ": \"Obrigado pelo interesse, mas escolhemos outro perfil desta vez.\"");
    const r = await J.pergunta("", of.length > 1 ? "Você recebeu " + of.length + " propostas! Qual aceita?" : "Você recebeu uma proposta!", of.map(id => ({ t: EMPRESAS[id].nome, sub: EMPRESAS[id].area + " · " + L.reais(L.SALARIO[id]) + " por mês" })));
    const est = of[r];
    e.flags.repInicioEstagio = e.reputacao;
    L.concluirEtapa(e, "feira", { estagio: est });
    J.som("fim");
    await J.fala("", "Contratad[o|a|e]! Seu estágio começa no " + EMPRESAS[est].nome + ", em " + EMPRESAS[est].area + ".");
    J.anotar("Começou o estágio no " + EMPRESAS[est].nome + ".");
    await J.fala("moeda", "Pi-piu! Agora é a vida real: salário, chefe e prazos. As aulas acabaram, mas conselho continua de graça.");
  }

  async function avaliacao(J) {
    const e = J.e;
    await J.fala("", "Último dia de estágio. A Dra. Rosa te chama na sala dela.");
    const ganho = e.reputacao - (e.flags.repInicioEstagio || 0);
    const efetivado = ganho >= 10;
    if (efetivado) await J.fala("chefe", "Seu trabalho foi excelente. Quando você se formar, a vaga é sua. Queremos te efetivar!");
    else if (ganho >= 5) await J.fala("chefe", "Você foi bem! Ainda não temos vaga para efetivar, mas vou te indicar para outras empresas.");
    else await J.fala("chefe", "Foi um começo. Tem coisa para melhorar, mas todo mundo começa em algum lugar.");
    L.concluirEtapa(e, "avaliacao", { efetivado });
    J.anotar(efetivado ? "Recebeu proposta de efetivação!" : "Terminou o estágio.");
    J.som("fim");
    await J.fala("moeda", "Pi-piu! Que jornada: do vestibular ao estágio. Agora, a pergunta que importa: isso é pra você?");
    await J.relatorioFinal();
    await J.fala("", "FIM DO CAPÍTULO 1. Obrigado por jogar Pixel & PIB!");
    await J.fala("moeda", "No Capítulo 2: formatura, a encruzilhada das carreiras e a reunião do Copom. Até lá, pode passear à vontade. O relatório fica no celular. Pi-piu!");
  }

  async function etapa(J, tipo) {
    if (tipo === "intro") return intro(J);
    if (tipo === "vestibular") return vestibular(J);
    if (tipo === "prova") return prova(J);
    if (tipo === "feira") return feira(J);
    if (tipo === "avaliacao") return avaliacao(J);
    J.e.pendente = "";
  }

  /* ================= eventos (cada um acontece uma vez) ================= */
  const fase = (f, s, m, p) => e => e.fase === f && (s == null || e.semestre === s) && (m == null || e.mes === m) && (p == null || e.periodo === p);
  const EVENTOS = [
    { id: "show_caio", quando: fase("prologo", null, 1, 2), async cena(J) {
      const e = J.e;
      await J.fala("", "Plim! Mensagem no celular.");
      await J.fala("caio", "E aí, {nome}! Hoje tem show da Banda Inflação na praça. Ingresso R$ 30. Bora?");
      const r = await J.pergunta("caio", "Vai ser épico. Tipo, ÉPICO.", [{ t: "Bora!", sub: "R$ 30 · gasta a noite · muito humor" }, { t: "Não dá, vou estudar", sub: "gasta a noite" }, { t: "Hoje vou descansar", sub: "gasta a noite" }]);
      if (r === 0) {
        if (e.dinheiro >= 30) J.mudar({ dinheiro: -30, humor: 20, contatos: 2, energia: -10, "amizade.caio": 10 });
        else { await J.fala("caio", "Tá sem grana? Relaxa, essa eu pago. Depois você me paga um pastel."); J.mudar({ humor: 20, contatos: 2, energia: -10, "amizade.caio": 10 }); }
        await J.fala("", "A Banda Inflação tocou o hit \"Meu salário não acompanha\". Você cantou até ficar rouc[o|a|e].");
        J.anotar("Foi ao show da Banda Inflação com o Caio.");
      } else {
        const id = r === 1 && L.podeAcao(e, "estudar").ok ? "estudar" : "descansar";
        J.flutuar(L.aplicarAcao(e, id).efeitos);
        await J.fala("", id === "estudar" ? "Você estudou com o show tocando ao longe. Dava para ouvir o refrão daqui." : "Você dormiu cedo. Ouviu o show de longe, como uma canção de ninar.");
      }
      await J.fala("moeda", r === 0 ? "Pi-piu! Repara: o show não custou só R$ 30. Custou também a noite de estudo que você não teve." : "Pi-piu! Repara: a sua noite não saiu de graça. Custou o show que você perdeu.");
      await J.conceito("custo_oportunidade");
      await J.fala("moeda", "Não existe escolha certa aqui. Existe saber o que você está trocando pelo quê.");
      await J.passarTempo();
    } },
    { id: "ultimo_mes", quando: fase("prologo", null, 2, 0), async cena(J) {
      await J.fala("mae", "Último mês antes do vestibular! Tô fazendo bolo pra dar sorte. Toma R$ 20 pro lanche.");
      J.mudar({ dinheiro: 20 });
      await J.fala("moeda", "Pi-piu! Dica: com uns 26 pontos de conhecimento você garante a federal. Veja os seus no celular, em Status.");
    } },
    { id: "primeiro_dia", quando: fase("faculdade", 1, 1, 0), async cena(J) {
      const e = J.e;
      await J.fala("", "Primeiro dia de faculdade! Mochila nova, caderno novo, zero ideia de onde fica a sala.");
      if (e.moradia === "republica") await J.fala("duda", "Bom dia, colega de república! Eu sou a Duda. Toco bateria. Prometo que só ensaio... às vezes.");
      await J.fala("", "Plim! Mensagem de um número desconhecido.");
      await J.fala("moeda", "Pi-piu! Surpresa: eu também dou aula na faculdade. Microeconomia I. É o prédio azul, na rua. Fale comigo ou sente numa carteira.");
      await J.fala("moeda", "Aula só de manhã e à tarde. E todo fim de semestre tem prova: o que você estudar ao longo do semestre conta muito.");
      await J.fala("moeda", "Ah, e no fim do mês chega o extrato: o que entrou e o que saiu de dinheiro. Fique de olho.");
    } },
    { id: "caio_faculdade", gatilho: "entrar", sala: "faculdade", quando: e => e.fase === "faculdade", async cena(J) {
      await J.fala("caio", "{nome}?! Você também faz Economia? Que sorte a sua: está diante do futuro primeiro bilionário da turma.");
      await J.fala("caio", "Coloquei toda a minha mesada em PixelCoin. Vai subir mil por cento. Confia.");
      const r = await J.pergunta("caio", "Quer que eu te passe o link?", ["E se cair?", "Me conta mais!", "Prefiro nem saber"]);
      if (r === 0) await J.fala("caio", "Cair? Ha! Cripto só sobe. Quer dizer, quase sempre. Quer dizer... vamos mudar de assunto.");
      else if (r === 1) { await J.fala("caio", "É o futuro! Ninguém sabe exatamente o que é, e é isso que é genial."); await J.fala("", "Lá na frente da sala, o Prof. Moeda revira os olhos."); }
      else await J.fala("caio", "Tudo bem. Quando eu estiver de iate, te dou uma carona.");
      J.mudar({ "amizade.caio": 5 });
    } },
    { id: "cartao", quando: fase("faculdade", 1, 2, 0), async cena(J) {
      await J.fala("", "Plim! \"Banco Ponte: Parabéns, universitári[o|a|e]! Você tem um cartão de crédito pré-aprovado. Passe na agência.\"");
    } },
    { id: "festa_calouros", quando: fase("faculdade", 1, 3, 2), async cena(J) {
      const e = J.e;
      await J.fala("caio", "FESTA DOS CALOUROS na cantina! Hoje! A entrada custa R$ " + L.preco(e, 40) + ", mas a pizza é de graça!");
      const r = await J.pergunta("caio", "Vai, né? A prova é amanhã, mas... festa!", [{ t: "Vou!", sub: "gasta a noite · humor e contatos" }, { t: "Vou estudar pra prova", sub: "gasta a noite" }]);
      if (r === 0) {
        if (L.podeAcao(e, "festa").ok) J.flutuar(L.aplicarAcao(e, "festa").efeitos);
        else { await J.fala("caio", "Sem grana ou sem energia? Eu te coloco na lista VIP. Isto é, na minha lista."); J.mudar({ humor: 15, contatos: 2, energia: -10 }); }
        await J.ir("cantina", 5, 3, "cima");
        await J.fala("", "A cantina virou pista de dança. O Seu Zé está de DJ. Ninguém sabia desse talento.");
        let n = 0;
        const reacoes = ["Que delícia! Melhor pizza da sua vida.", "Ainda bom. Mas não tão incrível quanto o primeiro.", "Hmm. Pizza. Ok.", "Ai. Acho que você exagerou..."];
        while (n < 4) {
          const q = await J.pergunta("", n === 0 ? "Chegou a pizza!" : "Mais um pedaço?", n === 0 ? ["Pegar um pedaço", "Passo"] : ["Mais um!", "Chega"]);
          if (q !== 0) break;
          J.flutuar(L.rapida(e, "pizza").efeitos);
          await J.fala("", reacoes[n]);
          n++;
        }
        if (n >= 2 && !temConceito(e, "utilidade_marginal")) {
          await J.fala("moeda", "Pi-piu! (Sim, eu também vim à festa.) Repara: cada pedaço te deixou menos feliz que o anterior.");
          await J.conceito("utilidade_marginal");
        }
        J.anotar("Foi à festa dos calouros.");
        await J.curtiu("social", PERGUNTA_CAT.social);
      } else {
        const id = L.podeAcao(e, "estudar").ok ? "estudar" : "descansar";
        J.flutuar(L.aplicarAcao(e, id).efeitos);
        await J.fala("", id === "estudar" ? "Você estudou ouvindo o batidão da festa ao longe. Foco de monge." : "Sem energia nem para estudar, você dormiu. O batidão virou canção de ninar.");
      }
      await J.passarTempo();
    } },
    { id: "inflacao", gatilho: "entrar", sala: "cantina", quando: e => e.fase === "faculdade" && e.semestre >= 2 && !e.conceitos.includes("inflacao"), async cena(J) {
      const e = J.e;
      await J.fala("caio", "Seu Zé! O pastel não era R$ 12?");
      await J.fala("ze", "Era, menino. Mas a farinha subiu, o óleo subiu, o gás subiu... Agora é R$ " + L.preco(e, 12) + ". E olha que eu segurei o quanto pude.");
      await J.fala("caio", "Mas a minha mesada não subiu!");
      await J.fala("moeda", "Pi-piu! Quando quase tudo fica mais caro ao mesmo tempo, o mesmo dinheiro compra menos. Isso tem nome:");
      await J.conceito("inflacao");
      await J.fala("moeda", "No jogo os preços sobem um pouquinho todo mês. Repare no lanche, no mercado e na loja de móveis.");
    } },
    { id: "aviso_mural", quando: fase("faculdade", 2, 2, 0), async cena(J) {
      await J.fala("", "Plim! Grupo da turma: \"Gente, saiu vaga de iniciação científica e de empresa júnior no mural da faculdade!\"");
    } },
    { id: "curso_guru", quando: fase("faculdade", 2, 3, 1), async cena(J) {
      const e = J.e;
      await J.fala("caio", "{nome}! Comprei o curso \"Fique Rico com Day Trade em 7 Dias\", do Guru Lambo. Só R$ 60! Compra também, a gente estuda junto!");
      await J.fala("guru", "Você também pode ter uma Lambo! Só precisa de disciplina, mentalidade e R$ 60.");
      const r = await J.pergunta("caio", "E aí, vai?", [{ t: "Compro!", sub: "R$ 60" }, "Tô fora"]);
      if (r === 0 && e.dinheiro >= 60) { J.mudar({ dinheiro: -60 }); e.flags.cursoGuru = true; await J.fala("caio", "Isso! Ano que vem a gente vai de Lambo pra faculdade."); J.anotar("Comprou o curso do Guru Lambo."); }
      else if (r === 0) await J.fala("caio", "Sem grana? Tudo bem, eu te conto tudo depois.");
      else await J.fala("caio", "Você vai se arrepender quando eu estiver rico!");
    } },
    { id: "custo_afundado", quando: fase("faculdade", 3, 1, 1), async cena(J) {
      const e = J.e;
      if (e.flags.cursoGuru) {
        await J.fala("", "O curso do Guru Lambo é... péssimo. É só ele mostrando a garagem dele. Ainda faltam 5 aulas de 3 horas.");
        const r = await J.pergunta("", "E agora?", [{ t: "Já paguei, vou até o fim", sub: "gasta a tarde · humor −10" }, "Largar. O dinheiro já foi."]);
        if (r === 0) { await J.fala("", "Você assistiu a mais três horas de garagem. Aprendeu que a Lambo é amarela."); J.mudar({ humor: -10, energia: -10 }); }
        else await J.fala("", "Você fechou o curso e foi viver a vida. Os R$ 60 tinham ido de qualquer jeito.");
        await J.fala("moeda", "Pi-piu! Os R$ 60 já foram e não voltam, faça você o que fizer. A única pergunta que importa: as próximas horas valem a pena?");
        await J.conceito("custo_afundado");
        if (r === 0) await J.passarTempo();
      } else {
        await J.fala("caio", "Lembra do curso do Guru? É horrível. Mas vou até o fim: paguei R$ 60, não posso desperdiçar!");
        const r = await J.pergunta("caio", "Você não acha?", ["Larga, Caio. O dinheiro já foi.", "Vai até o fim, ué"]);
        if (r === 0) { await J.fala("caio", "...Faz sentido. Vou largar e ir pra praça."); J.mudar({ "amizade.caio": 5 }); }
        else await J.fala("caio", "Isso! Só mais 15 horas de garagem do Guru.");
        await J.fala("moeda", "Pi-piu! O dinheiro do curso já foi e não volta, faça o Caio o que fizer. A pergunta certa é: as próximas horas valem a pena?");
        await J.conceito("custo_afundado");
      }
    } },
    { id: "copom", quando: fase("faculdade", 3, 2, 0), async cena(J) {
      const e = J.e;
      await J.fala("", "Plim! Notícia no celular: \"Copom eleva a Selic de 12% para 14,25% ao ano para conter a inflação.\"");
      await J.fala("caio", "O que é Copom? Um tipo de Pokémon?");
      await J.fala("moeda", "Pi-piu! O Copom é o comitê do Banco Central que decide a Selic, a taxa básica de juros do país.");
      await J.fala("moeda", "Selic mais alta deixa o crédito mais caro: as pessoas compram menos e a inflação desacelera. E guardar dinheiro passa a render mais.");
      e.selic = 14.25;
      await J.conceito("selic");
      if (e.investido > 0) await J.fala("moeda", "Boa notícia para você: seu investimento vai render mais.");
      else if (e.divida > 0) await J.fala("moeda", "E a sua dívida? Bem... juros altos não são amigos de quem deve.");
      else await J.fala("moeda", "Se sobrar dinheiro, o Banco Ponte tem investimento. Agora rende mais.");
      J.anotar("O Copom subiu a Selic para 14,25%.");
    } },
    { id: "externalidade", quando: fase("faculdade", 3, 2, 2), async cena(J) {
      const e = J.e;
      if (e.moradia === "republica") {
        await J.fala("", "TUM-PÁ-TUM-TUM-PÁ! São 2h da manhã e a Duda decidiu ensaiar bateria.");
        J.mudar({ humor: -8 });
        const r = await J.pergunta("", "O que você faz?", ["Conversar com a Duda", { t: "Comprar protetor de ouvido", sub: "R$ 20" }, "Reclamar no grupo da república"]);
        if (r === 0) { await J.fala("duda", "Nossa, nem pensei que te atrapalhava! Combinado: bateria só até as 22h. E te dou um ingresso do meu show."); J.mudar({ "amizade.duda": 10, humor: 5 }); }
        else if (r === 1) { if (e.dinheiro >= 20) J.mudar({ dinheiro: -20 }); await J.fala("", "Silêncio abençoado. Mas a Duda continua sem saber que te atrapalha."); }
        else { await J.fala("duda", "Precisava expor no grupo? Tá, eu paro."); J.mudar({ "amizade.duda": -10 }); }
        await J.fala("moeda", "Pi-piu! A Duda decidiu tocar, mas quem perdeu o sono foi você. Quando a escolha de alguém afeta quem não participou dela, chamamos de:");
      } else {
        await J.fala("", "BRRRRRR! O vizinho resolveu reformar a casa. À noite. Em plena semana de trabalhos.");
        J.mudar({ humor: -8 });
        const r = await J.pergunta("", "O que você faz?", ["Conversar com o vizinho", { t: "Comprar protetor de ouvido", sub: "R$ 20" }, "Reclamar com a família"]);
        if (r === 0) await J.fala("", "O vizinho pediu desculpas e mudou o horário da obra. E ainda prometeu arrumar a calçada da rua toda.");
        else if (r === 1) { if (e.dinheiro >= 20) J.mudar({ dinheiro: -20 }); await J.fala("", "Silêncio abençoado. Mas o vizinho nem sabe que atrapalha."); }
        else await J.fala("mae", "Eu também tô sofrendo, viu? Amanhã a gente leva um bolo e conversa com ele.");
        await J.fala("moeda", "Pi-piu! O vizinho decidiu reformar, mas quem perdeu o sono foi você. Quando a escolha de alguém afeta quem não participou dela, chamamos de:");
      }
      await J.conceito("externalidade");
      await J.fala("moeda", "Tem externalidade boa também: uma calçada nova, uma vacina, o jardim bonito do vizinho.");
    } },
    { id: "pixelcoin", quando: fase("faculdade", 3, 3, 0), async cena(J) {
      await J.fala("caio", "A PixelCoin caiu 90%. Eu tô bem. Tô ótimo. Vou só deitar um pouco no chão da faculdade.");
      await J.fala("moeda", "Pi-piu! Quanto maior a promessa de ganho rápido, maior costuma ser o risco. Guarde isso para a vida.");
    } },
    { id: "ultimo_semestre", quando: fase("faculdade", 4, 1, 0), async cena(J) {
      const e = J.e;
      await J.fala("moeda", "Pi-piu! Último semestre! No fim dele tem a Feira de Estágios.");
      await J.fala("moeda", "As empresas olham conhecimento (quanto você estudou), contatos (quem te conhece) e reputação (notas e trabalhos bem-feitos).");
      await J.fala("moeda", "Você tem " + Math.round(e.conhecimento) + " de conhecimento, " + Math.round(e.contatos) + " de contatos e " + Math.round(e.reputacao) + " de reputação.");
      await J.fala("moeda", "O Banco Ponte pede muito conhecimento ou reputação. A Consultoria Lupa gosta de contatos ou de quem fez empresa júnior. O Instituto Farol valoriza quem estudou ou pesquisou.");
    } },
    { id: "estagio_inicio", quando: fase("estagio", null, 1, 0), async cena(J) {
      const emp = EMPRESAS[J.e.estagio];
      await J.fala("", "Primeiro dia de estágio no " + emp.nome + "! Crachá no pescoço e coração na boca.");
      await J.fala("", "O escritório fica na Torre Empresarial, o prédio cinza no fim da rua. Sua mesa te espera.");
    } },
    { id: "estagio_chegada", gatilho: "entrar", sala: "escritorio", quando: e => e.fase === "estagio", async cena(J) {
      const e = J.e, id = e.estagio;
      if (id === "banco") { await J.fala("chefe", "Bem-vind[o|a|e] à mesa de análise do Banco Ponte. Aqui a gente acompanha juros, câmbio e preços o dia inteiro."); await J.fala("chefe", "O ritmo é rápido. Quando o mercado mexe, a gente mexe junto."); }
      else if (id === "consultoria") { await J.fala("chefe", "Bem-vind[o|a|e] à Consultoria Lupa! A gente ajuda empresas a resolver problemas: custos, preços, expansão."); await J.fala("chefe", "Cada mês é um cliente novo. Muita planilha e muita apresentação."); }
      else { await J.fala("chefe", "Bem-vind[o|a|e] ao Instituto Farol! A gente pesquisa a economia do país: preços, emprego, renda."); await J.fala("chefe", "O ritmo é mais calmo, mas somos exigentes com os dados."); }
      await J.fala("chefe", "Sua bolsa é de " + L.reais(L.SALARIO[id]) + " por mês. Sua mesa é uma das que têm computador. Mãos à obra! Trabalho é de manhã e à tarde.");
      await J.fala("ana", "Oi! Sou a Ana, estagiária também. Qualquer coisa, me chama. E não toma mais de dois cafés por mês, sério.");
      J.mudar({ "amizade.chefe": 10 });
    } },
    { id: "pedido_urgente", quando: fase("estagio", null, 2, 2), async cena(J) {
      const e = J.e;
      await J.fala("", "Plim! Mensagem da Dra. Rosa às 19h.");
      await J.fala("chefe", "Preciso do relatório completo amanhã às 8h. Sei que é em cima da hora. Consegue?");
      const r = await J.pergunta("chefe", "E então?", [{ t: "Faço hoje à noite", sub: "hora extra · energia −28 · humor −10 · reputação" }, { t: "Hoje não dá, faço amanhã cedo", sub: "descansa · reputação −1" }]);
      if (r === 0) {
        if (L.podeAcao(e, "hora_extra").ok) { J.flutuar(L.aplicarAcao(e, "hora_extra").efeitos); await J.fala("", "Você varou a noite com café e planilha. O relatório ficou pronto às 7h58."); await J.fala("chefe", "Ficou ótimo. Obrigada!"); }
        else { await J.fala("", "Você tentou, mas dormiu em cima do teclado. O relatório ficou \"asdfghjkl\"."); J.mudar({ reputacao: -1 }); }
      } else {
        await J.fala("chefe", "Tudo bem. Mas da próxima vez me avise antes, ok?");
        J.mudar({ reputacao: -1 });
        J.flutuar(L.aplicarAcao(e, "descansar").efeitos);
      }
      await J.curtiu("pressao", PERGUNTA_CAT.pressao);
      await J.passarTempo();
    } }
  ];

  /* ================= aulas ================= */
  const AULAS_ESPECIAIS = [
    { id: "oferta", semestre: 1, convite: "Hoje é a minha primeira aula: oferta e demanda. Vai assistir?", async cena(J) {
      await J.fala("moeda", "Bem-vindos à Microeconomia! Pergunta: por que o guarda-chuva fica mais caro quando chove?");
      await J.fala("moeda", "Porque muita gente quer comprar (a demanda) e a quantidade à venda (a oferta) não muda de uma hora para outra.");
      await J.fala("moeda", "Quanto mais caro, menos gente quer comprar e mais gente quer vender. Em algum preço, as duas quantidades se encontram: o equilíbrio.");
      await J.fala("moeda", "Chega de teoria. Mão na massa!");
      const pts = await J.micro("curva", { rodadas: [0, 1, 2], contexto: "Primeira vez? Relaxa: é só achar onde as linhas se cruzam." });
      await J.fala("moeda", pts >= 65 ? "Excelente! Você já pensa como economista." : "Nada mal para a primeira vez. Com o tempo fica natural.");
      await J.conceito("oferta_demanda");
      J.mudar({ reputacao: 1 });
      await J.curtiu("analise", PERGUNTA_CAT.analise);
    } },
    { id: "pib", semestre: 2, convite: "Hoje começa Macroeconomia: o PIB! Vai assistir?", async cena(J) {
      await J.fala("moeda", "O PIB, Produto Interno Bruto, é a soma de tudo o que um país produz de bens e serviços finais num período. O termômetro da economia.");
      await J.fala("caio", "Professor, Pixel & PIB não é nome de joguinho?");
      await J.fala("moeda", "Nunca ouvi falar. Silêncio, Caio.");
      await J.fala("moeda", "Quiz relâmpago: isso entra no PIB?");
      const itens = [["O pastel vendido na cantina", 0, "Entra: é um produto final que alguém produziu e vendeu."], ["A mesada que a família te dá", 1, "Não entra: é só dinheiro mudando de mão. Nada foi produzido."], ["Um notebook novo fabricado no Brasil", 0, "Entra: é um bem final produzido aqui dentro."]];
      let ac = 0;
      for (const [item, certo, expl] of itens) {
        const r = await J.pergunta("moeda", item + "?", ["Entra no PIB", "Não entra"]);
        if (r === certo) { ac++; J.som("moeda"); } else J.som("erro");
        await J.fala("moeda", (r === certo ? "Isso! " : "Quase. ") + expl);
      }
      await J.conceito("pib");
      if (ac === 3) J.mudar({ reputacao: 1 });
      await J.curtiu("teoria", "Isso é pra mim? Teoria e os grandes números da economia:");
    } },
    { id: "planilha", semestre: 3, convite: "Hoje: estatística aplicada. Ou, como eu chamo, a arte da planilha. Vai assistir?", async cena(J) {
      await J.fala("moeda", "Economista que se preze vive de planilha. Orçamentos, preços, previsões: tudo começa com contas bem-feitas.");
      const pts = await J.micro("planilha", { contexto: "Treino de aula: sem pressão. Quer dizer, com um pouquinho." });
      await J.fala("moeda", pts >= 65 ? "Rápid[o|a|e] e precis[o|a|e]! O mercado de trabalho adora isso." : "Contas rápidas são treino. Quanto mais você faz, mais fácil fica.");
      J.mudar({ reputacao: 1 });
      await J.curtiu("planilha", PERGUNTA_CAT.planilha);
    } },
    { id: "apresentacao", semestre: 4, convite: "Hoje é dia de apresentar os trabalhos em grupo. Seu grupo é o próximo! Vai?", async cena(J) {
      await J.fala("caio", "Eu fiz os slides! São 47. Todos com transição de estrelinha.");
      await J.fala("moeda", "Lembrem: a melhor resposta é a mais clara, não a mais difícil.");
      await J.micro("apresentacao", { contexto: "A turma faz o papel da diretoria. O Caio cuida das estrelinhas." });
      J.mudar({ reputacao: 1, contatos: 1 });
      await J.curtiu("comunicacao", PERGUNTA_CAT.comunicacao);
    } }
  ];
  const TEMAS = {
    1: ["elasticidade-preço", "custos de produção", "concorrência perfeita", "monopólio"],
    2: ["inflação e o IPCA", "desemprego", "contas nacionais", "política fiscal"],
    3: ["juros e Banco Central", "câmbio", "estatística", "comércio internacional"],
    4: ["história econômica do Brasil", "setor público", "finanças", "desenvolvimento econômico"]
  };
  const FRASES_AULA = ["O Prof. Moeda desenhou um gráfico tão bonito que a turma aplaudiu.", "Você anotou tudo. Bom, quase tudo: tem um desenho de pastel na margem.", "Alguém perguntou se vai cair na prova. O professor piscou devagar.", "O Caio cochilou e acordou gritando \"COMPRA!\".", "Você entendeu de primeira e sentiu um quentinho no coração."];
  async function aula(J) {
    const e = J.e;
    if (e.fase !== "faculdade") { await J.fala("moeda", e.fase === "prologo" ? "Pi-piu!" : "As aulas acabaram, mas eu continuo por aqui. Precisa de conselho? Fale comigo."); return; }
    if (e.periodo === 2) { await J.fala("moeda", "À noite não tem aula. Vá descansar, ou viver um pouco. Pi-piu!"); return; }
    const esp = AULAS_ESPECIAIS.find(a => a.semestre === e.semestre && !e.flags["aula:" + a.id]);
    if (esp) {
      const p = L.podeAcao(e, "aula");
      if (!p.ok) { J.som("erro"); await J.fala("moeda", p.motivo); return; }
      const r = await J.pergunta("moeda", esp.convite, [{ t: "Assistir", sub: "gasta a " + per(e) + " · energia −16" }, "Agora não"]);
      if (r !== 0) return;
      e.flags["aula:" + esp.id] = true;
      await esp.cena(J);
      J.flutuar(L.aplicarAcao(e, "aula").efeitos);
      await J.passarTempo();
      return;
    }
    const tema = sorteio(e, TEMAS[e.semestre] || TEMAS[1]);
    await J.acao("aula", { quem: "moeda", pergunta: "Hoje: " + tema + ". Vai assistir?", texto: sorteio(e, FRASES_AULA), depois: async () => { if ((e.contagem.aula || 0) % 3 === 2) await J.curtiu("teoria", PERGUNTA_CAT.teoria); } });
  }

  /* ================= interações ================= */
  const NOTICIAS = {
    prologo: ["Vestibular: procura por Economia cresce pelo segundo ano seguido.", "Preço do tomate dispara depois das chuvas. Feira vira artigo de luxo.", "Pesquisa: 7 em cada 10 adolescentes não sabem explicar o que são juros. Os outros 3 preferem não pensar nisso."],
    faculdade: ["Inflação do mês fica em 0,4%, puxada pelos alimentos.", "PixelCoin sobe 300%. Especialistas: \"ninguém sabe por quê\".", "Desemprego cai pelo terceiro mês seguido.", "Cantinas universitárias reajustam preços. Estudantes protestam com cartazes de pastel."],
    estagio: ["Copom mantém a Selic. O mercado já esperava.", "PIB cresce 0,8% no trimestre, acima do esperado.", "Dólar sobe e encarece eletrônicos importados.", "Economistas recém-formados encontram vagas em bancos, consultorias, governo e empresas."]
  };
  const FALAS_CAIO = {
    prologo: ["Bora pra praia depois do vestibular? Ou pra praça. A praça é mais barata.", "Eu vou fazer Economia pra ficar rico. Ou Administração. Ou virar streamer. Tô decidindo."],
    faculdade: ["Sabia que dá pra ficar rico vendendo curso de como ficar rico? Pensando nisso.", "Minha avó pergunta se Economia é pra trabalhar em banco. Eu digo que é pra ser bilionário.", "Professor Moeda é gente boa, mas a prova dele é cruel.", "Tô pensando em fazer iniciação científica. Pesquisar o preço do pastel. Pelo pastel."],
    estagio: ["Eu também tô estagiando! Numa startup de cripto. Pagam em PixelCoin. Tô preocupado.", "Você de crachá! Que orgulho. Paga um pastel?"]
  };
  const FALAS_ANA = ["Eu fiz Economia querendo ir para o Banco Central. Estudo para o concurso nas horas vagas.", "Minha irmã trabalha no mercado financeiro: ganha bem, mas acorda às 6h para ver a bolsa da Ásia.", "Tenho um amigo pesquisador. Passa semanas limpando uma base de dados para escrever um artigo. E ama!", "Consultoria é legal pra quem gosta de variedade: cada mês um problema diferente.", "Economista também trabalha em empresa, ONG, governo, jornal... tem muito mais caminho do que parece."];
  const FALAS_DUDA = ["A música e a economia têm uma coisa em comum: ritmo. E falta de dinheiro.", "Se precisar de silêncio pra estudar, me avisa. Eu toco mais baixinho. Ou tento.", "Fiz as contas da república: a gente gasta mais com café do que com luz."];
  const FALAS_MAE = ["Estuda, mas come direito, viu?", "Tô orgulhosa de você. Mesmo sem saber direito o que economista faz.", "Lembra de beber água. Economista desidratado não pensa."];

  async function interagir(J, alvo) {
    const e = J.e;
    if (alvo.npc) return conversar(J, alvo.npc);
    switch (alvo.obj) {
      case "cama": return J.acao("descansar", { pergunta: e.periodo === 2 ? "Dormir cedo hoje?" : "Tirar um cochilo?", texto: "Zzz... Você acorda com outra cara." });
      case "escrivaninha": return J.acao("estudar", { pergunta: e.fase === "prologo" ? "Estudar para o vestibular?" : "Estudar na escrivaninha?", texto: sorteio(e, ["Você estudou firme. A cabeça até esquentou.", "Resumo feito, marca-texto gasto.", "Você aprendeu uma coisa nova e contou para a planta. Ou para a parede."]) });
      case "computador": {
        const r = await J.pergunta("", "O computador liga com um zumbido. O que vai fazer?", ["Loja Lar (móveis)", "Ler notícias", "Desligar"]);
        if (r === 0) await J.abrirLoja();
        else if (r === 1) await J.fala("", "Manchete: \"" + sorteio(e, NOTICIAS[e.fase] || NOTICIAS.estagio) + "\"");
        return;
      }
      case "geladeira": {
        if (e.moradia === "republica" && e.fase !== "prologo" && !e.flags.prateleira) { e.flags.prateleira = true; await J.fala("", "A prateleira da Duda tem uma etiqueta: \"NÃO MEXA. É SÉRIO.\" Você respeita."); }
        const r = L.rapida(e, "comer");
        J.flutuar(r.efeitos);
        await J.fala("", ["Um sanduíche caprichado. Energia!", "Mais um lanchinho...", "Você abre a geladeira só para olhar.", "Você já comeu demais este mês. A geladeira te julga."][Math.min(3, r.vez - 1)]);
        return utilidadeMarginal(J, r.vez);
      }
      case "tv": return J.fala("", "Uma TV velha. Com um videogame, ficaria perfeita. (Loja Lar, no computador.)");
      case "videogame": return J.acao("videogame", { pergunta: "Jogar videogame?", texto: "Você zerou uma fase difícil. Sensação de vitória!" });
      case "sofa": return J.acao("descansar", { pergunta: "Esparramar no sofá?", texto: "Você afundou no sofá. Paz." });
      case "estante": return J.fala("", "Seus livros. Você pega um de economia comportamental e lê umas páginas sem querer.");
      case "planta": return J.fala("", "Sua planta. Ela parece feliz. Você também.");
      case "poster": return J.fala("", "Seu pôster. Deixa o quarto com a sua cara.");
      case "quadro": case "carteira": return aula(J);
      case "biblioteca": return J.acao("biblioteca", { pergunta: "Estudar na biblioteca?", texto: sorteio(e, ["Silêncio, livros e foco. Rendeu!", "Você achou um livro de 1970 sobre inflação. Parece notícia de hoje."]) });
      case "mural": return mural(J);
      case "balcao": return balcao(J);
      case "cardapio": return J.fala("", "Cardápio: pastel " + L.reais(L.preco(e, 12)) + " · café " + L.reais(L.preco(e, 6)) + " · pizza só em festa.");
      case "festa":
        if (e.periodo !== 2) return J.fala("", "A caixa de som está desligada. A festa só começa à noite.");
        return J.acao("festa", { pergunta: "Curtir a festa na cantina?", texto: sorteio(e, ["O Seu Zé soltou um hit dos anos 80 e a cantina inteira cantou junto.", "Você conheceu gente de Direito, Engenharia e um cara que diz ser de \"Vida\"."]), depois: () => J.curtiu("social", PERGUNTA_CAT.social) });
      case "mesa": return J.fala("", "Uma mesa grudenta de refrigerante. Clássico.");
      case "plantinha": return J.fala("", "Uma planta de plástico. Não precisa regar, mas também não te ama.");
      case "praca": return J.acao("praca", { pergunta: "Sentar na praça e ver o movimento?", texto: sorteio(e, ["Pombos, sol e um pipoqueiro. A vida é boa.", "Você reparou que o preço da pipoca subiu. Olhar de economista!", "Um senhor jogando dominó te ensinou a blefar."]) });
      case "balcao_banco": return banco(J);
      case "quadro_branco": return J.fala("", "Um gráfico com uma seta para cima e a palavra \"META\" sublinhada três vezes.");
      case "cafe": {
        const r = L.rapida(e, "cafe");
        if (!r.ok) { J.som("erro"); return J.fala("", r.motivo); }
        J.flutuar(r.efeitos);
        await J.fala("", ["Café quentinho. Os olhos abrem.", "Segundo café. Ainda ajuda.", "Terceiro café. Você está vibrando levemente.", "Quarto café. Você ouve cores."][Math.min(3, r.vez - 1)]);
        return utilidadeMarginal(J, r.vez);
      }
      case "mesa_trabalho": return trabalho(J);
    }
  }

  async function mural(J) {
    const e = J.e;
    if (e.fase !== "faculdade") return J.fala("", "Mural de avisos: festas, quartos para dividir e alguém vendendo uma calculadora \"quase nova\".");
    if (e.flags.ic) return J.acao("ic", { pergunta: "Trabalhar na pesquisa do Prof. Moeda?", texto: "Você mergulhou nos dados do pastel brasileiro.", depois: () => trabalhoMicro(J, "caca", "Pesquisa: o preço do pastel em 30 cantinas do país.") });
    if (e.flags.ej) return J.acao("ej", { pergunta: "Trabalhar no projeto da empresa júnior?", texto: "Reunião com cliente, café e post-its.", depois: () => trabalhoMicro(J, (e.contagem.ej || 0) % 2 ? "apresentacao" : "planilha", "Cliente da Econ Jr.: a cantina do Seu Zé quer saber se compensa abrir aos sábados.") });
    if (e.semestre < 2 || (e.semestre === 2 && e.mes < 2)) return J.fala("", "Mural de avisos: festas, quartos para dividir e alguém vendendo uma calculadora \"quase nova\".");
    await J.fala("", "Dois cartazes novos no mural:");
    await J.fala("", "INICIAÇÃO CIENTÍFICA com o Prof. Moeda: \"Quanto custa um pastel no Brasil?\" Bolsa de R$ 700 por mês. Pesquisa com dados.");
    await J.fala("", "EMPRESA JÚNIOR Econ Jr.: consultoria para pequenos negócios do bairro. Sem salário, mas com experiência e muitos contatos.");
    const r = await J.pergunta("", "Dá para entrar em um só (o tempo é escasso!). E aí?", [{ t: "Iniciação científica", sub: "bolsa R$ 700/mês · pesquisa" }, { t: "Empresa júnior", sub: "contatos · apresentações" }, "Nenhum, por enquanto"]);
    if (r === 2) return J.fala("", "Você deixou para depois. Os cartazes continuam lá.");
    if (r === 0) { e.flags.ic = true; await J.fala("moeda", "Pi-piu! Bem-vind[o|a|e] ao meu grupo de pesquisa! Volte ao mural de manhã ou à tarde para trabalhar na pesquisa."); J.anotar("Entrou na iniciação científica."); }
    else { e.flags.ej = true; await J.fala("", "Você entrou na Econ Jr.! Primeiro cliente: a cantina do Seu Zé. Volte ao mural para trabalhar nos projetos."); J.anotar("Entrou na empresa júnior."); }
    if (!temConceito(e, "incentivos")) {
      await J.fala("moeda", r === 0 ? "Repara: a bolsa de R$ 700 pesou na escolha, não pesou? As pessoas reagem a recompensas. Isso tem nome:" : "Repara: sem salário, a Econ Jr. atrai gente oferecendo outra coisa: experiência e contatos. Isso tem nome:");
      await J.conceito("incentivos");
    }
  }

  async function balcao(J) {
    const e = J.e, p = L.preco(e, 12);
    const r = await J.pergunta("ze", e.periodo === 2 ? "Boa noite! A festa é ali na caixa de som. Vai um lanche antes?" : "O que vai ser hoje?", [{ t: "Pastel", sub: L.reais(p) + " · energia" }, "Só olhando o cardápio"]);
    if (r !== 0) return J.fala("ze", "Fica à vontade. Olhar é de graça. Por enquanto.");
    const q = L.rapida(e, "lanche");
    if (!q.ok) { J.som("erro"); return J.fala("ze", "Hmm, faltou dinheiro. Volta quando der, viu?"); }
    J.som("moeda"); J.flutuar(q.efeitos);
    await J.fala("ze", ["Saindo um pastel quentinho!", "Mais um? Tá com fome, hein.", "Terceiro pastel... tudo bem aí?", "Vou começar a cobrar mensalidade."][Math.min(3, q.vez - 1)]);
    return utilidadeMarginal(J, q.vez);
  }

  async function banco(J) {
    const e = J.e;
    if (!e.cartao.tem && e.fase !== "prologo" && e.flags["ev:cartao"] && !e.flags.cartaoRecusado) {
      await J.fala("gerente", "Olá! Sou a Lúcia. Tenho um cartão de crédito para você: limite de " + L.reais(e.fase === "estagio" ? 2000 : 800) + ".");
      await J.fala("gerente", "Funciona assim: você compra agora e paga tudo de uma vez no fim do mês, na fatura. Dá para parcelar também.");
      await J.fala("gerente", "Se não der para pagar a fatura, o que faltar vira dívida no rotativo: juros de cerca de 12% ao mês. Não recomendo.");
      const r = await J.pergunta("gerente", "Quer o cartão?", ["Quero", "Não, obrigad[o|a|e]"]);
      if (r === 0) { L.abrirCartao(e); J.som("moeda"); J.anotar("Fez o primeiro cartão de crédito."); await J.fala("gerente", "Prontinho! Use com sabedoria. Ou pelo menos com moderação."); }
      else { e.flags.cartaoRecusado = true; await J.fala("gerente", "Tudo bem. Se mudar de ideia, é só pedir aqui no balcão."); }
      return;
    }
    if (e.fase === "prologo") await J.fala("gerente", "Olá, jovem! Cartão de crédito, só quando você estiver na faculdade. Mas guardar dinheiro rendendo, isso dá.");
    if (!e.cartao.tem && e.flags.cartaoRecusado) {
      const r = await J.pergunta("gerente", "Mudou de ideia sobre o cartão?", ["Quero o cartão agora", "Não, outra coisa"]);
      if (r === 0) { delete e.flags.cartaoRecusado; L.abrirCartao(e); J.som("moeda"); await J.fala("gerente", "Feito! Limite de " + L.reais(e.cartao.limite) + "."); return; }
    }
    return J.abrirBanco();
  }

  async function trabalho(J) {
    const e = J.e;
    if (e.fase === "fim") return J.fala("", "O estágio acabou. Sua mesa agora tem um post-it: \"Volte no Capítulo 2!\"");
    if (e.fase !== "estagio") return J.fala("", "Uma mesa vazia com um computador. Um dia, quem sabe?");
    const emp = EMPRESAS[e.estagio], k = (e.contagem.trabalhar || 0) % 2;
    return J.acao("trabalhar", { pergunta: "Trabalhar? Hoje: " + emp.tarefas[k] + ".", texto: "Mãos à obra!", depois: () => trabalhoMicro(J, emp.micros[k], "Tarefa: " + emp.tarefas[k] + ".") });
  }

  async function conversar(J, id) {
    const e = J.e;
    if (id === "mae") {
      const chave = "mae:" + e.mesesJogados;
      if (e.dinheiro < 40 && !e.flags[chave]) { e.flags[chave] = true; await J.fala("mae", "Tá apertad[o|a|e] de grana? Toma R$ 20. Não acostuma, hein?"); J.mudar({ dinheiro: 20, "amizade.mae": 2 }); return; }
      return J.fala("mae", sorteio(e, FALAS_MAE));
    }
    if (id === "duda") return J.fala("duda", sorteio(e, FALAS_DUDA));
    if (id === "caio") return J.fala("caio", sorteio(e, FALAS_CAIO[e.fase] || FALAS_CAIO.estagio));
    if (id === "ze") return balcao(J);
    if (id === "gerente") return banco(J);
    if (id === "ana") { const n = (e.flags.ana || 0); e.flags.ana = n + 1; return J.fala("ana", FALAS_ANA[n % FALAS_ANA.length]); }
    if (id === "chefe") {
      if (e.fase === "estagio") return J.fala("chefe", sorteio(e, ["Lembre: um bom número com uma explicação clara vale mais que dez números soltos.", "Trabalho é de manhã e à tarde. À noite, descanse. Ou não, se eu mandar mensagem.", "Sua reputação aqui se constrói tarefa por tarefa."]));
      return J.fala("chefe", e.fase === "fim" ? "Foi bom trabalhar com você. Até o próximo capítulo!" : "Posso ajudar? Ah, você não trabalha aqui... ainda.");
    }
    if (id === "moeda") {
      if (e.fase === "faculdade") return aula(J);
      const dicas = ["Se a dívida aparecer, pague antes de investir: 12% ao mês de juros ganha de qualquer investimento.", "Repare no que você curte fazer no estágio. É a melhor pista sobre a sua carreira.", "Conselho de coruja: economia é sobre escolhas. A sua vida também."];
      return J.fala("moeda", sorteio(e, dicas));
    }
  }

  /* ================= portas e fim do mês ================= */
  function podeEntrar(e, sala) {
    if (sala === "faculdade" && e.fase === "prologo") return { ok: false, quem: "", msg: "Universidade Federal. Por enquanto, só dá para olhar a fachada e sonhar. Primeiro, o vestibular!" };
    if (sala === "escritorio" && e.fase !== "estagio" && e.fase !== "fim") return { ok: false, quem: "", msg: "Torre Empresarial. O segurança te olha: \"Só com crachá.\" Quem sabe um dia, com um estágio?" };
    return { ok: true };
  }
  async function aoEntrar() { }

  async function aposFechamento(J, ext) {
    const e = J.e;
    if (e.fase === "faculdade" && !temConceito(e, "orcamento")) {
      await J.fala("moeda", "Pi-piu! Esse extrato é o seu orçamento: o que entrou (receitas) menos o que saiu (despesas). Agora você tem contas de verdade.");
      await J.conceito("orcamento");
      await J.fala("moeda", "Se sobrar, ótimo: dá para guardar no banco. Se faltar, a diferença vira dívida. E dívida cobra juros.");
    }
    if ((ext.virouDivida > 0 || ext.divida > 0) && !temConceito(e, "juros_compostos")) {
      await J.fala("moeda", "Pi-piu! Faltou dinheiro e você entrou no vermelho. A dívida cobra 12% ao mês, e no mês seguinte os juros incidem sobre os juros.");
      await J.conceito("juros_compostos");
      await J.fala("moeda", "Para sair: gaste menos, ganhe mais, ou pague a dívida no Banco Ponte assim que der.");
    } else if (ext.virouDivida > 0 && !e.flags["alertaDivida:" + e.mesesJogados]) {
      e.flags["alertaDivida:" + e.mesesJogados] = true;
      await J.fala("moeda", "Pi-piu! Faltou dinheiro de novo. Repare nos gastos do extrato: dá para cortar algum?");
    }
    if (e.fase === "estagio" && !e.flags.salario1) {
      e.flags.salario1 = true;
      await J.fala("moeda", "Pi-piu! Primeiro salário! Lembre do orçamento: se sobrar, investir no Banco Ponte faz o dinheiro trabalhar por você.");
    }
  }

  raiz.Roteiro = { NOMES, VISUAIS, TRACOS, TRACOS_DESC, EMPRESAS, EVENTOS, AULAS_ESPECIAIS, etapa, interagir, podeEntrar, aoEntrar, aposFechamento };
})(typeof window !== "undefined" ? window : this);
