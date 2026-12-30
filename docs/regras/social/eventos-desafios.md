# Eventos, peça viajante e desafios (sem servidor)

O que faz o jogo parecer online: todos recebem o mesmo cenário na mesma data UTC, e peças viajam por imagem ou link.

## Eventos sincronizados

Sementes, chaves e regras de determinismo: [prng-relogio.md](../tecnico/prng-relogio.md).

| Modo | Conteúdo | Duração | Pontuação |
|---|---|---|---|
| **Contêiner do Dia** | 7 peças brutas, 1 comprador, 1 modificador leve | 5–10 min | avaliação da criação |
| **Leilão do Dia** | 1500 Cr virtuais, 6 lotes fechados com pistas parciais, rivais simulados | 5–8 min | ROI% e maior valor de uma peça |
| **Desafio Semanal** | 14 peças e exatamente 2 modificadores temáticos | 15–25 min | Valor Comercial, Compacidade (menos peças), Profundidade Anômala |

- Ferramentas padronizadas e Vitrine desligada para todos.
- Só a **primeira** conclusão ganha o selo `OFICIAL ✓`; as outras saem como `TREINO`.

## Card de resultado (texto para colar no chat)

Até 35 caracteres por linha, sem asteriscos (WhatsApp e Discord usam negrito diferente):

```
🚀 SCRAPYARD 0G · #412
📅 2026-12-27 · CONTÊINER DO DIA
━━━━━━━━━━━━━━━━━━━━━━
⚡84 ❄️14 🧬76 ☢️04 ✨88 🧲52
🔩 6 peças · 🌀 Prof. D2 · 💥 2 fusões
💰 4.820 Cr$ [★★★★★ RARO]
🟨🟩🟩🟦🟪🟩
🔗 <link do cartão>
```

Quadrados: 🟩 meta superada com folga, 🟨 no limite, 🟦 fusão anômala premiada, 🟪 bônus de linhagem ou raridade, ⬛ penalidade ou excesso. O texto é montado no idioma do jogador.

## Peça viajante (importar o cartão de um amigo)

O cartão leva um **resumo da peça**, sem a árvore de montagem (decisão de 27/12/2026). Formato: [cartao.md](../tecnico/cartao.md).

1. Lê o link, a imagem ou o código e valida o CRC32. Falhou: "Cartão de Sucata truncado ou corrompido".
2. O motor local calcula `ValorLocal`. O cartão **nunca** dita preço.
3. Um Viajante aparece no balcão com a procedência: "Forjado na oficina de Ana_V · 3 donos atrás".
4. Comprada, a peça ganha o selo **Peça de Visitante** (`isVisitor`).

| Trava | Regra |
|---|---|
| Preço de compra | `round(1.25 * ValorLocal)` |
| Revenda | no máximo `round(0.85 * ValorLocal)`: perda certa de 32% |
| Licença mínima | S1 a S8, por profundidade, nº de anomalias e atributos ≥ 85. Sem licença, dá para ver, e a peça fica na **Estante de Trânsito**, fora da Vitrine e das vendas |
| Recordes e Manual | fora dos recordes; entra no Manual só como "Amostra de Terceiros" |

Referência de preços (viajante cobra / valor local / teto de revenda): Peça Comum S1 268 / 214 / 182 · Fusão Criogênica D1 1254 / 1003 / 853 · Núcleo Criovivo-7 D3 5154 / 4123 / 3505 · Anomalia Endgame S7 14581 / 11665 / 9915.

Fundir a peça viajante com sucata própria cria uma peça sua: a trava de revenda cai, e a lista de donos continua. A lista guarda o forjador original e os 4 últimos donos.

Limite aceito: quem editar o código consegue forjar uma peça. O CRC32 só pega erro de cópia. A re-simulação do dossiê 3 ("Contrabando Corrompido") não será usada.

## Desafio por link

O jogador congela **5 a 8 sobras**, fixa comprador, setor e crise, monta a própria versão e envia o link (`?d=`) com a pontuação a bater. Quem abre joga em bancada isolada com o mesmo lixo e pode responder com o cartão da criação vencedora. Chamada: "🏆 Consegue bater 14.850 Cr com o mesmo lixo?".

Só o dossiê 3 define os campos das sobras congeladas; ver o layout em [cartao.md](../tecnico/cartao.md).

---
Origem: [camada online](../../pesquisa/3-retencao/3-camada-online.md) · [protocolo social](../../pesquisa/3-retencao/4.4-protocolo-social.md)
