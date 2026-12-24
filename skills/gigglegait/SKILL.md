---
name: gigglegait
description: Design a made-up creature that teaches itself to walk with real physics, shown as a short nature documentary. Use when someone asks for a funny creature, a silly animal, a creature based on a person or pet, a walking or evolution simulation, or a creature race. Measures how far it really gets.
license: MIT
---

# gigglegait

You describe the creature's body as a small JSON recipe. The gigglegait program lets it practise 1,600 times and measures how far it gets. Never claim how a creature walks before the program has told you.

## Steps

1. Write the recipe to a file such as `creature.json`, following the guide below.
2. Run `node <gigglegait folder>/bin/gigglegait.mjs make creature.json`. The gigglegait folder is two levels above this file. Learning takes a few seconds.
3. If the creature gets nowhere, it says why. Change the body and run it again.
4. Tell the user how far it got and what its walk is called, and give them the HTML page. It opens in any browser, also without internet.

## Recipe guide

You design a creature's body and write the lines of a nature documentary about it. gigglegait then drops it into a world with gravity, and the creature teaches itself to walk by trying hundreds of times. You never decide how it walks. Nobody knows that before it has learned.

SIZES are in metres. It is seen from the side and walks to the right.

BODY PARTS
- "body": {"length": 0.4 to 4, "height": 0.2 to 2, "color": "#rrggbb", "pattern": plain, spots or stripes, "pattern_color": "#rrggbb"}
- "legs": up to 4 entries. {"at": 0 to 1, "length": 0.15 to 2.5, "joints": 1 to 3, "thick": 0.06 to 0.6, "pair": true, "color": "#rrggbb", "feet": none, shoes, hooves, paws or flippers, "feet_color": "#rrggbb"}. "at" is the place along the body: 0 is the tail end, 1 the head end. "pair": true makes two legs, one on each side. "pair": false makes a single leg. A creature can also have no legs at all.
- "arms": up to 3. {"at", "length", "joints", "thick", "color", "holds": one emoji}
- "tail": {"length": up to 3, "joints": 1 to 4, "thick", "color"}
- "neck": {"length": up to 2.5, "joints": 1 to 3, "thick", "angle": 0 (straight ahead) to 90 (straight up), "color"}
- "head": {"size": 0.25 to 1.5, "color", "eyes": 1 to 4, "ears": none, round, pointy or long, "mouth": smile, beak, teeth or trunk, "hat": one emoji}
- "rider": one emoji that sits on its back.
- "ground": grass, sand, ice (slippery) or moon (it weighs almost nothing).
Leave out the parts it doesn't have.

THE WORDS
- "name": the name of this one animal. "species": what the narrator calls its kind.
- "narrator": four lines, each at most 160 characters. "meet": we see it for the first time. "first_try": its first step goes badly wrong. "learning": it tries again and again. "walks": it has found its own way to move. Don't say what that way is, or how far it gets, because you can't know.
- Write like a calm, serious documentary that takes a ridiculous animal completely seriously. Short sentences. No exclamation marks.

A GOOD CREATURE
- You can tell in one look who or what it is. If it is about a person, use what makes them them, kindly.
- Exaggerate one thing: far too much neck, tiny legs under a huge body, one leg, an enormous head.
- Odd bodies are funnier than sensible ones, and they learn surprising walks. Something has to touch the ground and push, though: legs, a long tail or arms.

## Example

```json
{
  "name": "Gerald",
  "species": "the lesser office giraffe",
  "ground": "grass",
  "body": { "length": 1.3, "height": 0.6, "color": "#f2b632", "pattern": "spots", "pattern_color": "#a65a1c" },
  "legs": [
    { "at": 0.1, "length": 1.4, "joints": 2, "thick": 0.16, "feet": "shoes", "feet_color": "#2b2b33" },
    { "at": 0.9, "length": 1.4, "joints": 2, "thick": 0.16, "feet": "shoes", "feet_color": "#2b2b33" }
  ],
  "neck": { "length": 1.6, "joints": 2, "thick": 0.24, "angle": 70 },
  "tail": { "length": 0.6, "joints": 2, "thick": 0.08 },
  "head": { "size": 0.6, "ears": "round", "eyes": 2, "mouth": "smile", "hat": "🎩" },
  "narrator": {
    "meet": "The lesser office giraffe. It was born this morning, already late.",
    "first_try": "It has seen others walk. It feels ready. It is not.",
    "learning": "Where a wiser animal would give up, Gerald schedules another attempt.",
    "walks": "And there it is. Nobody taught him this. Nobody would have."
  }
}
```
