# OpenVez brand guide

[Português](README.pt-BR.md) · [Illustrated guide in Portuguese](OpenVez-Guia-de-Marca.pdf) · [Mission, vision and products](institutional.md)

![OpenVez](assets/openvez.svg)

**Your turn. At your own pace.** Use **Sua vez. No seu tempo.** in Brazilian Portuguese. Write OpenVez as one word, with uppercase O and V. Give the full product name on first mention, such as OpenVez Talk. My Turn is the Talk prototype, called Minha Vez in Brazil.

## Logo and illustration

- Use the [primary logo](assets/openvez.svg) on white or the pale blue surface. Use the [light version](assets/openvez-on-navy.svg) on navy. Preserve proportions and colors.
- Leave one quarter of the mark height clear on all sides. Use a minimum width of 120 px for the full logo or 24 px for the standalone [mark](assets/mark.svg).
- Use the [blue bird](assets/mascot.png) to illustrate everyday situations. The [Listen illustration](assets/listen.png) shows a captioned conversation. Avoid infantilizing people, obscuring words or using the mascot as the only instruction.
- When the visible name is adjacent, give the mark empty alt text. A linked logo on its own needs an accessible name such as “OpenVez home”. Describe the action in informative illustrations.

## Main palette

| Use | Token | HEX |
| --- | --- | --- |
| Headings | `--ov-ink` | `#0B2047` |
| Body text | `--ov-body` | `#293E5E` |
| Primary action | `--ov-action` | `#0958EE` |
| Focus | `--ov-focus` | `#094ED3` |
| Surface | `--ov-surface` | `#FFFFFF` |
| Soft background | `--ov-soft` | `#EAF4FF` |
| Decorative divider | `--ov-line` | `#DBE6F4` |
| Sky, illustration | `--ov-sky` | `#17ACFF` |
| Sun, highlight | `--ov-sun` | `#FFCD23` |

White on action blue measures 5.77:1. Navy on white measures 16.01:1. Use navy on yellow (10.68:1). White on yellow measures only 1.50:1.

## Initiative colors

| Name | Text | Background | Decorative edge | Text contrast |
| --- | --- | --- | --- | --- |
| OpenVez Talk | `#095BDF` | `#E9F5FF` | `#D2EAFF` | 5.31:1 |
| OpenVez Sight | `#7044D1` | `#F1EDFF` | `#E6DDFF` | 5.32:1 |
| OpenVez Voice | `#007C6D` | `#E4F9F3` | `#C6F0E7` | 4.66:1 |
| OpenVez Memory | `#A64E00` | `#FFF3DE` | `#FFEBC5` | 5.15:1 |
| OpenVez Care | `#BA2859` | `#FFEEF2` | `#FFDCE6` | 5.31:1 |
| OpenVez Listen | `#006579` | `#E1F8FE` | `#BDEBF5` | 6.07:1 |
| OpenVez Core | `#354EC9` | `#E9F0FF` | `#D7E3FF` | 5.96:1 |

The ratios above assume opaque colors and use unrounded values for the threshold check. Target at least 4.5:1 for regular text and 3:1 for essential visual control cues. Decorative edges alone cannot convey state. Include a visible name, shape and focus indicator.

## Type and interaction

Use Nunito 700 for headings and cards. Use DM Sans 400 and 700 for body text and controls. Start with 1.0625 rem body text, 1.55 line height and a 2.125 rem heading. Support text enlargement to 200% without clipping. Fall back to system fonts when local files fail.

Use a 4 px spacing unit, a minimum 48 × 48 CSS px target, 16 px control radii and 28 px card radii. On light surfaces use a 3 px focus outline with a 5 px offset. Use a light outline on dark backgrounds. Test keyboard access, screen readers, high contrast and reduced motion.

**Review example.** Ask “Is this what you want to say?” and show “I want to drink water.” Offer “Confirm message”, “That’s not it” and “More time”. A “No” reply is a separate message. After confirmation the person chooses whether to play the sentence. Keep the text visible if audio fails.

## Implementation

[JSON](tokens.json) defines colors and sizes. Import the [CSS](tokens.css) together with its fonts folder. Use `data-ov-product="talk"` on the component, `data-ov-contrast="high"` on the root, `.ov-focus` for controls on light surfaces and `.ov-motion` on optional animations. Preserve the initiative name when contrast settings override colors.

[Nunito · OFL](fonts/LICENSE-Nunito.txt) · [DM Sans · OFL](fonts/LICENSE-DMSans.txt) · [WCAG 2.2 · 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [WCAG 2.2 · 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
