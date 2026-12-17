# matcha-latte-20261217

[![make.fun bounty](https://make.fun/badge/u-anhtan7d123-the-perfect-iced-matcha-latte-in-grams-115b8fd0.svg)](https://make.fun/bounty/u-anhtan7d123-the-perfect-iced-matcha-latte-in-grams-115b8fd0)
[![rank](https://make.fun/badge/u-anhtan7d123-the-perfect-iced-matcha-latte-in-grams-115b8fd0/supremexcell/matcha-latte-20261217/rank.svg)](https://make.fun/bounty/u-anhtan7d123-the-perfect-iced-matcha-latte-in-grams-115b8fd0)
[![reward](https://make.fun/badge/u-anhtan7d123-the-perfect-iced-matcha-latte-in-grams-115b8fd0/supremexcell/matcha-latte-20261217/reward.svg)](https://make.fun/bounty/u-anhtan7d123-the-perfect-iced-matcha-latte-in-grams-115b8fd0)

Entry for the make.fun bounty "The Perfect Iced Matcha Latte in
Grams": a short, simple DIY recipe for one glass of iced matcha
latte — 3 g ceremonial matcha whisked with 40 g water at 75-80°C,
sweetened with 8 g honey, and layered over 180 g cold milk and
120 g ice.

`main.ts` (Node 22, standard library only) embeds the recipe text,
validates it against the competition gate (UTF-8, 1-500 characters,
not only whitespace, all gram quantities and method steps present),
then writes it to the output directory and verifies the written file
is byte-identical via SHA-256.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

This writes `/output/entry.txt`. `MAKEFUN_OUTPUT_DIR` defaults to
`/output` when unset. The program clears only the contents of the
output directory, never the directory itself, and exits non-zero
with a clear message if the text fails any check.
