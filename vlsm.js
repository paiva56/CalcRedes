/**
 * Interface do VLSM: lê os campos, chama calcularVlsm (em calc.js) e mostra a tabela e o mapa.
 */

const formularioVlsm = document.getElementById("formulario-vlsm");
const campoBloco = document.getElementById("entrada-bloco");
const campoHosts = document.getElementById("entrada-hosts");
const mensagemErroVlsm = document.getElementById("mensagem-erro");
const zonaResultadosVlsm = document.getElementById("resultados");
const botaoExemplo = document.getElementById("botao-exemplo");

const CORES_VLSM = [
  "var(--vlsm-1)",
  "var(--vlsm-2)",
  "var(--vlsm-3)",
  "var(--vlsm-4)",
  "var(--vlsm-5)",
  "var(--vlsm-6)"
];

function corSubrede(indice) {
  return CORES_VLSM[indice % CORES_VLSM.length];
}

/** Formata um número com separador de milhares (ex.: 4 294 967 296). */
function formatarNumero(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
}

function mostrarErroVlsm(texto) {
  mensagemErroVlsm.textContent = texto;
  campoBloco.setAttribute("aria-invalid", "true");
  campoHosts.setAttribute("aria-invalid", "true");
  zonaResultadosVlsm.innerHTML = "";
}

function limparErroVlsm() {
  mensagemErroVlsm.textContent = "";
  campoBloco.removeAttribute("aria-invalid");
  campoHosts.removeAttribute("aria-invalid");
}

function criarCelula(texto) {
  const celula = document.createElement("td");
  celula.textContent = texto;
  return celula;
}

/** Célula de ordem com pequena marca de cor igual à barra proporcional. */
function criarCelulaIndice(indice) {
  const celula = document.createElement("td");
  const marca = document.createElement("span");
  marca.className = "marca-cor-subrede";
  marca.style.background = corSubrede(indice);
  marca.setAttribute("aria-hidden", "true");
  celula.appendChild(marca);
  celula.appendChild(document.createTextNode(String(indice + 1)));
  return celula;
}

/** Célula "6 (2⁶ − 2 = 62)", com o expoente em <sup>. */
function criarCelulaBits(sub) {
  const celula = document.createElement("td");
  celula.appendChild(document.createTextNode(sub.bitsHost + " (2"));
  const expoente = document.createElement("sup");
  expoente.textContent = String(sub.bitsHost);
  celula.appendChild(expoente);
  celula.appendChild(document.createTextNode(" − 2 = " + formatarNumero(sub.hostsDisponiveis) + ")"));
  return celula;
}

function criarAviso(classe, titulo, texto) {
  const aviso = document.createElement("div");
  aviso.className = "aviso " + classe;
  const forte = document.createElement("strong");
  forte.textContent = titulo;
  aviso.appendChild(forte);
  aviso.appendChild(document.createTextNode(" " + texto));
  return aviso;
}

/** Barra horizontal proporcional que mostra o espaço ocupado por cada sub-rede. */
function criarMapaBloco(r) {
  const contentor = document.createElement("div");
  contentor.className = "mapa-vlsm";

  const barra = document.createElement("div");
  barra.className = "barra-alocacao";
  barra.setAttribute("role", "img");

  const resumoAria = r.subredes.map(function (s, i) {
    return "Sub-rede " + (i + 1) + ": " + s.rede + "/" + s.prefixo + " (" + s.tamanho + " endereços)";
  }).join("; ");
  barra.setAttribute("aria-label", "Mapa de ocupação do bloco. " + resumoAria);

  const legenda = document.createElement("div");
  legenda.className = "legenda-mapa";

  r.subredes.forEach(function (sub, i) {
    const pct = (sub.tamanho / r.bloco.total) * 100;
    const fatia = document.createElement("div");
    fatia.className = "fatia-vlsm";
    fatia.style.width = pct + "%";
    fatia.style.background = corSubrede(i);
    fatia.title = "#" + (i + 1) + " · " + sub.rede + "/" + sub.prefixo + " (" + formatarNumero(sub.tamanho) + " endereços, " + pct.toFixed(1).replace(".", ",") + "%)";
    if (pct >= 5) {
      fatia.textContent = "#" + (i + 1);
    }
    barra.appendChild(fatia);

    if (r.subredes.length <= 12) {
      const item = document.createElement("span");
      item.className = "item-legenda-mapa";
      const amostra = document.createElement("span");
      amostra.className = "amostra-mapa";
      amostra.style.background = corSubrede(i);
      item.appendChild(amostra);
      item.appendChild(document.createTextNode("#" + (i + 1) + " /" + sub.prefixo));
      legenda.appendChild(item);
    }
  });

  if (r.enderecosLivres > 0) {
    const pctLivre = (r.enderecosLivres / r.bloco.total) * 100;
    const livre = document.createElement("div");
    livre.className = "fatia-livre";
    livre.title = "Espaço livre: " + formatarNumero(r.enderecosLivres) + " endereços (" + pctLivre.toFixed(1).replace(".", ",") + "%)";
    barra.appendChild(livre);

    const itemLivre = document.createElement("span");
    itemLivre.className = "item-legenda-mapa";
    const amostraLivre = document.createElement("span");
    amostraLivre.className = "amostra-mapa amostra-livre";
    itemLivre.appendChild(amostraLivre);
    itemLivre.appendChild(document.createTextNode("Livre (" + pctLivre.toFixed(1).replace(".", ",") + "%)"));
    legenda.appendChild(itemLivre);
  }

  contentor.appendChild(barra);
  if (legenda.childNodes.length > 0) {
    contentor.appendChild(legenda);
  }

  return contentor;
}

