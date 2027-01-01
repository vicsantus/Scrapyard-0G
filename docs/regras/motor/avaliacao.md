# Avaliação e preço

Como o motor descobre o que a criação faz e quanto cada comprador paga. O pseudocódigo é a fórmula completa.

`preço = max(0.10 * v_bruto, v_efetivo * m_func * m_reac * m_efic * m_linh * m_acab * m_nov * m_cli)`

| Fator | Faixa | O que mede |
|---|---|---|
| `v_efetivo` | linear até 500, teto 750 | soma dos valores-base com compressão |
| `m_func` | 0.65 a 1.50 | função detectada (0.65 = `SUCATA_INDEFINIDA`) |
| `m_reac` | 0.55 a 1.60 | reações úteis menos conflitos |
| `m_efic` | 0.35 a 1.15 | peças ociosas, inchaço acima de 4 peças, +10% até 3 peças sem ociosa |
| `m_linh` | 1.00 a 1.65 | origens diferentes, peças fundidas, profundidade (conta até 3) |
| `m_acab` | 0.50 a 1.25 | solda torta 0.06, parafuso espanado 0.08, gambiarra 0.12 |
| `m_nov` | 0.35 a 1.00 | saturação por vender coisas parecidas |
| `m_cli` | 0.35 a 2.15 | gosto do comprador |

Peça **ociosa**: fora de toda reação útil ativa e sem nenhum eixo-chave da função primária em 40 ou mais, no sinal certo. Em `SUCATA_INDEFINIDA`, toda peça fora de reação útil é ociosa.

O laudo mostra cada parcela ao jogador. O formato de laudo do GDD (120 + 80 + 150 + 200 - 30 = 520) é só ilustração: a conta real é multiplicativa.

## Funções detectadas

`REFRIGERACAO`, `ILUMINACAO`, `GERADOR_ENERGIA`, `PROPULSOR`, `MUSICA_ALERTA`, `ARMA_IMPROVISADA`, `BIOCULTIVO_SUPORTE`, `ARTE_BIZARRA` e o fallback `SUCATA_INDEFINIDA`.

- Vence o maior escore, se ≥ 0.45. Até 2 secundárias com escore ≥ 0.55.
- `ARMA_IMPROVISADA` e `ARTE_BIZARRA` usam `modo_chave = "max2"` (média dos 2 maiores eixos).
- `target` e `eixos_chave` foram deduzidos na etapa 1: reproduzem os 7 cossenos, o 0.2625 do Ex 2 e os escores secundários do Ex 9. Nos eixos, `-` marca o polo negativo.

| Função | `target` | `eixos_chave` |
|---|---|---|
| `REFRIGERACAO` | temp -1, umidade 0.25, energia -0.15, radiacao -0.3, fumaca -0.4, fedor -0.4 | temp- |
| `ILUMINACAO` | brilho 1, energia 0.2, radiacao 0.25, fumaca -0.35 | brilho |
| `GERADOR_ENERGIA` | energia 1, radiacao 0.3, magnetismo 0.25, temp 0.15, umidade -0.3, fedor -0.1 | energia |
| `PROPULSOR` | gravidade -1, temp 0.45, vibracao 0.2, energia -0.05 | gravidade- |
| `MUSICA_ALERTA` | barulho 1, vibracao 0.6, fumaca 0.2, energia 0.1, radiacao -0.2 | barulho, vibracao |
| `ARMA_IMPROVISADA` | radiacao 0.75, temp 0.6, energia 0.6, magnetismo 0.5, vibracao 0.35, barulho 0.1, gravidade -0.5, umidade -0.2 | temp, energia, radiacao, magnetismo, barulho |
| `BIOCULTIVO_SUPORTE` | vivo 1, umidade 0.95, brilho 0.25, radiacao -0.5, fumaca -0.4 | vivo, umidade |
| `ARTE_BIZARRA` | brilho 0.65, vivo 0.6, fumaca 0.5, radiacao 0.35, barulho 0.35, gravidade -0.5 | brilho, vivo, gravidade-, fumaca |

## Conflitos

Descontam de `m_reac`. Cada um conta uma vez por criação, medido no estado final das peças. "Ligada" quer dizer por socket.

| Id | Condição | Desconto |
|---|---|---|
| `CONF_UMID_ENER` | Umidade ≥ 40 ligada a Energia ≥ +40 | 0.18 |
| `CONF_GRAV_OPOSTA` | Gravidade ≥ +40 e Gravidade ≤ -40 na montagem | 0.12 |
| `CONF_SIFAO_ENER` | Energia ≤ -75 ligada a Energia ≥ +40 | 0.12 |
| `CONF_VIVO_TEMP` | Vivo ≥ 40 ligado a Temperatura ≥ +75 ou ≤ -75 | 0.12 |
| `CONF_FUM_BRILHO` | Fumaça ≥ 40 e Brilho ≥ 40 na montagem, sem R15 nem R26 | 0.08 |
| `CONF_VIB_ENER` | Vibração ≥ 40 ligada a Energia ≥ +40 | 0.05 |

