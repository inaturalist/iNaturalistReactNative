#!/usr/bin/env bash
# PreToolUse(Bash) guardrail: deny pushing code or commenting on PRs.
# Reads the hook payload on stdin, inspects the bash command, and emits a
# permissionDecision:"deny" when the command matches a blocked pattern.
#
# Blocked:
#   - git push (including `git -C <dir> push` and other global options before
#     the subcommand); `git stash push` and other subcommands are allowed
#   - gh pr comment / gh pr review
#   - gh api requests to PR/issue comment or review endpoints whose effective
#     HTTP method is a write (POST, PATCH, PUT, DELETE)
#
# Matching runs against the *command*, not content the command carries. Heredoc
# bodies are stripped first, so writing a file or a commit message that mentions
# "push" or "comments" is not a push or a comment. For the git and `gh pr`
# patterns, quoted argument text is stripped too — a subcommand is never quoted,
# but a message or a filename often is. The `gh api` check keeps quoted text,
# because the endpoint itself is routinely quoted.
#
# `gh api --help`: "The default HTTP request method is GET normally and POST if
# any parameters were added ... To send the parameters as a GET query string
# instead, use --method GET." So a request is a read only when it either passes
# no parameter flags at all, or names GET/HEAD explicitly.
#
#   allowed  gh api repos/o/r/pulls/comments
#   allowed  gh api "repos/o/r/pulls/comments?per_page=100"
#   allowed  gh api repos/o/r/pulls/comments --method GET -f per_page=100
#   denied   gh api repos/o/r/pulls/comments -f per_page=100   # gh sends POST
#   denied   gh api repos/o/r/issues/1/comments --method POST -f body=hi

cmd=$(jq -r '.tool_input.command // ""')

deny() {
  printf '%s' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Project policy: Claude may not push code or comment on PRs."}}'
  exit 0
}

# Drop heredoc bodies. Everything from the line after a `<<WORD` / `<<-WORD` /
# `<<'WORD'` redirection up to its terminator is data the command writes, not
# part of the command.
strip_heredocs() {
  awk '
    {
      if ( ndelims > 0 ) {
        line = $0
        if ( trim_tabs ) { sub( /^\t+/, "", line ) }
        if ( line == delims[1] ) {
          for ( i = 1; i < ndelims; i++ ) { delims[i] = delims[i + 1] }
          ndelims--
          if ( ndelims == 0 ) { trim_tabs = 0 }
        }
        next
      }
      print
      rest = $0
      while ( match( rest, /<<-?[[:space:]]*("[^"]+"|'"'"'[^'"'"']+'"'"'|[A-Za-z_][A-Za-z0-9_]*)/ ) ) {
        tok = substr( rest, RSTART, RLENGTH )
        rest = substr( rest, RSTART + RLENGTH )
        if ( tok ~ /^<<-/ ) { trim_tabs = 1 }
        gsub( /^<<-?[[:space:]]*/, "", tok )
        gsub( /^["'"'"']|["'"'"']$/, "", tok )
        ndelims++
        delims[ndelims] = tok
      }
    }
  '
}

# Blank out the inside of quoted arguments, keeping the quotes so word
# boundaries survive.
strip_quoted() {
  sed -e "s/'[^']*'/''/g" -e 's/"[^"]*"/""/g'
}

bare=$(printf '%s' "$cmd" | strip_heredocs)
words=$(printf '%s' "$bare" | strip_quoted)

# git push: deny only when `push` is git's subcommand, i.e. the first word after
# git's global options (`-C <dir>`, `-c <k=v>`, `--git-dir <dir>`, `--no-pager`,
# ...). `git stash push`, `git log --grep=push`, or a path containing "push" are
# other subcommands and pass.
git_global_opt_with_arg='-C|-c|--git-dir|--work-tree|--namespace|--exec-path|--config-env|--super-prefix'
git_push_re="\\bgit(-push\\b|([[:space:]]+(${git_global_opt_with_arg})[[:space:]]+[^[:space:];&|]+|[[:space:]]+-[^[:space:];&|]*)*[[:space:]]+push([[:space:];&|)]|\$))"
if printf '%s' "$words" | grep -qE "$git_push_re"; then
  deny
fi

# gh pr comment / gh pr review
if printf '%s' "$words" | grep -qiE '\bgh[[:space:]]+pr[[:space:]]+(comment|review)\b'; then
  deny
fi

# gh api against a comment/review endpoint: deny unless the method is a read.
if printf '%s' "$bare" | grep -qiE '\bgh\b[^;&|]*\bapi\b' \
  && printf '%s' "$bare" | grep -qiE '(comments|reviews)'; then

  # An explicit write method is always a write.
  if printf '%s' "$bare" | grep -qiE '(--method|-X)[[:space:]]*=?[[:space:]]*(POST|PATCH|PUT|DELETE)\b'; then
    deny
  fi

  # Otherwise a parameter flag makes gh switch to POST, unless GET/HEAD is named.
  if printf '%s' "$bare" | grep -qiE '(--field|--raw-field|--input)([[:space:]]|=)|(^|[[:space:]])-[fF]([[:space:]]|=)'; then
    if ! printf '%s' "$bare" | grep -qiE '(--method|-X)[[:space:]]*=?[[:space:]]*(GET|HEAD)\b'; then
      deny
    fi
  fi
fi

exit 0
