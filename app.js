/**
 * Interface da calculadora: lê o campo, reage ao botão e mostra erros/resultados.
 * Depende de calc.js (lógica) e ui.js (régua de bits e cópia).
 */

const formulario = document.getElementById("formulario");
const campoCidr = document.getElementById("entrada-cidr");
const mensagemErro = document.getElementById("mensagem-erro");
const zonaResultados = document.getElementById("resultados");
const botoesExemplo = document.querySelectorAll(".atalho-exemplo");

function mostrarErro(texto) {
  mensagemErro.textContent = texto;
  campoCidr.setAttribute("aria-invalid", "true");
  zonaResultados.innerHTML = "";
}

function limparErro() {
  mensagemErro.textContent = "";
  campoCidr.removeAttribute("aria-invalid");
}

function criarLigacaoAjuda(href, rotulo) {
  const ligacao = document.createElement("a");
  ligacao.href = href;
  ligacao.className = "ligacao-ajuda";
  ligacao.textContent = "?";
  ligacao.title = "Saber mais: " + rotulo;
  ligacao.setAttribute("aria-label", "Saber mais sobre " + rotulo);
  return ligacao;
}

function criarLinha(tabela, rotulo, valor, hrefAjuda, copiavel) {
  const linha = document.createElement("tr");
  const celulaRotulo = document.createElement("th");
  celulaRotulo.scope = "row";

  const textoRotulo = document.createElement("span");
  textoRotulo.textContent = rotulo;
  celulaRotulo.appendChild(textoRotulo);

  if (hrefAjuda) {
    celulaRotulo.appendChild(document.createTextNode(" "));
    celulaRotulo.appendChild(criarLigacaoAjuda(hrefAjuda, rotulo));
  }

  const celulaValor = document.createElement("td");
  if (copiavel) {
    const envolvente = document.createElement("span");
    envolvente.className = "linha-valor";

    const textoValor = document.createElement("span");
    textoValor.textContent = valor;

    const botaoCopiar = document.createElement("button");
    botaoCopiar.type = "button";
    botaoCopiar.className = "botao-copiar";
    botaoCopiar.textContent = "Copiar";
    botaoCopiar.setAttribute("aria-label", "Copiar " + rotulo + ": " + valor);
    botaoCopiar.addEventListener("click", function () {
      copiarValor(valor, botaoCopiar);
    });

    envolvente.appendChild(textoValor);
    envolvente.appendChild(botaoCopiar);
    celulaValor.appendChild(envolvente);
  } else {
    celulaValor.textContent = valor;
  }

  linha.appendChild(celulaRotulo);
  linha.appendChild(celulaValor);
  tabela.appendChild(linha);
}

function formatarInteiro(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
}

function criarPassoExplicacao(numero, titulo, texto, octetos, prefixo, decimal) {
  const passo = document.createElement("div");
  passo.className = "passo-explicacao";

  const cabecalho = document.createElement("h3");
  cabecalho.textContent = numero + ". " + titulo;
  passo.appendChild(cabecalho);

  const paragrafo = document.createElement("p");
  paragrafo.textContent = texto;
  passo.appendChild(paragrafo);

  const linha = document.createElement("p");
  linha.className = "linha-binario";
  linha.appendChild(criarReguaBits(octetos, prefixo));
  if (decimal) {
    const igual = document.createElement("span");
    igual.className = "igual-decimal";
    igual.textContent = "= " + decimal;
    linha.appendChild(igual);
  }
  passo.appendChild(linha);

  return passo;
}

function mostrarExplicacao(explicacao) {
  const cartao = document.createElement("article");
  cartao.className = "cartao-resultados cartao-explicacao";

  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-cartao";

  const titulo = document.createElement("h2");
  titulo.textContent = "Explicação em binário";
  cabecalho.appendChild(titulo);

  const resumo = document.createElement("span");
  resumo.className = "resumo-prefixo";
  resumo.textContent = "/" + explicacao.prefixo + " (" + explicacao.prefixo + " rede · " + explicacao.bitsHost + " host)";
  cabecalho.appendChild(resumo);

  cartao.appendChild(cabecalho);
  cartao.appendChild(criarLegendaBits());

  cartao.appendChild(criarPassoExplicacao(
    1,
    "IP em binário",
    explicacao.textos.ip,
    explicacao.ipOctetos,
    explicacao.prefixo,
    explicacao.ipDecimal
  ));
  cartao.appendChild(criarPassoExplicacao(
    2,
    "Máscara em binário",
    explicacao.textos.mascara,
    explicacao.mascaraOctetos,
    explicacao.prefixo,
    explicacao.mascaraDecimal
  ));
  cartao.appendChild(criarPassoExplicacao(
    3,
    "AND bit a bit (endereço de rede)",
    explicacao.textos.and,
    explicacao.andOctetos,
    explicacao.prefixo,
    explicacao.redeDecimal
  ));
  cartao.appendChild(criarPassoExplicacao(
    4,
    "Broadcast",
    explicacao.textos.broadcast,
    explicacao.broadcastOctetos,
    explicacao.prefixo,
    explicacao.broadcastDecimal
  ));

  zonaResultados.appendChild(cartao);
}

