# omp-stash

Press `Alt+S` to set a half-written prompt aside in [omp](https://github.com/can1357/oh-my-pi). Press it again on an empty prompt to bring the draft back.

Drafts pile up as a stack. They live in a SQLite database on disk, so they survive a restart, and other programs can read, add, change and delete them with ordinary SQL.

## Requirements

- The extension requires omp 19.3+
- Your terminal must send the Option key as Alt

## Install

```sh
omp plugin install npm:@webdavis/omp-stash
```

Restart omp after the install.

## Use

| Key           | What it does                                                                              |
| ------------- | ----------------------------------------------------------------------------------------- |
| `Alt+S`       | Stashes the prompt and empties it. When the prompt is empty, brings back the newest draft |
| `Alt+Shift+S` | Opens the picker                                                                          |

The newest draft is the last one you stashed. Bringing a draft back removes it from the stack.

A standing indicator shows what is stashed, above the prompt. The yellow edge mark is part of it.

Run `/stash` to see how many drafts are stashed. Run `/stash auto` to turn auto-restore on or off for the current session. With auto-restore on, the newest draft comes back into the empty prompt after you send your next prompt. A `!` shell command doesn't count as a prompt.

## The picker

Type to filter the drafts. Every other action is a key, and the picker lists the keys under the drafts:

| Key                        | What it does                                                         |
| -------------------------- | -------------------------------------------------------------------- |
| `↑` `↓`, `Ctrl+P` `Ctrl+N` | Move through the drafts                                              |
| `Enter`                    | Inserts the draft at the cursor                                      |
| `Ctrl+A`, `Ctrl+E`         | Puts the draft at the start or at the end of the prompt              |
| `Ctrl+X`                   | Deletes the draft                                                    |
| `Ctrl+-`, `Ctrl+_`         | Undoes the last delete, until the picker closes                      |
| `Tab`                      | Switches between this folder's drafts, this project's and all drafts |
| `Esc`                      | Closes the picker                                                    |

## Settings

Set a setting, then restart omp:

```sh
omp plugin config set @webdavis/omp-stash view summary
```

| Setting       | Values                       | Default       | What it does                                                         |
| ------------- | ---------------------------- | ------------- | -------------------------------------------------------------------- |
| `placement`   | `above`, `below`             | `above`       | Puts the indicator above or below the prompt                         |
| `view`        | `list`, `summary`, `preview` | `list`        | Shows a list of drafts, one summary row, or the summary plus a draft |
| `listSize`    | `1`, `2`, `3`                | `2`           | Sets how many drafts the list shows                                  |
| `stashKey`    | a key name                   | `alt+s`       | Sets the key that stashes and restores                               |
| `pickKey`     | a key name                   | `alt+shift+s` | Sets the key that opens the picker                                   |
| `autoRestore` | `true`, `false`              | `false`       | Turns auto-restore on at the start of every session                  |
| `scope`       | `path`, `project`, `all`     | `path`        | Starts the indicator and the picker on these drafts                  |

`path` means the drafts stashed from the folder omp runs in. `project` means the drafts of the same git repository, and the folder itself outside one. `all` means every draft.

## Limits

- A restored draft doesn't bring back the cursor position, the Vim mode or image attachments.
- In Vim Visual mode, the picker inserts the draft at the cursor and leaves the selection as it is.
- A prompt holding a pasted chip or an attached image, such as `📄 #1` or `📷 #1`, isn't stashed, because omp doesn't let an extension read what the label stands for. The extension says so. Paste with `Ctrl+Shift+V` to paste plain text.
- A draft can hold at most 1,000,000 characters.
- The picker and the indicator draw only in an interactive session. Subagents never use the stash.

## Storage

Every omp profile shares one database, `~/.local/share/omp-stash/stash.db`. If `XDG_DATA_HOME` is set, it's `$XDG_DATA_HOME/omp-stash/stash.db`. Only you can read the folder.

Other programs use the `drafts` table. Only `text` is required, and the newest draft has the highest `id`:

```sh
sqlite3 -cmd ".timeout 5000" ~/.local/share/omp-stash/stash.db "insert into drafts (text) values ('rebase the branch')"
```

Set `path` to a real folder path to list the draft under that folder. The table also has `project_root`, `project_name`, `branch`, `repo`, `remote`, `session` and `profile`.

A program that writes to the database should:

- Set a lock wait. SQLite waits zero seconds by default, so with several writers most writes fail. Use `.timeout 5000` in `sqlite3`, or `sqlite3.connect(path, timeout=5)` in Python.
- Delete rows with `delete from drafts`. Never delete the file while omp runs.
- Never leave a transaction open.

Keep the database out of iCloud, Dropbox and network folders. SQLite's file locking doesn't work over a network.

## Develop

```sh
bun install                # installs the dependencies listed in package.json
bun test test/unit         # runs only the isolated tests, which load nothing from omp
bun test test/integration  # runs only the integration tests, which exercise the whole extension against a fake omp
bun run test:system        # runs the tests that use real files, processes and other programs
bun run typechecker        # runs the TypeScript compiler's type-checker on the code in src/ and test/
bun run format             # formats with Prettier, rewriting the files
bun run format:check       # checks the formatting without changing any file
bun run verify             # runs what CI runs: the unit and integration tests, the type-checker and the format check
bun run workflows:check    # runs actionlint and zizmor on the GitHub Actions workflows
```

`workflows:check` needs `actionlint` and `zizmor`, which are separate programs, not dependencies. Install them with:

```sh
brew install actionlint zizmor
```

It also needs `gh` logged in, so zizmor can include the audits that call the GitHub API, as CI does. Log in with:

```sh
gh auth login
```

## Releasing

1. Change `version` in `package.json` and merge the change to `main` in a pull request.
2. Push a tag named `v` followed by that version. The tag publishes the package to npm and creates the GitHub release.

```sh
git switch main && git pull
git tag -s v0.1.0 -m v0.1.0
git push origin v0.1.0
```
