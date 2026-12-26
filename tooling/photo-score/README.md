# photo-score

Reads real panel photos with the same prompt as the app and counts what came out right, one line per kind of mistake.

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
pnpm photo-score ~/panel-photos
```

To compare models, read every panel a few times with each. The report adds the cost and time per reading:

```bash
pnpm photo-score ~/panel-photos --runs 5 --models claude-opus-5-6,claude-sonnet-5-6,claude-haiku-5-5
```

A model that declines a photo counts as not read here. The app lets another model take over.

The folder holds, for each panel:

- `hall.jpg`: the panel.
- `hall-labels.jpg` (optional): its list of labels.
- `hall.json`: what is really there. Leave out anything that is empty.

```json
{
  "slotsPerRow": 12,
  "rows": [
    [
      { "slots": 4, "type": "rcd", "rating": "40A 30mA" },
      { "slots": 1, "gap": 1, "rating": "B16", "label": "Kitchen" }
    ]
  ]
}
```

Capitals, accents and punctuation don't count. When more than one reading is right, give a list: `"label": ["Kitchen", "3 Kitchen"]`.

"Wrong labels" and "wrong and not marked" should be 0: those are the mistakes a person can miss. Run it before and after changing `packages/photo/src/prompt.ts` or the model.

Every photo is sent to Claude and costs money. Keep the photos out of this repository: it is public, and a panel's labels say a lot about a home.
