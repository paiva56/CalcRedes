/**
 * Lógica de cálculo de sub-redes IPv4.
 * Funções puras: não mexem no DOM.
 */

/**
 * Verifica se o texto está no formato A.B.C.D/N.
 * Devolve { valido, ip, prefixo, erro }.
 * ip é um array de 4 números (0-255) quando a entrada é válida.
 */
function validarEntrada(texto) {
  function invalido(erro) {
    return { valido: false, ip: null, prefixo: null, erro: erro };
  }

  if (typeof texto !== "string") {
    return invalido("Introduz um endereço no formato A.B.C.D/N, por exemplo 192.168.10.37/26.");
  }

  const limpo = texto.trim();
  if (limpo === "") {
    return invalido("Introduz um endereço no formato A.B.C.D/N, por exemplo 192.168.10.37/26.");
  }

  const partesBarra = limpo.split("/");
  if (partesBarra.length !== 2) {
    return invalido("Falta o prefixo CIDR. Usa o formato A.B.C.D/N, por exemplo 192.168.10.37/26.");
  }

  const parteIp = partesBarra[0];
  const partePrefixo = partesBarra[1];

  if (partePrefixo === "" || !/^\d+$/.test(partePrefixo)) {
    return invalido("O prefixo CIDR tem de ser um número inteiro entre 0 e 32.");
  }

  const prefixo = Number(partePrefixo);
  if (prefixo < 0 || prefixo > 32) {
    return invalido("O prefixo CIDR tem de estar entre 0 e 32.");
  }

  const octetos = parteIp.split(".");
  if (octetos.length !== 4) {
    return invalido("O endereço IP tem de ter exatamente 4 octetos, no formato A.B.C.D.");
  }

  const ip = [];
  for (let i = 0; i < 4; i++) {
    const octeto = octetos[i];
    if (octeto === "" || !/^\d+$/.test(octeto)) {
      return invalido("Cada octeto do IP tem de ser um número inteiro entre 0 e 255.");
    }
    // Zeros à esquerda (ex.: 01) são ambíguos: algumas ferramentas leem-nos como octal
    if (octeto.length > 1 && octeto.charAt(0) === "0") {
      return invalido("Escreve os octetos sem zeros à esquerda (usa 1 em vez de 01).");
    }
    const valor = Number(octeto);
    if (valor < 0 || valor > 255) {
      return invalido("Cada octeto do IP tem de estar entre 0 e 255.");
    }
    ip.push(valor);
  }

  return { valido: true, ip: ip, prefixo: prefixo, erro: null };
}

/**
 * Junta os 4 octetos num único número de 32 bits (sem sinal).
 */
function ipParaInteiro(octetos) {
  return ((octetos[0] << 24) | (octetos[1] << 16) | (octetos[2] << 8) | octetos[3]) >>> 0;
}

/**
 * Converte um número de 32 bits de volta para o texto A.B.C.D.
 */
function inteiroParaIp(valor) {
  valor = valor >>> 0;
  const a = (valor >>> 24) & 255;
  const b = (valor >>> 16) & 255;
  const c = (valor >>> 8) & 255;
  const d = valor & 255;
  return a + "." + b + "." + c + "." + d;
}

/**
 * Máscara de sub-rede em 32 bits, a partir do prefixo CIDR.
 * /0 tem de ser tratado à parte: em JavaScript, << 32 equivale a << 0.
 */
function calcularMascara(prefixo) {
  if (prefixo === 0) {
    return 0;
  }
  return (0xFFFFFFFF << (32 - prefixo)) >>> 0;
}

/**
 * Calcula rede, broadcast, máscara e hosts utilizáveis.
 * ip é um array de 4 octetos. prefixo é um inteiro 0-32.
 */
function calcularSubrede(ip, prefixo) {
  const ipInt = ipParaInteiro(ip);
  const mascara = calcularMascara(prefixo);
  const rede = (ipInt & mascara) >>> 0;
  // ~ inverte os bits; >>> 0 passa o resultado para sem sinal
  const broadcast = (rede | (~mascara >>> 0)) >>> 0;

  let primeiroHost;
  let ultimoHost;
  let hosts;

  if (prefixo === 32) {
    // Um único endereço
    primeiroHost = ipInt;
    ultimoHost = ipInt;
    hosts = 1;
  } else if (prefixo === 31) {
    // Ligação ponto-a-ponto (RFC 3021): os 2 endereços são utilizáveis
    primeiroHost = rede;
    ultimoHost = broadcast;
    hosts = 2;
  } else {
    primeiroHost = (rede + 1) >>> 0;
    ultimoHost = (broadcast - 1) >>> 0;
    hosts = Math.pow(2, 32 - prefixo) - 2;
  }

  return {
    rede: inteiroParaIp(rede),
    broadcast: inteiroParaIp(broadcast),
    mascara: inteiroParaIp(mascara),
    primeiroHost: inteiroParaIp(primeiroHost),
    ultimoHost: inteiroParaIp(ultimoHost),
    hosts: hosts
  };
}

