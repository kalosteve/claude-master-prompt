#!/usr/bin/env sh
# Installs (or updates, or removes) the master-prompt plugin for Claude Code, for your user.
#   ./install.sh                         install with defaults (sonnet, chat reading off)
#   ./install.sh --model opus            change the model
#   ./install.sh --chat-context recent   let it read the last 10 messages
#   ./install.sh --effort low            think less (faster, cheaper); default = the model's own
#   ./install.sh --uninstall             remove it
# Safe to run again: an existing install keeps its settings unless you pass --model, --chat-context or --effort.
set -eu

PLUGIN='master-prompt@master-prompt'
REPO=$(cd "$(dirname "$0")" && pwd)
MODEL=''
CHAT=''
EFFORT=''
UNINSTALL=0

fail() { printf 'master-prompt: %s\n' "$1" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --model) [ $# -ge 2 ] || fail '--model needs a value.'; MODEL=$2; shift 2 ;;
    --chat-context) [ $# -ge 2 ] || fail '--chat-context needs a value.'; CHAT=$(printf '%s' "$2" | tr 'A-Z' 'a-z'); shift 2 ;;
    --effort) [ $# -ge 2 ] || fail '--effort needs a value.'; EFFORT=$(printf '%s' "$2" | tr 'A-Z' 'a-z'); shift 2 ;;
    --uninstall) UNINSTALL=1; shift ;;
    *) fail "unknown option '$1'. Use --model, --chat-context, --effort or --uninstall." ;;
  esac
done

if [ -n "$MODEL" ] && ! printf '%s' "$MODEL" | grep -Eq '^[A-Za-z0-9][]A-Za-z0-9._:/[-]*$'; then
  fail "--model '$MODEL' isn't a model name. Use sonnet, opus, haiku or a full model id such as claude-sonnet-5-5."
fi
case "$CHAT" in ''|off|recent|whole) ;; *) fail "--chat-context '$CHAT' must be off, recent or whole." ;; esac
case "$EFFORT" in ''|default|low|medium|high|xhigh|max) ;; *) fail "--effort '$EFFORT' must be default, low, medium, high, xhigh or max." ;; esac

CLAUDE=${CLAUDE_EXE:-$(command -v claude || true)}
[ -n "$CLAUDE" ] && [ -x "$CLAUDE" ] || fail "Claude Code's 'claude' command wasn't found. Install Claude Code (https://claude.com/claude-code), or set CLAUDE_EXE to its full path."

if "$CLAUDE" plugin list 2>&1 | grep -qF "$PLUGIN"; then INSTALLED=1; else INSTALLED=0; fi

if [ "$UNINSTALL" = 1 ]; then
  [ "$INSTALLED" = 0 ] || "$CLAUDE" plugin uninstall "$PLUGIN"
  "$CLAUDE" plugin marketplace remove master-prompt >/dev/null 2>&1 || true
  echo 'master-prompt removed. Start a new Claude Code session to see it gone.'
  exit 0
fi

# A fresh install writes both settings so they show in /plugin; a re-run only changes what you pass.
if [ "$INSTALLED" = 0 ]; then MODEL=${MODEL:-sonnet}; CHAT=${CHAT:-off}; EFFORT=${EFFORT:-default}; fi
set -- plugin install master-prompt --marketplace "$REPO"
[ -z "$MODEL" ] || set -- "$@" --config "model=$MODEL"
[ -z "$CHAT" ] || set -- "$@" --config "chatContext=$CHAT"
[ -z "$EFFORT" ] || set -- "$@" --config "effort=$EFFORT"
"$CLAUDE" "$@" || fail 'install failed (see above).'

echo
echo 'master-prompt is installed. Start a new Claude Code session (desktop Code tab or terminal);'
echo 'the ✦ Master prompt pill appears above the right end of the message box.'
echo "Plugin files are read from $REPO, so keep this folder where it is."
