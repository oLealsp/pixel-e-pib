/* Segurança dos dados do Pixel & PIB (adaptado do ATLAS): nada do que a pessoa anotou pode se perder.
   - Cópia automática por dia: na primeira vez que o app abre num dia, guarda o estado como ele estava
     (antes das mudanças do dia). Ficam as cópias dos últimos 3 dias, no próprio aparelho.
   - Antes de restaurar uma cópia ou importar um arquivo, o estado atual vira uma cópia "antes de …", para dar para voltar.
   - Pede ao navegador armazenamento persistente (ele não apaga os dados para liberar espaço).
   Funciona no navegador (window.PixelSeguranca) e no Node (require), para os testes. */
(function (raiz) {
  "use strict";
  const MAX_DIAS = 3, MAX_EXTRA = 2;
  const ls = () => (typeof localStorage !== "undefined" ? localStorage : null);
  const pad = n => (n < 10 ? "0" : "") + n;
  const hojeIso = (d = new Date()) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const vazio = e => !e || typeof e !== "object" || !Object.keys(e).length;

  const G = {
    /* lista de cópias de um app: [{dia, rotulo, em, dados}], a mais nova primeiro */
    copias(chave) {
      try { const a = JSON.parse(ls().getItem(chave + ":copias") || "[]"); return Array.isArray(a) ? a.filter(c => c && c.dados && c.dia) : []; } catch (e) { return []; }
    },
    gravar(chave, lista) {
      let l = lista.slice();
      for (;;) {   // se não couber no aparelho, descarta a mais antiga e tenta de novo
        try { ls().setItem(chave + ":copias", JSON.stringify(l)); return true; } catch (e) { if (l.length <= 1) return false; l = l.slice(0, -1); }
      }
    },
    /* cópia do dia: só uma por dia, a primeira (o estado antes das mudanças do dia). Estado vazio não vira cópia. */
    copiaDoDia(chave, estado, hoje) {
      hoje = hoje || hojeIso();
      if (vazio(estado)) return false;
      const l = G.copias(chave);
      if (l.some(c => c.dia === hoje && !c.rotulo)) return false;
      const dias = l.filter(c => !c.rotulo), extras = l.filter(c => c.rotulo);
      const nova = { dia: hoje, rotulo: "", em: Date.now(), dados: JSON.parse(JSON.stringify(estado)) };
      return G.gravar(chave, [nova].concat(dias).slice(0, MAX_DIAS).concat(extras.slice(0, MAX_EXTRA)));
    },
    /* cópia antes de uma ação que substitui tudo (restaurar, importar, apagar) */
    copiaAntes(chave, estado, rotulo, hoje) {
      if (vazio(estado)) return false;
      const l = G.copias(chave), dias = l.filter(c => !c.rotulo), extras = l.filter(c => c.rotulo);
      const nova = { dia: hoje || hojeIso(), rotulo: String(rotulo || "antes de mudar").slice(0, 40), em: Date.now(), dados: JSON.parse(JSON.stringify(estado)) };
      return G.gravar(chave, dias.concat([nova].concat(extras).slice(0, MAX_EXTRA)));
    },
    /* texto curto para a lista: "03/12" ou "03/12, antes de importar" */
    nome(c) { const d = String(c.dia).split("-"); return d[2] + "/" + d[1] + (c.rotulo ? ", " + c.rotulo : ""); },
    /* pede armazenamento persistente; devolve true, false ou null (sem suporte) */
    async persistir() {
      try { if (navigator.storage && navigator.storage.persist) { if (await navigator.storage.persisted()) return true; return await navigator.storage.persist(); } } catch (e) { }
      return null;
    }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = G; else raiz.PixelSeguranca = G;
})(typeof window !== "undefined" ? window : this);
