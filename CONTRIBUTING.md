# Contributing

New example creatures, body parts and places to walk are the most welcome contributions.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/physics.js` is the whole physics engine: stiff bones, joints with motors, and the ground. It has its own `sin`, because `Math.sin` is not exactly the same in every browser, and then shared creatures would walk differently.
- `src/core/creature.js` turns a recipe into bones and habits into movement. `src/core/learn.js` finds better habits. `src/core/report.js` names the walk from what was measured.
- `src/core/prompt.js` is what every AI reads. If you add a body part, explain it there and draw it in `src/web/scene.js`.
- `src/web` is the page. `npm run build` joins everything into `gigglegait.html` and refreshes `skills/gigglegait/SKILL.md`. Commit both.
- `npm test` lets all five examples learn from the start, which takes about 20 seconds.
- If you change the physics, creatures in old links will walk differently. Say so in the pull request.

If a creature gets stuck, shakes or falls through the ground, please open an issue with the recipe.
