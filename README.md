# PairRate

Annotate AI answers in your browser: score one reply, or compare two, and export the results for evaluation or training data.

**Try it:** https://luigev-ctrl.github.io/pairrate/ (click **Load sample**)

- Scores 1–5 for accuracy, following instructions, helpfulness and safety
- Issue tags such as factual error, made-up information or wrong language
- A/B preference and a comment
- Opens JSONL, JSON and CSV; exports JSONL
- No server, no install, no dependencies. Your data is never uploaded.

## Input

One task per line. Use `response` for a single answer, or `response_a` and `response_b` for a comparison. Other fields, such as `id` or `model`, are kept in the export. Do not use a field called `annotation`: the export overwrites it.

```json
{"id": 1, "prompt": "What is 2+2?", "response_a": "4", "response_b": "5"}
```

CSV needs a header row with the same names.

## Keys

`←` `→` previous or next task, `1`–`5` preference (1 = A much better, 5 = B much better).

To change the criteria or tags, edit the top of `core.js`.

## Run locally

Open `index.html`. Tests need Node.js 18 or later:

```
node --test
```

Work is autosaved in this browser's local storage. Export regularly, and clear site data on a shared computer.

## License

MIT
