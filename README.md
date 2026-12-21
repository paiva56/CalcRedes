# CalcRedes — Calculadora de Sub-redes IPv4

Aplicação web feita em HTML, CSS e JavaScript puro (sem bibliotecas externas nem backend) para calcular sub-redes IPv4 a partir de notação CIDR e **explicar o cálculo passo a passo em binário**.

## Funcionalidades

- **Calculadora CIDR (`index.html`)**: valida o endereço `A.B.C.D/N`, calcula rede, broadcast, máscara, primeiro/último host e número de hosts utilizáveis (incluindo os casos especiais `/0`, `/31` RFC 3021 e `/32`), indica se o IP é privado ou público e a classe histórica (com atalhos `?` para a teoria), permite copiar os valores e desenha a régua de 32 bits com a linha do prefixo.
- **VLSM (`vlsm.html`)**: recebe um bloco CIDR e uma lista de hosts necessários, ordena da maior para a menor, atribui sub-redes sequenciais sem sobreposição, mostra um mapa proporcional de ocupação e avisa quando o bloco não chega.
- **Quiz (`quiz.html`)**: gera perguntas aleatórias (rede, broadcast ou número de hosts), verifica a resposta, mantém a pontuação e mostra a resolução passo a passo com a régua de bits.
- **Teoria (`teoria.html`)**: matéria de apoio baseada no `TEORIA.md`, com índice por âncoras, tabelas de referência, exemplo completo e secção de erros comuns.

## Exemplos de teste

| Entrada | Rede | Broadcast | Máscara | 1.º host | Último host | Hosts |
| --- | --- | --- | --- | --- | --- | --- |
| `192.168.10.37/26` | `192.168.10.0` | `192.168.10.63` | `255.255.255.192` | `192.168.10.1` | `192.168.10.62` | `62` |
| `172.16.5.9/20` | `172.16.0.0` | `172.16.15.255` | `255.255.240.0` | `172.16.0.1` | `172.16.15.254` | `4 094` |
| `10.0.0.1/8` | `10.0.0.0` | `10.255.255.255` | `255.0.0.0` | `10.0.0.1` | `10.255.255.254` | `16 777 214` |

Entradas inválidas que apresentam erro: `300.1.1.1/24`, `192.168.1/24`, `192.168.1.1/33`, `192.168.1.1` e texto aleatório.

No **VLSM**, `192.168.1.0/24` com `50, 20, 10` hosts gera `/26`, `/27` e `/28` sem sobreposição (112 de 256 endereços utilizados).

## Estrutura do projeto

```text
/
├── index.html   (calculadora CIDR)
├── vlsm.html    (divisão em sub-redes VLSM)
├── quiz.html    (quiz interativo)
├── teoria.html  (página de teoria)
├── style.css    (estilos responsivos, tema claro e escuro)
├── calc.js      (lógica pura de cálculo, quiz e VLSM)
├── ui.js        (régua de 32 bits, legenda e botão copiar)
├── app.js       (interface da calculadora)
├── vlsm.js      (interface do VLSM)
└── quiz.js      (interface do quiz)
```

## Podem aceder através : https://paiva56.github.io/CalcRedes/
