/**
 * Componentes de interface partilhados entre a calculadora e o quiz.
 */

/**
 * Mostra 32 bits agrupados em 4 octetos, com uma linha vertical no fim do prefixo.
 * Azul = bits de rede; âmbar = bits de host.
 */
function criarReguaBits(octetos, prefixo) {
  const codigo = document.createElement("code");
  codigo.className = "binario";
  codigo.setAttribute("aria-label", octetos.join("."));

  let indiceBit = 0;
  for (let o = 0; o < 4; o++) {
    const grupo = document.createElement("span");
    grupo.className = "octeto";
    grupo.dataset.octeto = String(o + 1);

    for (let b = 0; b < 8; b++) {
      const bit = document.createElement("span");
      const ehRede = indiceBit < prefixo;
      bit.className = ehRede ? "bit-rede" : "bit-host";

      // Marca o primeiro bit de host quando o prefixo está entre /1 e /31
      if (prefixo > 0 && prefixo < 32 && indiceBit === prefixo) {
        bit.classList.add("limite");
      }

      bit.textContent = octetos[o].charAt(b);
      grupo.appendChild(bit);
      indiceBit += 1;
    }

    codigo.appendChild(grupo);
  }

  return codigo;
}

/**
 * Legenda visual para a régua de 32 bits.
 */
function criarLegendaBits() {
  const legenda = document.createElement("p");
  legenda.className = "legenda-bits";

  const itens = [
    { classe: "chave chave-rede", texto: "bits de rede" },
    { classe: "chave chave-host", texto: "bits de host" },
    { classe: "chave chave-limite", texto: "fim do prefixo (/N)" }
  ];

  itens.forEach(function (item) {
    const span = document.createElement("span");
    span.className = item.classe;
    span.textContent = item.texto;
    legenda.appendChild(span);
  });

  return legenda;
}

/**
 * Copia um valor para a área de transferência e dá confirmação discreta no botão.
 */
function copiarValor(texto, botao) {
  function confirmar() {
    const original = botao.dataset.rotuloOriginal || botao.textContent;
    botao.dataset.rotuloOriginal = original;
    botao.textContent = "Copiado";
    botao.classList.add("copiado");
    window.clearTimeout(botao._temporizadorCopia);
    botao._temporizadorCopia = window.setTimeout(function () {
      botao.textContent = original;
      botao.classList.remove("copiado");
    }, 1500);
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(confirmar, fallback);
    return;
  }

  fallback();

  function fallback() {
    const area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      confirmar();
    } catch (_erro) {
      // Sem permissão de cópia; não mostra alerta intrusivo
    }
    document.body.removeChild(area);
  }
}