/**
 * Converte um número de 32 bits em 4 octetos binários de 8 bits.
 */
function inteiroParaOctetosBinarios(valor) {
  valor = valor >>> 0;
  const octetos = [
    (valor >>> 24) & 255,
    (valor >>> 16) & 255,
    (valor >>> 8) & 255,
    valor & 255
  ];
  return octetos.map(function (n) {
    return n.toString(2).padStart(8, "0");
  });
}

/**
 * Junta os 4 octetos binários com pontos, ex.: 11000000.10101000.00001010.00000000
 */
function juntarOctetosBinarios(octetos) {
  return octetos.join(".");
}

/**
 * Explicação passo a passo em binário (dados puros, sem DOM).
 * ip é um array de 4 octetos. prefixo é um inteiro 0-32.
 */
function gerarExplicacao(ip, prefixo) {
  const ipInt = ipParaInteiro(ip);
  const mascara = calcularMascara(prefixo);
  const rede = (ipInt & mascara) >>> 0;
  const broadcast = (rede | (~mascara >>> 0)) >>> 0;
  const bitsHost = 32 - prefixo;

  const ipOctetos = inteiroParaOctetosBinarios(ipInt);
  const mascaraOctetos = inteiroParaOctetosBinarios(mascara);
  const redeOctetos = inteiroParaOctetosBinarios(rede);
  const broadcastOctetos = inteiroParaOctetosBinarios(broadcast);

  let textoMascara;
  if (prefixo === 0) {
    textoMascara = "A máscara /0 tem os 32 bits a 0: não há parte de rede, só host.";
  } else if (prefixo === 32) {
    textoMascara = "A máscara /32 tem os 32 bits a 1: o endereço inteiro é a parte de rede (um único host).";
  } else {
    textoMascara =
      "A máscara /" + prefixo + " tem os primeiros " + prefixo +
      " bits a 1 (rede) e os restantes " + bitsHost + " a 0 (host).";
  }

  let textoBroadcast;
  if (prefixo === 32) {
    textoBroadcast = "Com /32 não há bits de host: o broadcast coincide com o próprio endereço.";
  } else if (prefixo === 31) {
    textoBroadcast =
      "Com /31 há 1 bit de host. Pô-lo a 1 dá o outro endereço do par ponto-a-ponto.";
  } else {
    textoBroadcast =
      "O broadcast põe todos os " + bitsHost +
      " bits de host a 1 (OR entre a rede e o inverso da máscara).";
  }

  return {
    prefixo: prefixo,
    bitsHost: bitsHost,
    ipDecimal: inteiroParaIp(ipInt),
    mascaraDecimal: inteiroParaIp(mascara),
    redeDecimal: inteiroParaIp(rede),
    broadcastDecimal: inteiroParaIp(broadcast),
    ipOctetos: ipOctetos,
    mascaraOctetos: mascaraOctetos,
    andOctetos: redeOctetos,
    broadcastOctetos: broadcastOctetos,
    ipBinario: juntarOctetosBinarios(ipOctetos),
    mascaraBinario: juntarOctetosBinarios(mascaraOctetos),
    andBinario: juntarOctetosBinarios(redeOctetos),
    broadcastBinario: juntarOctetosBinarios(broadcastOctetos),
    textos: {
      ip: "Cada octeto do IP passa para 8 bits. Os pontos separam os octetos.",
      mascara: textoMascara,
      and: "AND bit a bit: o resultado só é 1 se o bit do IP e o da máscara forem ambos 1. A parte de host fica a 0 e obtém-se o endereço de rede.",
      broadcast: textoBroadcast
    }
  };
}

