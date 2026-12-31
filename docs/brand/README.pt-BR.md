# Guia de marca do OpenVez

[English](README.md) · [Guia ilustrado](OpenVez-Guia-de-Marca.pdf) · [Institucional](institutional.md)

![OpenVez](assets/openvez.svg)

**Sua vez. No seu tempo.** Em inglês, use **Your turn. At your own pace.** Escreva OpenVez, com O e V maiúsculos e sem espaço. Use o nome completo na primeira referência, como OpenVez Talk. Minha Vez é o protótipo do Talk. A versão em inglês se chama My Turn.

## Assinatura e ilustração

- Use a [assinatura principal](assets/openvez.svg) sobre branco ou gelo. A [versão clara](assets/openvez-on-navy.svg) foi preparada para o fundo marinho. Preserve proporção e cores.
- Mantenha uma área livre equivalente a um quarto da altura do símbolo em cada lado. Use pelo menos 120 px de largura para a assinatura ou 24 px para o [símbolo](assets/mark.svg) sozinho.
- O [pássaro azul](assets/mascot.png) acompanha situações do dia a dia. A [ilustração do Listen](assets/listen.png) mostra uma conversa com legendas. Evite infantilizar a pessoa ou encobrir o texto. Não use o mascote como única instrução.
- Se o nome já estiver ao lado da imagem, aplique texto alternativo vazio. Para uma assinatura que funciona como link, use “OpenVez, início”. Se uma ilustração mostra informação essencial, descreva a ação.

## Paleta principal

| Uso | Token | HEX |
| --- | --- | --- |
| Títulos | `--ov-ink` | `#0B2047` |
| Texto | `--ov-body` | `#293E5E` |
| Ação principal | `--ov-action` | `#0958EE` |
| Foco | `--ov-focus` | `#094ED3` |
| Superfície | `--ov-surface` | `#FFFFFF` |
| Fundo leve | `--ov-soft` | `#EAF4FF` |
| Divisória decorativa | `--ov-line` | `#DBE6F4` |
| Céu, ilustração | `--ov-sky` | `#17ACFF` |
| Sol, destaque | `--ov-sun` | `#FFCD23` |

Branco sobre azul tem contraste de 5,77:1. Marinho sobre branco tem 16,01:1. Use marinho sobre amarelo (10,68:1). Branco sobre amarelo fica em 1,50:1 e prejudica a leitura.

## Cores por iniciativa

| Nome | Texto | Fundo | Contorno decorativo | Contraste de texto |
| --- | --- | --- | --- | --- |
| OpenVez Talk | `#095BDF` | `#E9F5FF` | `#D2EAFF` | 5,31:1 |
| OpenVez Sight | `#7044D1` | `#F1EDFF` | `#E6DDFF` | 5,32:1 |
| OpenVez Voice | `#007C6D` | `#E4F9F3` | `#C6F0E7` | 4,66:1 |
| OpenVez Memory | `#A64E00` | `#FFF3DE` | `#FFEBC5` | 5,15:1 |
| OpenVez Care | `#BA2859` | `#FFEEF2` | `#FFDCE6` | 5,31:1 |
| OpenVez Listen | `#006579` | `#E1F8FE` | `#BDEBF5` | 6,07:1 |
| OpenVez Core | `#354EC9` | `#E9F0FF` | `#D7E3FF` | 5,96:1 |

Os valores correspondem às cores opacas indicadas e foram calculados antes do arredondamento. Adote pelo menos 4,5:1 para texto comum e 3:1 para informação visual indispensável em controles. Os contornos decorativos não bastam para sinalizar estado. Use também nome, forma e foco visível.

## Tipografia e interação

Use Nunito 700 em títulos e cartões, DM Sans 400 e 700 no texto e nos botões. Comece com 1,0625 rem para o corpo, entrelinha de 1,55 e título de 2,125 rem. Permita ampliação de 200% sem cortar texto. A família de sistema é a alternativa quando as fontes locais falham.

Use unidades de 4 px, áreas de toque de pelo menos 48 × 48 px e cantos de 16 px em controles e 28 px nos cartões. Em fundos claros, o foco tem espessura de 3 px e afastamento de 5 px. Sobre fundos escuros, prefira contorno claro. Teste teclado, leitor de tela, alto contraste e redução de movimento.

**Exemplo de revisão.** “É isso que você quer dizer?” acompanha “Quero beber água.” As ações são “Confirmar mensagem”, “Não foi isso” e “Mais tempo”. A resposta “Não” é uma mensagem independente. Ao confirmar, a pessoa decide se quer ouvir a frase. Se o áudio falhar, mantenha a mensagem escrita.

## Implementação

O [JSON](tokens.json) declara as cores e as medidas. Importe o [CSS](tokens.css) com a pasta de fontes. Use `data-ov-product="talk"` no componente, `data-ov-contrast="high"` na raiz, `.ov-focus` em controles sobre fundo claro e `.ov-motion` nas animações opcionais. A troca de tema deve preservar os rótulos das iniciativas.

[Nunito · OFL](fonts/LICENSE-Nunito.txt) · [DM Sans · OFL](fonts/LICENSE-DMSans.txt) · [WCAG 2.2 · 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [WCAG 2.2 · 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