function mostrarResultados(dados, explicacao, classificacao) {
  zonaResultados.innerHTML = "";

  const cartao = document.createElement("article");
  cartao.className = "cartao-resultados";

  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-cartao";

  const titulo = document.createElement("h2");
  titulo.textContent = "Resultados";
  cabecalho.appendChild(titulo);

  const resumo = document.createElement("span");
  resumo.className = "resumo-prefixo";
  resumo.textContent = dados.rede + "/" + explicacao.prefixo;
  cabecalho.appendChild(resumo);

  cartao.appendChild(cabecalho);

  const tabela = document.createElement("table");
  const corpo = document.createElement("tbody");
  criarLinha(corpo, "Endereço de rede", dados.rede, "teoria.html#rede-broadcast-hosts", true);
  criarLinha(corpo, "Endereço de broadcast", dados.broadcast, "teoria.html#rede-broadcast-hosts", true);
  criarLinha(corpo, "Máscara de sub-rede", dados.mascara, "teoria.html#mascara-cidr", true);
  criarLinha(corpo, "Primeiro host utilizável", dados.primeiroHost, "teoria.html#rede-broadcast-hosts", true);
  criarLinha(corpo, "Último host utilizável", dados.ultimoHost, "teoria.html#rede-broadcast-hosts", true);
  criarLinha(corpo, "Hosts utilizáveis", formatarInteiro(dados.hosts), "teoria.html#rede-broadcast-hosts", false);
  tabela.appendChild(corpo);
  cartao.appendChild(tabela);

  const meta = document.createElement("div");
  meta.className = "meta-endereco";

  const itemTipo = document.createElement("span");
  itemTipo.appendChild(document.createTextNode("Tipo: "));
  const forteTipo = document.createElement("strong");
  forteTipo.textContent = classificacao.tipo;
  itemTipo.appendChild(forteTipo);
  itemTipo.appendChild(document.createTextNode(" "));
  itemTipo.appendChild(criarLigacaoAjuda("teoria.html#privados-publicos", "Endereços privados e públicos"));

  const itemClasse = document.createElement("span");
  itemClasse.appendChild(document.createTextNode("Classe histórica: "));
  const forteClasse = document.createElement("strong");
  forteClasse.textContent = classificacao.classe;
  itemClasse.appendChild(forteClasse);
  itemClasse.appendChild(document.createTextNode(" "));
  itemClasse.appendChild(criarLigacaoAjuda("teoria.html#classes", "Classes de endereços"));

  meta.appendChild(itemTipo);
  meta.appendChild(itemClasse);
  cartao.appendChild(meta);

  zonaResultados.appendChild(cartao);
  mostrarExplicacao(explicacao);
}

// Exemplos clicáveis para testar rapidamente
botoesExemplo.forEach(function (botao) {
  botao.addEventListener("click", function () {
    campoCidr.value = botao.dataset.cidr;
    limparErro();
    formulario.requestSubmit();
  });
});

// Enter no campo também calcula (além do envio nativo do formulário)
campoCidr.addEventListener("keydown", function (evento) {
  if (evento.key === "Enter") {
    evento.preventDefault();
    formulario.requestSubmit();
  }
});

formulario.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const validacao = validarEntrada(campoCidr.value);
  if (!validacao.valido) {
    mostrarErro(validacao.erro);
    return;
  }

  limparErro();
  const dados = calcularSubrede(validacao.ip, validacao.prefixo);
  const explicacao = gerarExplicacao(validacao.ip, validacao.prefixo);
  const classificacao = classificarEndereco(validacao.ip);
  mostrarResultados(dados, explicacao, classificacao);
});