Dreno médio (Energia de -40 a -74) ligado a gerador não é conflito: é o uso normal dele.

## Preço de referência (sem comprador)

`m_cli = 1`, `m_nov = 1`, `s_defeito = 1`, `s_limpo = 1`. É o valor do laudo no protótipo, que não tem clientes, e o `ValorLocal` da peça viajante.

## Nível tecnológico e Bomba

Da 7D, e no oráculo. Decisões de Victor de 01/01/2027.

**Nível tecnológico** é um número de 0 a 100 por peça, fora do vetor de 12 atributos: não se propaga, não reage e não entra na detecção de função. Pesa no preço como um oitavo fator, `m_tec`:

- `m_tec` vale 1 em 50, 0.7 em 0 e 1.4 em 100, em duas retas: `1 - 0.3 × (50 - t) / 50` até 50, e `1 + 0.4 × (t - 50) / 50` depois.
- Criação e peça fundida ficam com a média das peças usadas, pesada pelo valor-base e arredondada.
- Nenhum cliente prefere alto ou baixo por enquanto.

**Bomba** é um tipo de criação:

- **Regra:** Energia final ≥ 75 **e** instabilidade final ≥ 40, numa criação. Peça bruta e peça fundida nunca são: 13% das fundidas passariam na conta.
- **Vale sobre qualquer função.** Função, peças ociosas e `m_func` se calculam antes, com as 8 de sempre; só depois o laudo passa a dizer Bomba, e a função de antes vira a primeira secundária, se não era sucata.
- Não explode, e não estraga nada na oficina. Muda quem compra: cada perfil tem um peso para ela, e três clientes a recusam ([clientes](../conteudo/clientes-compradores.md)). Vendê-la a quem não devia terá volta na etapa 8.
- É rara: 0.77% das montagens ao acaso. A medição está em [divergencias.md](../divergencias.md).

## Setor

Lucro e custo do setor multiplicam o preço depois da fórmula, e nunca entram nela: [prestigio-tempo.md](../metas/prestigio-tempo.md). Aprovado em 30/12/2026; vale a partir da etapa 16.

## Pseudocódigo

