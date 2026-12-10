# ORIENTAÇÕES — Defesa da Muralha

Jogo cooperativo de live do TikTok: **a live inteira defende a muralha** contra hordas de zumbis que sobem o cânion.
Abra no celular, em pé (9:16). Pensado para o Samsung Galaxy A17.

## 1. Como conectar à live (igual ao Luna vs Bolt)
1. Abra o link. Aparece a tela de entrada.
2. Preencha **seu @ do TikTok** e a **chave da API do Euler Stream** → **🔗 Conectar à live e começar**.
   - O @ e a chave ficam salvos só neste aparelho (se você já usou o Luna vs Bolt neste celular, ele aproveita o @ e a chave salvos lá).
3. **▶ Só testar (sem live)**: abre o modo teste com público simulado e a barra de teste embaixo.
4. **Usar TikFinity em vez disso** (no PC): abre o painel ⚙ na parte do TikFinity (programa aberto, porta 21213).

Na tela do jogo: **⚙** (canto de cima, à esquerda) abre as configurações; a bolinha ao lado fica **verde** quando está conectado.
O **🤖** pequeno no canto de baixo, à direita, liga/desliga o simulador. No PC, a tecla **S** abre/fecha o painel.
Os botões somem sozinhos depois de 4 s sem tocar na tela (toque para voltarem).

## 2. Como o público joga
| O que o público faz | O que acontece |
|---|---|
| **Comenta qualquer coisa** (ou `entrar`) | vira um **soldado** com o nome (e a foto) em cima da cabeça, no chão do cânion |
| **Curtida** | o soldado dá um **tiro na hora**, ganha **XP** e chama **reforços**: soldados temporários com o nome de quem curtiu caem de paraquedas e lutam por 30 s (muitas curtidas = um pelotão; tem limite para não pesar) |
| **Presente** | dispara as **armas pesadas** (tabela abaixo) e dá XP |

Ninguém precisa escolher time: todos defendem juntos.

## 3. Patentes e armas (sobe por mérito: dano + curtidas)
Cada 2 níveis a arma pessoal troca, com aumento real de poder:
| Nível | Arma | Onde luta |
|---|---|---|
| 1–2 | 🔫 Fuzil | chão do cânion (trincheiras/barricadas), renasce rápido |
| 3–4 | 💥 Escopeta automática | chão |
| 5–6 | ⚙️ Metralhadora leve | chão |
| 7–8 | 💣 Lança-granadas | **sobe para o piso 2 da muralha** |
| 9–10 | 🔥 Lança-chamas | piso 2 |
| 11+ | 🚀 Bazuca | piso 2 |

Patentes: Recruta, Soldado, Cabo, 3º/2º/1º Sargento, Subtenente, Aspirante, 2º/1º Tenente, Capitão, Major, **Comandante (nível 13)**, Tenente-Coronel, Coronel, Generais e Marechal.

## 4. Armas fixas da muralha (atiram sozinhas)
- **Piso 1 (degrau de baixo)**: torretas automáticas e morteiros leves, **ligados desde o começo**, cobrindo quem está no chão.
- **Piso 2**: **super metralhadoras**, ligam quando o **primeiro jogador chega ao nível 7**.
- **Topo**: **obuseiros + lançador múltiplo de foguetes**, ligam quando o **primeiro jogador vira Comandante (nível 13)**.
- Presente em arma ainda desligada **liga ela por alguns segundos**.

## 5. Presentes (pelo valor em moedas de UMA unidade; vale qualquer presente da faixa)
| Faixa | Exemplo | O que faz |
|---|---|---|
| 1–9 | 🌹 Rosa | rajada da **.50 do parapeito** (liga as super metralhadoras por uns segundos) |
| 10–99 | 🧴 Perfume | **barragem de morteiros** / lança-granadas |
| 100–499 | 🎉 Confete | **obuseiros + mísseis anticarro + o campo minado explode** |
| 500–999 | 💸 Pistola de dinheiro | **bateria completa**: obuseiros, foguetes, drones e **holofotes** |
| 1000+ | 🦁 Leão | **ataque supremo**: chuva de foguetes + **ataque aéreo** (jatos) em **câmera lenta** |

