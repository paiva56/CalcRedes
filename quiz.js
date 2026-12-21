/**
 * Interface do quiz: mostra a pergunta, verifica a resposta e mantém a pontuação.
 * Depende de calc.js (lógica) e ui.js (régua de bits).
 */

const formularioQuiz = document.getElementById("formulario-quiz");
const campoResposta = document.getElementById("entrada-resposta");
const mensagemErroQuiz = document.getElementById("mensagem-erro");
const textoEnunciado = document.getElementById("enunciado");
const zonaFeedback = document.getElementById("feedback");
const textoPontuacao = document.getElementById("pontuacao");
const textoPercentagem = document.getElementById("percentagem-quiz");
const etiquetaTipo = document.getElementById("etiqueta-tipo");
const botaoVerificar = document.getElementById("botao-verificar");
const botaoProxima = document.getElementById("botao-proxima");
const botaoReiniciar = document.getElementById("botao-reiniciar");

let perguntaAtual = null;
let respondida = false;
let certas = 0;
let total = 0;

const ROTULOS_TIPO = {
  rede: "Endereço de rede",
  broadcast: "Endereço de broadcast",
  hosts: "Hosts utilizáveis"
};

function atualizarPontuacao() {
  textoPontuacao.textContent = certas + " / " + total;
  if (total > 0) {
    const pct = Math.round((certas / total) * 100);
    textoPercentagem.textContent = "(" + pct + " %)";
    textoPercentagem.hidden = false;
  } else {
    textoPercentagem.textContent = "";
    textoPercentagem.hidden = true;
  }
}

function limparMensagem() {
  mensagemErroQuiz.textContent = "";
  campoResposta.removeAttribute("aria-invalid");
}

function mostrarFeedback(pergunta, correta) {
  zonaFeedback.innerHTML = "";

  const caixa = document.createElement("div");
  caixa.className = correta ? "feedback-caixa feedback-certo" : "feedback-caixa feedback-errado";

  const veredicto = document.createElement("p");
  veredicto.className = correta ? "veredicto veredicto-certo" : "veredicto veredicto-errado";
  veredicto.textContent = correta ? "Certo." : "Errado.";
  caixa.appendChild(veredicto);

  const solucao = document.createElement("p");
  solucao.className = "solucao-quiz";
  solucao.appendChild(document.createTextNode("Resposta correta: "));
  const forte = document.createElement("strong");
  forte.textContent = pergunta.respostaCerta;
  solucao.appendChild(forte);
  caixa.appendChild(solucao);

  zonaFeedback.appendChild(caixa);

  const detalhe = gerarSolucaoQuiz(pergunta);

  const titulo = document.createElement("h3");
  titulo.textContent = "Como se chega lá";
  zonaFeedback.appendChild(titulo);

  const lista = document.createElement("ol");
  lista.className = "passos-quiz";
  detalhe.passos.forEach(function (texto) {
    const item = document.createElement("li");
    item.textContent = texto;
    lista.appendChild(item);
  });
  zonaFeedback.appendChild(lista);

  detalhe.linhasBinarias.forEach(function (linha) {
    const par = document.createElement("p");
    par.className = "linha-binario";
    const rotulo = document.createElement("span");
    rotulo.className = "rotulo-binario";
    rotulo.textContent = linha.rotulo;
    par.appendChild(rotulo);
    par.appendChild(criarReguaBits(linha.octetos, pergunta.prefixo));
    zonaFeedback.appendChild(par);
  });

  zonaFeedback.appendChild(criarLegendaBits());
}

function novaPergunta() {
  perguntaAtual = gerarPerguntaQuiz();
  respondida = false;

  textoEnunciado.textContent = perguntaAtual.enunciado;
  etiquetaTipo.textContent = "Pergunta: " + (ROTULOS_TIPO[perguntaAtual.tipo] || "");
  campoResposta.value = "";
  campoResposta.disabled = false;
  campoResposta.placeholder = perguntaAtual.tipo === "hosts" ? "ex.: 62" : "ex.: 192.168.10.0";
  botaoVerificar.disabled = false;
  botaoProxima.hidden = true;
  zonaFeedback.innerHTML = "";
  limparMensagem();
  campoResposta.focus();
}

formularioQuiz.addEventListener("submit", function (evento) {
  evento.preventDefault();
  if (respondida) {
    return;
  }

  const resultado = verificarRespostaQuiz(perguntaAtual, campoResposta.value);
  if (!resultado.valida) {
    mensagemErroQuiz.textContent = resultado.erro;
    campoResposta.setAttribute("aria-invalid", "true");
    return;
  }

  limparMensagem();
  respondida = true;
  total += 1;
  if (resultado.correta) {
    certas += 1;
  }
  atualizarPontuacao();

  campoResposta.disabled = true;
  botaoVerificar.disabled = true;
  mostrarFeedback(perguntaAtual, resultado.correta);
  botaoProxima.hidden = false;
  botaoProxima.focus();
});

botaoProxima.addEventListener("click", novaPergunta);

botaoReiniciar.addEventListener("click", function () {
  certas = 0;
  total = 0;
  atualizarPontuacao();
  novaPergunta();
});

atualizarPontuacao();
novaPergunta();