/**
 * Classifica um endereço IPv4 (array de 4 octetos), segundo a secção 8 e 9 da teoria.
 * Devolve { tipo, classe, notaClasse }.
 *  - tipo: texto como "Privado (192.168.0.0/16)" ou "Público".
 *  - classe: "A", "B", "C", "D", "E" ou "—" (0.x.x.x e 127.x.x.x não pertencem a nenhuma).
 */
function classificarEndereco(ip) {
  const a = ip[0];
  const b = ip[1];

  let tipo;
  if (a === 10) {
    tipo = "Privado (10.0.0.0/8)";
  } else if (a === 172 && b >= 16 && b <= 31) {
    tipo = "Privado (172.16.0.0/12)";
  } else if (a === 192 && b === 168) {
    tipo = "Privado (192.168.0.0/16)";
  } else if (a === 127) {
    tipo = "Loopback (127.0.0.0/8)";
  } else if (a === 169 && b === 254) {
    tipo = "Automático, APIPA (169.254.0.0/16)";
  } else if (a === 0) {
    tipo = "Reservado (0.0.0.0/8)";
  } else if (a >= 224 && a <= 239) {
    tipo = "Multicast";
  } else if (a >= 240) {
    tipo = "Reservado (experimental)";
  } else {
    tipo = "Público";
  }

  let classe;
  if (a >= 1 && a <= 126) {
    classe = "A";
  } else if (a >= 128 && a <= 191) {
    classe = "B";
  } else if (a >= 192 && a <= 223) {
    classe = "C";
  } else if (a >= 224 && a <= 239) {
    classe = "D";
  } else if (a >= 240) {
    classe = "E";
  } else {
    classe = "—";
  }

  return { tipo: tipo, classe: classe };
}

/* ===================== MODO QUIZ ===================== */

/**
 * Inteiro aleatório entre min e max (ambos incluídos).
 */
