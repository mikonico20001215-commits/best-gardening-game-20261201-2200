# ☀ Sunpatch Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/mikonico20001215-commits/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/mikonico20001215-commits/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original gardening game. You are the gardener of a small sunlit
patch, with one year — forty days across Spring, Summer, Autumn and
Winter — to grow a harvest. Plant seeds, keep the soil wet, watch
strawberries, carrots, tomatoes, corn, sunflowers and pumpkins grow
through four hand-drawn stages, and sell the harvest to buy more
seed. Every crop loves a different season; Winter freezes the ground,
so the year is a plan as much as a garden.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — plain static files
(`game/index.html` + ES modules). Desktop browser, keyboard + mouse.

## How to play

- **1–6** — pick a seed packet (or click one in the toolbar)
- **7** — watering can; **click a plot** to soak its soil
- **Click a plot** — plant · water · harvest what is ripe
- **Space** — end the day; crops grow overnight where the soil is wet
- **X** — sell the harvest basket for coins
- **B** — seed shop; **8** — shovel, to clear a wilted plant
- **WASD / arrows** — walk the gardener; **M** — mute; **R** — restart

Water every day or the soil dries out — two dry days and a plant
wilts. Harvest 45 crops by the end of Winter to win the year.

## Features

- Six crops with different growth times, yields, prices and loved
  seasons; growth you can see, stage by stage, with a ripe glow
- Soil moisture that carries between days, wilting, and a frozen
  Winter that stops all growth
- A living year: blossom petals in Spring, pollen in Summer, falling
  leaves in Autumn, snow in Winter, each with its own palette
- A gardener who walks the beds and carries her watering can, with
  synthesised WebAudio sounds (plant, water, harvest, coins, day
  jingle) and a mute
- Day-end summaries, a seed shop, a harvest goal and a year-end score
