# OpenVez brand guide

![OpenVez](assets/openvez.svg)

Write **OpenVez** as one word. Use the full [product name](institutional.md) on first mention. The English tagline is “Your turn. At your own pace.” Keep translations in the portal.

## Everyday examples

Someone exploring OpenVez may be looking for support for a child, parent, friend or student. Show what happens between people, what gets in the way and whose choice changes the outcome. Avoid assuming who is reading, promising recovery or using real personal details. Address the person making the choice directly during a turn. Keep their own words in the first person.

## Artwork

- Use the [primary logo](assets/openvez.svg) on white or pale blue and the [light logo](assets/openvez-on-navy.svg) on navy. Preserve proportions and colors.
- Leave a quarter of the mark's height clear on each side. Minimum widths are 120 px for the logo and 24 px for the [mark](assets/mark.svg).
- Give a standalone home link an accessible name. Use empty alt text when the name is already visible. Describe the action in an informative [illustration](assets/listen.png). Keep instructions readable without the [mascot](assets/mascot.png).

## Product illustrations

The [catalog artwork](../../apps/portal/assets/products/) pairs each product with a distinct action. OpenVez Learn shows an airplane beside the letter A, which works in both portal languages. OpenVez Focus shows a checklist and a timer. The timer is illustrative. My Turn never times out a choice.

Use the product identifiers in [tokens.json](tokens.json) for the eight public product palettes. Keep the additional developer palette and illustration in the documentation. Learn uses amber, Focus uses green and Memory uses coral. Keep names and availability visible without relying on color. The [infographics](institutional.md#infographics) use the catalog captions. The featured Talk card pairs a personal message with a child’s difficulty communicating through speech. Its shorter print caption quotes the message. Each proposal opens with a situation that makes the barrier clear. Explain what could help, who decides and what the family could do together. Follow the [regeneration instructions](../portal.md#update-the-infographics) when changing them.

## Controls

Use the [design tokens](tokens.json) and [CSS](tokens.css) with the local fonts. Select a product with `data-ov-product="talk"` and high contrast with `data-ov-contrast="high"`. Keep a visible text label for each choice.

| Element            | Guidance                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Headings and cards | Nunito 700. Start headings at 2.125 rem.                                                                                     |
| Body and controls  | DM Sans 400 or 700, 1.0625 rem, 1.55 line height. Fall back to system fonts.                                                 |
| Targets            | At least 48 × 48 CSS px. Use 4 px spacing increments.                                                                        |
| Focus              | Use `.ov-focus` on light surfaces and a light outline on dark ones. Keep a 3 px outline with a 5 px offset.                  |
| Contrast           | Use at least 4.5:1 for text and 3:1 for essential controls. Navy on yellow gives 10.68:1. White on yellow gives only 1.50:1. |

Try the [board controls locally](../../apps/web/README.md). Check keyboard focus, screen readers, forced colors, reduced motion and text enlarged to 200%. Pair colors with text or shape.

See the [license scope](../../README.md#license) before reusing artwork or fonts.
