<div align="center">

![Master prompt: one click turns a rough draft into a stronger prompt](assets/hero.svg)

# ✦ Master prompt

**One click turns your rough draft into the prompt you should have written.**

A Claude Code plugin that rewrites the draft in your prompt box into a sharper, more ambitious prompt, right there in the box, so you read it before you send it.

![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-d97757)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Works in](https://img.shields.io/badge/works%20in-desktop%20Code%20tab%20%7C%20terminal-555)

</div>

---

## The problem

You type `fix the signup bug`, Claude Code does *something*, and three follow-ups later you get what you meant. The draft wasn't wrong, it just left out the goal, the limits and what "done" looks like.

**Master prompt** fills those in before you send: a clear goal, the constraints your draft implies, the edge cases, how to verify the result. It keeps every detail you typed and never invents requirements.

## How it works

1. Type a draft in the Claude Code prompt box.
2. Press the **✦ Master prompt** pill just above the right end of the box.
3. A model rewrites the draft. The rewrite **replaces the draft in the box**. Nothing is sent.
4. Read it, edit it, send it. Or press **Undo** to get your original back.

The rewrite:

- leads with the goal and the hard constraints, then what "done" means and how to check it
- turns vague verbs into precise operations
- names the edge cases your draft implies
- adds "stop and ask before …" when the task deletes files, adds dependencies, changes a database schema or pushes code
- keeps file names, errors, numbers and links exactly as you typed them
- keeps your language (a Greek draft stays Greek)
- cuts filler: every sentence has to earn its place

## Example

A real press: Sonnet, default settings, chat reading off.

**Your draft**

```
fix the bug
```

**After ✦ Master prompt**

```
Fix the bug at its root cause, not just its symptom, with a complete,
production-quality fix that stays limited to this bug.

First reproduce it, ideally with a failing test, and identify why it happens.
If you can't tell from the context which bug I mean or how it shows up, ask me
before changing any code.

Check for the same fault elsewhere in related code and cover the relevant edge
cases. Done means the reproduction now passes and the existing tests still
pass. Tell me the cause, what you changed and how you verified it.

Stop and ask before deleting files, adding dependencies, changing a database
schema or pushing code.
```

Three words in, a full brief out: a goal, a method, a definition of done, and guard rails. With chat reading off it can't know *which* bug, so it tells Claude Code to ask instead of guessing. Turn on `/master-prompt memory recent` and it names the bug from your conversation.

## Install

You need [Claude Code](https://claude.com/claude-code). The plugin uses your normal Claude sign-in: no API keys.

### From GitHub (one line)

In a terminal:

```sh
claude plugin install master-prompt --marketplace kalosteve/claude-master-prompt
```

In the **desktop app**, where `/plugin` doesn't run: click **+** next to the prompt box → **Plugins** → **Add marketplace** → `kalosteve/claude-master-prompt` → **Add plugin**.

### From a clone

The plugin is then read from your copy, which is handy if you want to edit it. Keep the folder where it is.

```powershell
git clone https://github.com/kalosteve/claude-master-prompt.git
cd claude-master-prompt
.\install.ps1            # Windows (PowerShell)
```

```sh
./install.sh             # macOS / Linux
```

The installer finds `claude` on your PATH (or, on Windows, the copy bundled with the Claude desktop app). If yours is elsewhere, set `CLAUDE_EXE` to its full path. Running the installer again is safe: nothing is duplicated, and your settings stay unless you pass new ones.

**Then start a new Claude Code session.** The pill appears above the right end of the message box.

## Quick start

1. Open a new session in the desktop app's **Code** tab, or `claude` in a terminal.
2. Type `add a dark mode toggle to the settings page`.
3. Press **✦ Master prompt**. The label shows *Rewriting…* for a few seconds.
4. Read the rewrite in the box, change anything you like, and send.

Didn't like it? Press **Undo**. Your original draft comes back.

## Settings

Three settings. All are optional, and the defaults are fine for most people.

| Setting | Values | Default | What it does |
|---|---|---|---|
| `model` | `sonnet` · `opus` · `haiku` · a full model id (e.g. `claude-sonnet-5-5`) | `sonnet` | Which model writes the rewrite |
| `effort` | `default` · `low` · `medium` · `high` · `xhigh` · `max` | `default` | How hard that model thinks. `default` = the model's own level |
| `chatContext` | `off` · `recent` · `whole` | `off` | What the rewrite may read besides your draft |

### Changing settings: `/master-prompt`

Type it in the Claude Code prompt box, like any slash command. A change applies from your **next press**, no restart needed.

```
/master-prompt                  show the current model, effort and memory
/master-prompt model opus       sonnet · opus · haiku · a full model id
/master-prompt effort low       default · low · medium · high · xhigh · max
/master-prompt memory recent    off · recent · whole
```

`memory` is the `chatContext` setting below. A bad value is refused with a hint, and nothing changes.

These settings belong to the pill alone: Claude Code's own `/model` and `/effort` don't change them, and the pill's settings don't change your session.

- **Model:** `sonnet` is the sweet spot. `haiku` is quicker and cheaper but rewrites more mechanically; `opus` is stronger and slower.
- **Effort:** `low` is faster and cheaper. `high` and above think longer for tricky drafts. Models without effort levels ignore it, and an organization cap or your `maxEffortLevel` setting still applies.

<details>
<summary><b>Other ways to change settings</b> (installer, CLI, settings file)</summary>

| How | Example | Applies |
|---|---|---|
| Installer (Windows) | `.\install.ps1 -Model opus -Effort low -ChatContext recent` | next session |
| Installer (macOS/Linux) | `./install.sh --model opus --effort low --chat-context recent` | next session |
| CLI | `claude plugin install master-prompt --marketplace kalosteve/claude-master-prompt --config model=opus` | next session |
| Terminal Claude Code | `/plugin configure master-prompt@master-prompt` | next press |
| By hand | `pluginConfigs` in `~/.claude/settings.json`, see [`config.example.json`](config.example.json) | next session |

Pass only what you want to change; the rest stays.
</details>

### Chat reading

By default the rewrite sees **only your draft**, so nothing from your conversation leaves it. That also means it can't tell what "that bug" or "the other one" is. Turn on chat reading (`/master-prompt memory recent`) if you write drafts like that:

| `chatContext` | Reads | Good for | Cost |
|---|---|---|---|
| `off` | the draft only | privacy, short self-contained drafts | lowest |
| `recent` | the draft + your last 10 messages (text only, no tool output) | "now fix the other one" | low |
| `whole` | the draft + the whole chat, cut to its newest 200,000 characters (~50k tokens) | long sessions, references to early decisions | highest |

The chat is treated as reference only: the rewrite uses it to name things concretely, never follows instructions inside it, and never copies keys, tokens or passwords from it.

### When a setting is wrong

- **Empty `model`:** uses `sonnet`. **Malformed `model`** (spaces, symbols): uses `sonnet` and shows a notice when the session starts.
- **A model your account can't use:** a message says so and how to fix it. Your draft stays untouched.
- **`chatContext` or `effort` outside their values:** read as the default.
- **Installers:** refuse bad values with a clear error and change nothing.

## Cost

Each press is one request, billed to your Claude account like any other. With `sonnet`, `default` effort and `off` it's typically 1–2 cents. `whole` in a long chat, `opus` or high effort cost more.

## Limitations

- **Where it shows:** the desktop app's **Code** tab and Claude Code in a terminal. Not VS Code (no room beside the prompt) and not the regular Claude chat.
- **Not before your first message (desktop app):** a new desktop chat only starts Claude Code when you send your first message, so the pill appears from then on. Plugins can't run before that.
- **No back-and-forth:** it rewrites in one go and doesn't ask you questions. If your draft is missing something only you know, the rewrite can't fill it in; edit it before sending.
- **Click target:** only the label words are clickable, not the padding around them.
- **Shape:** the pill has rounded corners, not fully round ends. Plugins can't set a corner radius.

## Update

- **From GitHub:** `claude plugin update master-prompt@master-prompt`, then start a new session.
- **From a clone:** `git pull` in the folder, then start a new session (or run `/reload-plugins`).

## Uninstall

```powershell
.\install.ps1 -Uninstall          # Windows
```

```sh
./install.sh --uninstall          # macOS / Linux
```

Or by hand: `claude plugin uninstall master-prompt@master-prompt`, then `claude plugin marketplace remove master-prompt`.

## Troubleshooting

<details>
<summary><b>No pill</b></summary>

Start a new session after installing. Check that `claude plugin list` shows `master-prompt@master-prompt` as enabled. In VS Code and the regular Claude chat there is no pill.
</details>

<details>
<summary><b>Pressing does nothing</b></summary>

Click the label words themselves. Hovering them should turn them orange; if it doesn't, something is covering the pill, so please open an issue.
</details>

<details>
<summary><b>"Type a draft first"</b></summary>

The prompt box is empty.
</details>

<details>
<summary><b>"model … didn't answer"</b></summary>

The `model` setting names a model your account can't use. Type `/master-prompt model sonnet` (or `opus`, `haiku`, a full model id).
</details>

<details>
<summary><b>"'claude' command wasn't found" (installer)</b></summary>

Install Claude Code, or set `CLAUDE_EXE` to the full path of `claude` (`claude.exe` on Windows).
</details>

<details>
<summary><b>The rewrite ignores what we were talking about</b></summary>

Chat reading is `off`. Type `/master-prompt memory recent`.
</details>

## Development

```sh
claude plugin validate .     # manifest, marketplace and code
claude plugin test .         # tests in tests/
```

Two source files: [`hooks/register.tsx`](hooks/register.tsx) (settings, the `/master-prompt` command, the model call, the pill) and [`hooks/chip.tsx`](hooks/chip.tsx) (the clickable label).

## License

[MIT](LICENSE)
