# gigglegait

**Describe a creature to any AI and watch it teach itself to walk.**

**[Open gigglegait](https://ravistakumar.github.io/gigglegait/)** on your phone or computer. Nothing to install, no account.

[![A giraffe tries to walk and falls over. Then someone types an idea into gigglegait and taps their AI, and the AI writes a small recipe. They come back and tap once to paste the answer. A round grey creature called Monday falls over, practises, and learns to walk. Then they give it four legs, a top hat and a long neck by hand, and the new body beats the old one in a race.](docs/film.gif)](docs/film.mp4)

<sub>42 seconds, no sound. [Sharper video](docs/film.mp4). The page is real, and the walks are shown faster than they happen. The chat is a mock-up, and its answer is [one of the examples](examples/monday.json).</sub>

Your brother who is always late. Your cat. Monday. Your AI designs the body and writes the narrator's lines. gigglegait builds it with real physics and lets it practise 1,600 times. Nobody animates the walk: the early tries end in a heap, and it works out the rest by itself.

At the end you get a short nature documentary, a distance and a name for the walk it invented. Save it as a video to send to someone, or make a second creature and race the two.

## Make one

1. [Open gigglegait](https://ravistakumar.github.io/gigglegait/).
2. Say who it is and tap **ChatGPT**, **Claude** or **Gemini**. Your request is copied and the chat opens: paste it there and send it. Any other chatbot works too. The answer looks like code. That is right: copy all of it.
3. Come back, press **Paste the answer**, then press the yellow **Teach … to walk** button.

No chatbot at hand? Pull the head, body or tail of any creature on the page, tap it for a new hat, coat or legs, or press **Surprise me**. After it has walked, press **Change it** and race the new body against the old one.

The whole app is one file, so you can also keep it: open [`gigglegait.html`](gigglegait.html) here on GitHub, press the download button, and open the saved file on your computer. It works offline. gigglegait itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into.

![Gerald the giraffe falls over, practises in a crowd of copies of himself, and trots 58.5 metres](docs/demo.gif)

## How it works

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[gigglegait<br/>builds a body that can move]
    C -->|good| D[Watch it learn to walk]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## Let your AI agent do all of it

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "gigglegait": { "command": "node", "args": ["/path/to/gigglegait/bin/gigglegait.mjs", "mcp"] }
  }
}
```

Then say "make a creature out of my cat and teach it to walk". The page lands in a `gigglegait` folder in your home folder.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/gigglegait/SKILL.md`](skills/gigglegait/SKILL.md).

**Scripts:**

```bash
node bin/gigglegait.mjs make examples/monday.json
```

It exits with 0 when the creature can walk and 1 when the recipe needs changes, and says which. `--json` prints the same as data.

## What a recipe looks like

<details>
<summary>See a complete example</summary>

This is all the AI has to write:

```json
{
  "name": "Monday",
  "species": "the common Monday",
  "ground": "grass",
  "body": {"length": 1.5, "height": 1.35, "color": "#6f7f95", "pattern": "stripes", "pattern_color": "#5a687c"},
  "legs": [{"at": 0.5, "length": 0.6, "joints": 2, "thick": 0.22, "feet": "shoes", "feet_color": "#23262e"}],
  "arms": [{"at": 0.7, "length": 1.15, "joints": 2, "thick": 0.13, "holds": "☕"}],
  "head": {"size": 0.6, "color": "#8493a8", "eyes": 1, "ears": "none", "mouth": "teeth"},
  "narrator": {
    "meet": "The common Monday. It arrives every week, and no one has ever seen it coming.",
    "first_try": "Before its first coffee, the Monday is not aware that it has legs.",
    "learning": "It is still trying. That is, in the end, what a Monday is.",
    "walks": "Slowly, heavily, it moves forward. And behind it, already, there is another."
  }
}
```

Legs can have up to three joints. Creatures can also have arms that hold things, a neck, a tail, a hat and a passenger, and they can live on grass, sand, ice or the moon. The full format is in the [guide the AI reads](skills/gigglegait/SKILL.md), and there are five creatures to start from in [`examples`](examples).

</details>

## Good to know

- **Will it always walk?** No. Of 100 completely random bodies, 91 got at least 2 metres in 10 seconds. If yours doesn't, the page says why and writes a fix request for your AI. You can repeat the count with `node scripts/random.mjs`.
- **Is it real learning?** Yes, a simple kind called an evolution strategy. Each creature has a handful of habits, such as how far each leg swings and when. It tries small changes and keeps what gets it further. There is no AI model inside.
- **Same creature, same walk.** The physics gives the same result in every browser, so a shared creature does exactly what it did on your screen.
- The world is flat and seen from the side, and the muscles are generous. Don't use it to design a real robot.

## Licence

[MIT](LICENSE). The creatures you make are yours.
