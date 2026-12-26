# photo-score

Reads real panel photos with the same prompt as the app and counts what came out right, one line per kind of mistake.

```bash
ANTHROPIC_API_KEY=… pnpm photo-score ~/panel-photos
```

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

"Wrong labels" and "wrong and not marked" should be 0: those are the mistakes a person can miss. Run it before and after changing `packages/photo/src/prompt.ts` or the model.

Every photo is sent to Claude and costs money. Keep the photos out of this repository: it is public, and a panel's labels say a lot about a home.