- Combos (presente repetido) **x5 / x10 / x15 / x20** deixam o efeito maior, com “COMBO xN” na tela.
- O dano de cada faixa é fixo (sempre o mesmo para a mesma faixa); os efeitos são enfeite por cima.
- O dano conta para o **ranking** e para a **patente** de quem mandou.
- **Faixa dos PRESENTES** (embaixo, acima do ranking): uma caixinha por faixa (emoji + nome + ação, sem valores), passando da esquerda para a direita; uma volta e 30 s de pausa. A caixinha acende quando aquele presente chega.
- **Cartão de quem mandou**: foto + nome + presente + **xN**, atravessa a tela em 10 s (até 3 ao mesmo tempo; repetido só aumenta o xN).
- Nenhum texto do jogo pede presente.

## 6. Ondas e dificuldade
- Zumbis: **comuns**, **corredores** (rápidos), **brutamontes** (grandes e resistentes) e o **chefe mutante a cada 5 ondas**.
- Eles sobem o cânion e precisam quebrar as barreiras na ordem: **arame farpado → ouriços tchecos → sacos de areia** (cada uma com vida). Quando os sacos de areia caem, os soldados do chão **recuam para as trincheiras junto à muralha**. Depois disso os zumbis atacam a muralha.
- **Força da horda = 95% do poder de fogo dos defensores** (jogadores + reforços + armas fixas ligadas), recalculada a cada onda; o chefe vem acima disso. A cada onda a horda aguenta um pouco mais de tempo de fogo, então fica difícil aos poucos (mas dá para vencer, ainda mais com curtidas e presentes).
- Entre as ondas os soldados consertam metade das barreiras e 8% da muralha.
- **Bots**: com a live vazia/fraca, até 8 soldados sem nome ajudam; cada jogador de verdade toma o lugar de um. Bots não entram no ranking nem na força da horda (dá para desligar em ⚙ → Bots e simulador).

## 7. Muralha e fim da partida
- A muralha racha com **75%, 50% e 25%** de vida (rachaduras, ameias quebrando, fumaça e fogo).
- Quando cai: a horda invade a vila, aparece **“A muralha caiu na onda X”**, os **3 melhores defensores** e o **recorde** (salvo no aparelho). Recomeça sozinho em ~15 s.
- As patentes continuam na próxima partida; o dano do ranking zera. Para zerar tudo: ⚙ → Partida → **Zerar recorde e patentes**.

## 8. Câmera
Fica no centro da muralha olhando o cânion e passeia **180°** devagar (penhasco esquerdo → cânion → penhasco direito e volta). Dá um zoom curto nos eventos grandes. No começo de algumas ondas mostra a muralha **de frente** por 4 s (dá para desligar em ⚙ → Tela).

## 9. Configurações (⚙)
Outros jogos · Presentes recebidos (histórico, baixar planilha, apagar) · Live (Euler): status, trocar conta, **Sair do jogo** · TikFinity · Bots e simulador · Som (volume, efeitos, música) · Tela (qualidade automática começa no máximo e baixa se ficar abaixo de ~45 fps; mostra o fps) · Depuração (log de eventos) · Partida (recomeçar, zerar recorde) · Como usar.

## 10. Modo teste (barra embaixo)
J comentário · P +10 soldados · L 50 curtidas · U subir nível · 1 Rosa · 2 Perfume · 3 Confete · 4 Pistola de dinheiro · 5 Leão · Combos x5/x10/x15/x20 · B chefe · W dano na muralha · F muralha cai · N próxima onda · A simulação. “▾ teste” recolhe a barra.
