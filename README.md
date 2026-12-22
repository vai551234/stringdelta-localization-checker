# StringDelta Free · Game localization CSV checker

A balance patch changes Blink from 5 tiles to 8. Which translations still say 5? This example compares two UTF-8 translation tables by key, even when their rows move.

[Try the browser checker](https://stringdelta-review.velvetyflare32.chatgpt.site/) · [Work through the four-row example](https://stringdelta-review.velvetyflare32.chatgpt.site/localization-csv/) · [中文教程](https://stringdelta-review.velvetyflare32.chatgpt.site/zh/)

Version 1.1 also checks signed numbers, percentages and common rich-text tags. The new number and markup flags are advisory and do not change CLI exit codes on their own. Review localized separators, ranges, units and intentional changes manually.

## Check a single Godot CSV

[Try the free Godot checker](https://stringdelta-review.velvetyflare32.chatgpt.site/godot/?via=github) if you only have one version. Compare the [broken example](https://stringdelta-review.velvetyflare32.chatgpt.site/godot/broken.csv) with the [fixed example](https://stringdelta-review.velvetyflare32.chatgpt.site/godot/fixed.csv). The Spanish potion still heals 8 instead of 12, the coin counter lost its %d and PLAY has no label.

Use a simple UTF-8 CSV without BOM, one unique key per row and a header like `key,en,es`. Context and plural rows are outside the scope of this checker. Check the result in your game.

## Try it offline

Download this repository as a ZIP, extract it and open **index.html** in desktop Chrome or Edge. Choose **patch-1.csv** as the previous version and **patch-2.csv** as the current version. Replace the built-in eight-row example with both files. Select key, en and zh_CN. No account or upload is needed.

| Key | What changed | Why review it |
| --- | --- | --- |
| skill.blink | 5 tiles became 8 | The translation kept the old distance |
| loot.coins | The source expects {n} | The translated text lacks the counter |
| map.harbor | The new target is blank | The previous translation disappeared |

Switch to es. Only skill.blink remains as an informational source edit. A changed translation can still be wrong, so have a person check it.

## Run it from the command line

Use a recent Node.js version. No npm install is needed. The CLI prints keys and flags as JSON. Keep logs private if your keys are confidential.

~~~sh
node test.cjs
node check.cjs patch-1.csv patch-2.csv key en es
node check.cjs patch-1.csv patch-2.csv key en zh_CN
~~~

The final example intentionally exits with 1. Use the exit codes to decide when a build needs review.

| Exit | Meaning |
| --- | --- |
| 0 | No blocking findings. Added, removed and changed entries may still appear. |
| 1 | Unchanged translation after a source edit, missing target, empty source or token mismatch |
| 2 | Invalid input, duplicate keys, wrong arguments or missing file |

Use one unique key per row. The file extension .tsv selects tab separation. Other inputs are read as comma CSV. Maximum 8 MiB, 50,000 data rows and 200 columns per file. Placeholder checks are heuristic. Review escaping, complex plurals, nested ICU syntax and meaning manually. No Excel or JSON support.

## 中文快速上手

下载并解压仓库，用桌面浏览器打开 index.html，依次载入两份 patch 样表。选择 key、en 和 zh_CN，会发现漏译、变量缺失、闪现距离未同步三项问题。切换到 es，只留下原文改动提示。命令行脚本无需安装依赖，可在本地检查自己的表格。

## Scope

The checker, sample files and CLI here are free to use for project reviews. For teams sending spreadsheets to translators, [StringDelta Pro](https://vai551234.itch.io/stringdelta-pro) adds task export and guarded merging into a new copy. The free browser app previews that workflow on one fictional row.

Generative AI was used to produce the software and documentation. The checks run locally without an AI service.