function inteiroAleatorio(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Converte um texto A.B.C.D num número de 32 bits.
 * Devolve null se o texto não for um IPv4 válido.
 */
function analisarIp(texto) {
  if (typeof texto !== "string") {
    return null;
  }
  const partes = texto.trim().split(".");
  if (partes.length !== 4) {
    return null;
  }
  const octetos = [];
  for (let i = 0; i < 4; i++) {
    if (!/^\d{1,3}$/.test(partes[i])) {
      return null;
    }
    const valor = Number(partes[i]);
    if (valor > 255) {
      return null;
    }
    octetos.push(valor);
  }
  return ipParaInteiro(octetos);
}

/**
 * Gera uma pergunta de quiz aleatória.
 * tipo: "rede", "broadcast" ou "hosts". O prefixo fica entre /8 e /30,
 * para evitar os casos especiais /31 e /32 (que ficam para a calculadora).
 * Se for passado um tipo, usa esse; senão sorteia.
 */
function gerarPerguntaQuiz(tipoForcado) {
  const tipos = ["rede", "broadcast", "hosts"];
  const tipo = tipoForcado || tipos[inteiroAleatorio(0, tipos.length - 1)];
  const prefixo = inteiroAleatorio(8, 30);

  // Primeiro octeto entre 1 e 223, sem o 127 (loopback)
  let primeiro = inteiroAleatorio(1, 223);
  if (primeiro === 127) {
    primeiro = 126;
  }
  const ip = [primeiro, inteiroAleatorio(0, 255), inteiroAleatorio(0, 255), inteiroAleatorio(0, 255)];

  const dados = calcularSubrede(ip, prefixo);
  const textoCidr = inteiroParaIp(ipParaInteiro(ip)) + "/" + prefixo;

  let enunciado;
  let respostaCerta;
  if (tipo === "rede") {
    enunciado = "Qual é o endereço de rede de " + textoCidr + "?";
    respostaCerta = dados.rede;
  } else if (tipo === "broadcast") {
    enunciado = "Qual é o endereço de broadcast de " + textoCidr + "?";
    respostaCerta = dados.broadcast;
  } else {
    enunciado = "Quantos hosts utilizáveis tem a rede de " + textoCidr + "?";
    respostaCerta = String(dados.hosts);
  }

  return {
    tipo: tipo,
    ip: ip,
    prefixo: prefixo,
    textoCidr: textoCidr,
    enunciado: enunciado,
    respostaCerta: respostaCerta,
    dados: dados
  };
}

/**
 * Verifica a resposta do utilizador.
 * Devolve { valida, correta, erro }.
 * valida = false quando o formato da resposta não faz sentido (não conta como tentativa).
 */
function verificarRespostaQuiz(pergunta, texto) {
  const limpo = (typeof texto === "string") ? texto.trim() : "";

  if (limpo === "") {
    return { valida: false, correta: false, erro: "Escreve uma resposta antes de verificar." };
  }

  if (pergunta.tipo === "hosts") {
    // Aceita espaços como separador de milhares (ex.: 4 094), mais nada
    const semEspacos = limpo.replace(/\s+/g, "");
    if (!/^\d+$/.test(semEspacos)) {
      return { valida: false, correta: false, erro: "Escreve só o número de hosts, por exemplo 62." };
    }
    return { valida: true, correta: Number(semEspacos) === Number(pergunta.respostaCerta), erro: null };
  }

  const respostaInt = analisarIp(limpo);
  if (respostaInt === null) {
    return { valida: false, correta: false, erro: "Escreve um endereço IPv4 válido, por exemplo 192.168.10.0." };
  }
  return { valida: true, correta: respostaInt === analisarIp(pergunta.respostaCerta), erro: null };
}

/**
 * Explicação da solução de uma pergunta (dados puros, sem DOM).
 * Devolve { passos: [texto, ...], linhasBinarias: [{ rotulo, octetos }, ...] }.
 */
function gerarSolucaoQuiz(pergunta) {
  const e = gerarExplicacao(pergunta.ip, pergunta.prefixo);
  const p = pergunta.prefixo;
  const passos = [];
  let linhas;

  if (pergunta.tipo === "rede") {
    passos.push("A máscara /" + p + " é " + e.mascaraDecimal + ".");
    passos.push("Endereço de rede = IP AND máscara, bit a bit. Onde a máscara tem 0, o bit fica a 0.");
    passos.push("Resultado: " + e.redeDecimal + ".");
    linhas = [
      { rotulo: "IP", octetos: e.ipOctetos },
      { rotulo: "Máscara", octetos: e.mascaraOctetos },
      { rotulo: "AND", octetos: e.andOctetos }
    ];
  } else if (pergunta.tipo === "broadcast") {
    passos.push("Primeiro calcula-se a rede (IP AND máscara): " + e.redeDecimal + ".");
    passos.push("Depois põem-se os " + e.bitsHost + " bits de host a 1.");
    passos.push("Resultado: " + e.broadcastDecimal + ".");
    linhas = [
      { rotulo: "Rede", octetos: e.andOctetos },
      { rotulo: "Broadcast", octetos: e.broadcastOctetos }
    ];
  } else {
    passos.push("Bits de host = 32 − " + p + " = " + e.bitsHost + ".");
    passos.push("Hosts utilizáveis = 2^" + e.bitsHost + " − 2 = " + pergunta.dados.hosts + ".");
    passos.push("O \"−2\" retira o endereço de rede e o de broadcast.");
    linhas = [
      { rotulo: "Máscara", octetos: e.mascaraOctetos }
    ];
  }

  return { passos: passos, linhasBinarias: linhas };
}

/* ===================== VLSM ===================== */

/**
 * Converte um número de 32 bits num array de 4 octetos [A, B, C, D].
 */
function inteiroParaArrayIp(valor) {
  valor = valor >>> 0;
  return [(valor >>> 24) & 255, (valor >>> 16) & 255, (valor >>> 8) & 255, valor & 255];
}

/**
 * Lê a lista de hosts necessários, por exemplo "50, 20, 10" ou "50 20 10".
 * Devolve { valido, necessidades, erro }.
 */
function analisarNecessidades(texto) {
  function invalido(erro) {
    return { valido: false, necessidades: null, erro: erro };
  }

  if (typeof texto !== "string" || texto.trim() === "") {
    return invalido("Indica quantos hosts cada sub-rede precisa, por exemplo 50, 20, 10.");
  }

  const partes = texto.trim().split(/[\s,;]+/).filter(function (p) { return p !== ""; });
  if (partes.length > 64) {
    return invalido("Máximo de 64 sub-redes de cada vez.");
  }

  const necessidades = [];
  for (let i = 0; i < partes.length; i++) {
    if (!/^\d+$/.test(partes[i])) {
      return invalido("\"" + partes[i] + "\" não é válido: usa só números inteiros separados por vírgulas, por exemplo 50, 20, 10.");
    }
    const valor = Number(partes[i]);
    if (valor < 1) {
      return invalido("Cada sub-rede tem de precisar de pelo menos 1 host.");
    }
    necessidades.push(valor);
  }
  return { valido: true, necessidades: necessidades, erro: null };
}

/**
 * Menor número de bits de host n tal que 2^n - 2 >= hosts.
 * Começa em 2 (/30), porque com 1 bit de host não sobra nenhum host
 * utilizável pela regra "2^n - 2". Se n passar de 32, nunca cabe num IPv4.
 */
function bitsDeHostPara(hosts) {
  let n = 2;
  while (Math.pow(2, n) - 2 < hosts && n <= 32) {
    n += 1;
  }
  return n;
}

/**
 * VLSM: divide um bloco em sub-redes de tamanhos diferentes.
 * textoBloco: "192.168.1.0/24". textoNecessidades: "50, 20, 10".
 *
 * Método (igual ao da teoria):
 *  1. Ordenar as necessidades da maior para a menor.
 *  2. Para cada uma, achar o menor n com 2^n - 2 >= hosts; prefixo = 32 - n.
 *  3. Atribuir as sub-redes por ordem, sem sobreposição, desde o início do bloco.
 *
 * Se o bloco não chegar, as sub-redes que já cabiam ficam atribuídas e as
 * restantes vão para "naoAlocadas" (cabe = false).
 */
function calcularVlsm(textoBloco, textoNecessidades) {
  const bloco = validarEntrada(textoBloco);
  if (!bloco.valido) {
    return { valido: false, erro: "Bloco inválido. " + bloco.erro };
  }
  const lista = analisarNecessidades(textoNecessidades);
  if (!lista.valido) {
    return { valido: false, erro: lista.erro };
  }

  const prefixoBloco = bloco.prefixo;
  const mascaraBloco = calcularMascara(prefixoBloco);
  const ipOriginal = ipParaInteiro(bloco.ip);
  const base = (ipOriginal & mascaraBloco) >>> 0;
  const tamanhoBloco = Math.pow(2, 32 - prefixoBloco);
  const fim = base + tamanhoBloco - 1; // soma normal: pode chegar a 2^32 - 1

  // Ordenar da maior para a menor (empates mantêm a ordem em que foram escritos)
  const ordenadas = lista.necessidades
    .map(function (hosts, indice) { return { hosts: hosts, indice: indice }; })
    .sort(function (a, b) { return (b.hosts - a.hosts) || (a.indice - b.indice); });

  const subredes = [];
  const naoAlocadas = [];
  let proximo = base;
  let totalNecessario = 0;
  let cabe = true;

  ordenadas.forEach(function (item) {
    const n = bitsDeHostPara(item.hosts);
    const tamanho = Math.pow(2, n);
    totalNecessario += tamanho;

    const cabeAqui = cabe && n <= 32 - prefixoBloco && (proximo + tamanho - 1) <= fim;
    if (!cabeAqui) {
      cabe = false;
      naoAlocadas.push({ necessidade: item.hosts, bitsHost: n, tamanho: tamanho });
      return;
    }

    const prefixo = 32 - n;
    const dados = calcularSubrede(inteiroParaArrayIp(proximo), prefixo);
    subredes.push({
      necessidade: item.hosts,
      bitsHost: n,
      prefixo: prefixo,
      tamanho: tamanho,
      hostsDisponiveis: dados.hosts,
      desperdicio: dados.hosts - item.hosts,
      rede: dados.rede,
      mascara: dados.mascara,
      primeiroHost: dados.primeiroHost,
      ultimoHost: dados.ultimoHost,
      broadcast: dados.broadcast
    });
    proximo += tamanho;
  });

  const enderecosUsados = proximo - base;
  const livre = proximo <= fim;

  return {
    valido: true,
    erro: null,
    cabe: cabe,
    bloco: {
      rede: inteiroParaIp(base),
      prefixo: prefixoBloco,
      mascara: inteiroParaIp(mascaraBloco),
      total: tamanhoBloco,
      ipIntroduzido: inteiroParaIp(ipOriginal),
      ajustado: base !== ipOriginal
    },
    subredes: subredes,
    naoAlocadas: naoAlocadas,
    totalNecessario: totalNecessario,
    enderecosUsados: enderecosUsados,
    enderecosLivres: fim - proximo + 1,
    livreDe: livre ? inteiroParaIp(proximo) : null,
    livreAte: livre ? inteiroParaIp(fim) : null
  };
}
