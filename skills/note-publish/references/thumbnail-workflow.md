# Thumbnail and eyecatch workflow

## Modes

### `generate`

Generate a new visual with an available image-generation capability. Prefer generating the background or main visual without long text, then add accurate title text with HTML/CSS, SVG, or another deterministic renderer.

### `template`

Build a reusable composition from the saved palette, typography direction, title area, optional logo, and safe margins. Do not bundle a personal brand. Create the template from the current user's approved assets.

### `source`

Use an approved screenshot, photograph, slide, or other source asset. Confirm ownership or permitted use, crop irrelevant UI or personal information, and add text only when it improves comprehension.

### `ask_each_time`

Choose the most suitable mode for the article and show the proposed direction before generating.

## Design rules

- Final dimensions must be exactly `1280×670`.
- Use one dominant idea and strong subject/background separation.
- Keep essential content away from edges.
- Prefer a short title or keyword. Avoid long generated text and verify every visible character.
- Preserve contrast and readability at feed size.
- Avoid decorative complexity, tiny screenshots, misleading imagery, copied creator identities, and unlicensed assets.
- Do not place membership labels, prices, or logos unless the current user requested them.

## QA

Inspect the final image, not only the generation response.

- dimensions are `1280×670`;
- title spelling is correct;
- subject and text are not clipped;
- contrast works at small size;
- no private data, foreign branding, watermark, or unintended face appears;
- the image accurately represents the article;
- review is complete when `require_review` is true.

If image tooling is unavailable, save a precise eyecatch brief with title, layout, palette, and source asset requirements. Do not pretend an image was created.