function criarTabela(subredes) {
  const envolvente = document.createElement("div");
  envolvente.className = "tabela-envolvente";

  const tabela = document.createElement("table");
  tabela.className = "tabela-vlsm";

  const cabecalho = document.createElement("thead");
  const linhaCab = document.createElement("tr");
  ["#", "Necessidade", "Bits de host", "Sub-rede", "Máscara", "Hosts utilizáveis", "Broadcast"].forEach(function (titulo) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = titulo;
    linhaCab.appendChild(th);
  });
  cabecalho.appendChild(linhaCab);
  tabela.appendChild(cabecalho);

  const corpo = document.createElement("tbody");
  subredes.forEach(function (sub, i) {
    const linha = document.createElement("tr");
    linha.appendChild(criarCelulaIndice(i));
    linha.appendChild(criarCelula(formatarNumero(sub.necessidade)));
    linha.appendChild(criarCelulaBits(sub));
    linha.appendChild(criarCelula(sub.rede + "/" + sub.prefixo));
    linha.appendChild(criarCelula(sub.mascara));
    linha.appendChild(criarCelula(sub.primeiroHost + " – " + sub.ultimoHost));
    linha.appendChild(criarCelula(sub.broadcast));
    corpo.appendChild(linha);
  });
  tabela.appendChild(corpo);

  envolvente.appendChild(tabela);
  return envolvente;
}

function criarMetricaUso(valor, descricao) {
  const li = document.createElement("li");
  const forte = document.createElement("strong");
  forte.textContent = valor;
  li.appendChild(forte);
  li.appendChild(document.createTextNode(descricao));
  return li;
}

function mostrarResultadosVlsm(r) {
  zonaResultadosVlsm.innerHTML = "";

  const cartao = document.createElement("article");
  cartao.className = "cartao-resultados cartao-vlsm";

  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-cartao";

  const titulo = document.createElement("h2");
  titulo.textContent = "Bloco " + r.bloco.rede + "/" + r.bloco.prefixo;
  cabecalho.appendChild(titulo);

  const resumoMascara = document.createElement("span");
  resumoMascara.className = "resumo-prefixo";
  resumoMascara.textContent = r.bloco.mascara;
  cabecalho.appendChild(resumoMascara);

  cartao.appendChild(cabecalho);

  const resumoBloco = document.createElement("p");
  resumoBloco.className = "resumo-vlsm";
  resumoBloco.textContent = formatarNumero(r.bloco.total) + " endereços no total.";
  cartao.appendChild(resumoBloco);

  if (r.bloco.ajustado) {
    cartao.appendChild(criarAviso(
      "aviso-info",
      "Bloco ajustado.",
      "Indicaste " + r.bloco.ipIntroduzido + "/" + r.bloco.prefixo +
      ", mas esse endereço está dentro de um bloco que começa em " + r.bloco.rede +
      "/" + r.bloco.prefixo + ". Usei esse endereço de rede."
    ));
  }

  if (!r.cabe) {
    const faltam = r.totalNecessario - r.bloco.total;
    const lista = r.naoAlocadas.map(function (n) { return formatarNumero(n.necessidade); }).join(", ");
    cartao.appendChild(criarAviso(
      "aviso-erro",
      "O bloco não chega.",
      "Seriam precisos " + formatarNumero(r.totalNecessario) + " endereços e o bloco só tem " +
      formatarNumero(r.bloco.total) + " (faltam " + formatarNumero(faltam) + "). " +
      "Ficaram sem sub-rede as necessidades de " + lista + " hosts. " +
      "Usa um bloco maior ou reduz as necessidades."
    ));
  }

  if (r.subredes.length > 0) {
    cartao.appendChild(criarMapaBloco(r));

    const nota = document.createElement("p");
    nota.className = "nota-ordem";
    nota.textContent = "Sub-redes por ordem de atribuição (da maior para a menor necessidade):";
    cartao.appendChild(nota);
    cartao.appendChild(criarTabela(r.subredes));
  }

  const usoTitulo = document.createElement("h3");
  usoTitulo.textContent = "Aproveitamento do bloco";
  cartao.appendChild(usoTitulo);

  const uso = document.createElement("ul");
  uso.className = "lista-uso";

  const percentagem = (r.enderecosUsados / r.bloco.total) * 100;
  uso.appendChild(criarMetricaUso(
    formatarNumero(r.enderecosUsados) + " / " + formatarNumero(r.bloco.total),
    "Endereços atribuídos (" + percentagem.toFixed(1).replace(".", ",") + " %)."
  ));

  if (r.livreDe) {
    uso.appendChild(criarMetricaUso(
      formatarNumero(r.enderecosLivres) + " livres",
      "Intervalo " + r.livreDe + " – " + r.livreAte + "."
    ));
  } else {
    uso.appendChild(criarMetricaUso(
      "0 livres",
      "O bloco ficou totalmente ocupado."
    ));
  }

  const desperdicio = r.subredes.reduce(function (soma, s) { return soma + s.desperdicio; }, 0);
  uso.appendChild(criarMetricaUso(
    formatarNumero(desperdicio) + " hosts",
    "Folga dentro das sub-redes atribuídas."
  ));

  cartao.appendChild(uso);
  zonaResultadosVlsm.appendChild(cartao);
}

formularioVlsm.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const resultado = calcularVlsm(campoBloco.value, campoHosts.value);
  if (!resultado.valido) {
    mostrarErroVlsm(resultado.erro);
    return;
  }

  limparErroVlsm();
  mostrarResultadosVlsm(resultado);
});

botaoExemplo.addEventListener("click", function () {
  campoBloco.value = "192.168.1.0/24";
  campoHosts.value = "50, 20, 10";
  limparErroVlsm();
  formularioVlsm.requestSubmit();
});