```text
FUNC detectar_funcoes(vetor_final[12], reacoes_ids, qtd_fundidas):
    v = vetor_final / 100.0
    norma_v = norma_L2(v)
    escores = {}

    PARA CADA (nome_func, arq) EM ARQUETIPOS_8:          # tabela acima
        # 1. Alinhamento direcional (Similaridade de Cosseno)
        SE norma_v == 0: cos_sim = 0.0
        SENAO: cos_sim = max(0.0, produto_escalar(v, arq.target) / (norma_v * norma_L2(arq.target)))

        # 2. Curva de resposta linear por partes nos eixos-chave (rampa 10..70 -> 0..1)
        vals_chave = []
        PARA CADA (idx, sinal) EM arq.eixos_chave:
            vals_chave.append(clamp((v[idx] * sinal - 0.10) / 0.60, 0.0, 1.0))
        SE arq.modo_chave == "max2":
            mag = media(ordenar_desc(vals_chave)[0:2])
        SENAO:
            mag = media(vals_chave)

        # 3. Fator de Compensação de Dave Mark (n = 2 => mod_factor = 0.5)
        prod = cos_sim * mag
        comp_score = prod + (1.0 - prod) * 0.5 * prod

        # 4. Bônus por reações compatíveis e anomalias fundidas
        bonus_reac = 0.14 * tamanho(intersecao(reacoes_ids, arq.reacoes_validas))
        SE nome_func == "ARTE_BIZARRA" E qtd_fundidas > 0:
            bonus_reac += 0.16 * min(qtd_fundidas, 2)

        escores[nome_func] = min(1.20, comp_score + bonus_reac)

    ranking = ordenar_por_valor_desc(escores)
    SE ranking[0].valor < 0.45:
        RETORNAR ("SUCATA_INDEFINIDA", ranking[0].valor, [])
    secundarias = [f.nome PARA f EM ranking[1:3] SE f.valor >= 0.55]
    RETORNAR (ranking[0].nome, ranking[0].valor, secundarias)

FUNC avaliar_criacao(montagem, comprador, historico_vendas_recentes):
    # 0. Soft-cap no valor-base bruto (anti-empilhamento)
    v_bruto = soma(p.valor_base PARA p EM montagem.pecas)
    v_efetivo = v_bruto SE v_bruto <= 500.0 SENAO 500.0 + 250.0 * tanh((v_bruto - 500.0) / 350.0)

    # 1. Função emergente
    func_prim, score_prim, funcs_sec = detectar_funcoes(
        montagem.vetor_resultante, montagem.ids_reacoes_uteis, montagem.qtd_fundidas
    )
    m_func = 0.65 SE func_prim == "SUCATA_INDEFINIDA" SENAO min(1.50, 0.70 + 0.60 * score_prim + 0.06 * len(funcs_sec))

    # 2. Reações (com retorno decrescente 0.5^c por duplicata) e conflitos
    contagem = {}
    soma_reac = 0.0
    PARA CADA r EM montagem.reacoes_uteis:
        c = contagem.get(r.id, 0)
        soma_reac += r.bonus_base * (0.5 ** c)
        contagem[r.id] = c + 1
    m_reac = clamp(1.0 + soma_reac - soma(montagem.penalidades_conflitos), 0.55, 1.60)

    # 3. Eficiência estrutural (ociosas + bloat + parcimônia)
    n = montagem.num_pecas
    taxa_util = (n - montagem.num_pecas_ociosas) / max(1, n)
    fator_bloat = 1.0 / (1.0 + 0.16 * max(0, n - 4))
    bonus_parc = 0.10 SE (n <= 3 E montagem.num_pecas_ociosas == 0 E score_prim >= 0.70) SENAO 0.0
    m_efic = clamp((0.50 + 0.50 * taxa_util) * fator_bloat * (1.0 + bonus_parc), 0.35, 1.15)

    # 4. Linhagem, raridade de origens, fusões e recursão limitada
    m_linh = min(1.65, 1.0 + 0.07 * min(max(0, montagem.origens_unicas - 1), 4)
                           + 0.10 * min(montagem.qtd_fundidas, 3)
                           + 0.05 * min(montagem.profundidade_max, 3))

    # 5. Acabamento manual assimétrico por perfil de comprador
    # Soma o peso de cada defeito das juntas e das peças (tabela em bancada/oficio.md)
    pen_acab = 0.06 * montagem.soldas_tortas + 0.08 * montagem.parafusos_espanados + 0.12 * montagem.gambiarras
    SE pen_acab == 0.0:
        q_acab = 1.08
        m_acab = min(1.25, 1.0 + comprador.s_limpo * (q_acab - 1.0))
    SENAO:
        q_acab = max(0.50, 1.0 - pen_acab)
        m_acab = clamp(1.0 + comprador.s_defeito * (q_acab - 1.0), 0.50, 1.25)

    # 6. Decaimento por novidade (saturação de mercado por similaridade de cosseno)
    v = montagem.vetor_resultante / 100.0
    sim_acum = 0.0
    PARA idade, v_antigo EM enumerar(historico_vendas_recentes):
        sim = cosseno_positivo(v, v_antigo / 100.0)
        SE sim > 0.65:
            sim_acum += ((sim - 0.65) / 0.35) * (0.85 ** idade)
    m_nov = max(0.35, 1.0 / (1.0 + 0.45 * sim_acum))

    # 7. Afinidade do comprador + chute de polaridade para Radiação >= 75
    denom = max(1.5, soma_absoluta(v))
    attr_align = produto_escalar(v, comprador.pref_atributos) / denom
    SE montagem.vetor_resultante["radiacao"] >= 75.0:
        attr_align += 0.30 * comprador.pref_atributos["radiacao"]
    instab_norm = montagem.instabilidade_final / 100.0
    linh_extra = comprador.w_linhagem_extra * (m_linh - 1.0)
    m_cli = clamp(
        comprador.peso_funcao[func_prim] * (1.0 + 0.55 * attr_align + 0.45 * comprador.w_instab * instab_norm + linh_extra),
        0.35, 2.15
    )

    bruto_calc = v_efetivo * m_func * m_reac * m_efic * m_linh * m_acab * m_nov * m_cli
    preco_final = arredondar(max(0.10 * v_bruto, bruto_calc), 2)
    RETORNAR Avaliacao(preco_final, m_func, m_reac, m_efic, m_linh, m_acab, m_nov, m_cli, func_prim, funcs_sec)
```

Os dados de cada comprador (`pref_atributos`, `w_instab`, `s_defeito`, `s_limpo`, `w_linhagem_extra`, `peso_funcao`) estão em [clientes-compradores.md](../conteudo/clientes-compradores.md). Casos de teste em [avaliacao-exemplos.md](avaliacao-exemplos.md).

`tanh`, `0.5^c`, `0.85^idade` e a raiz da norma usam as versões só com `+ - × ÷` de [prng-relogio.md](../tecnico/prng-relogio.md), nunca `Math.tanh`/`Math.pow`.

---
Origem: [fórmula](../../pesquisa/1-motor/4.3-formula-e-exemplos.md) · [razões do anti-exploit](../../pesquisa/1-motor/3-avaliacao-e-nomes.md)
