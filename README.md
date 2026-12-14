# omp-stash

Press `Alt+S` in [omp](https://github.com/can1357/oh-my-pi) to put an incomplete prompt in the stash. When the prompt is empty, press `Alt+S` again to restore the draft.

A draft is a prompt in the stash. The stash is a SQLite database on disk. The drafts stay there after you restart omp. Other programs can read, add, change and delete the drafts with SQL.

## Requirements

- The extension requires omp 19.3+
- Your terminal must send the Option key as Alt

## Install

```bash
omp plugin install npm:@webdavis/omp-stash
```

Restart omp after the install.

## Usage

| Key           | What it does                                                                                                                        |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `Alt+S`       | Puts the prompt in the stash and clears the prompt. If the prompt is empty, restores the newest draft and removes it from the stash |
| `Alt+Shift+S` | Opens the picker                                                                                                                    |
| `Ctrl+Alt+S`  | Puts the prompt in the stash and leaves the prompt as it is                                                                         |
| `Alt+X`       | Puts the prompt in the stash and restores the newest draft of the current scope. If the prompt is empty, works as `Alt+S`           |

An indicator above the prompt shows the drafts in the stash. The mark at its left edge is a part of the indicator.

Type `@st:` at the start of a line or after a space to list the drafts of the current scope in omp's completion popup. Letters after the colon filter the drafts as the picker's filter does. `Tab` or `Enter` puts the chosen draft's text in place of `@st:` and removes the draft from the stash; `Enter` does not send the prompt while the popup lists drafts. The popup only inserts drafts; use the picker to copy, edit or keep them.

Run `/stash` to see the number of drafts, the auto-restore state and the database path. Run `/stash auto` to set auto-restore to on or off for the current session.

If auto-restore is on, the extension restores the newest draft after you send your next prompt. A `!` shell command is not a prompt.

## The picker

The picker opens below the prompt, and the prompt stays in view. While the picker is open, it gets all the keys.

Type text to filter the drafts. The first row of the box shows the text that you type, and the row below it counts the drafts that match out of the drafts in the scope. Each word of the filter matches when its letters appear in that order in the draft's text, or in its project, its branch or its folder name; one word never matches partly in one and partly in another. Drafts that match in their text come first, then drafts that need their project, branch or folder. The letters that match show in pink. When a draft's first match lies below its first line, the row under it shows that line with its number, such as `↳  3 the second fix`. The usual line-edit keys work in this text, for example `left`, `ctrl+a`, `ctrl+e`, `ctrl+w` and `ctrl+u`. A key that you give to a picker action stops its work in this text.

The picker draws one box, as wide as its drafts need, or as wide as the terminal while the preview shows. A purple bar marks the chosen draft. Each draft shows its age, its project and its branch; when the box is narrow, the branch and then the project drop out. The last row of the list shows the three scopes as tabs, with the number of drafts in each. A deleted draft stays in the list as a faded row, with the key that brings it back, until the picker closes. The open picker follows the stash: a draft that another omp stashes or restores shows or leaves within a second, and the chosen draft stays chosen.

The preview shows the chosen draft in full: its age, project, branch and number of lines, its folder and the exact time it was stashed, then its text, drawn as omp draws a reply: headings, lists, bold and code show as formatting, not as `#` and `**`, and each word of the filter is marked where the text holds it. `alt+r` shows the raw text instead, wrapped, with the letters that match the filter in pink, and shows the drawn text again; each opening of the picker starts with the drawn text. Inserting a draft always puts its raw text in the prompt. In a terminal of 80 columns or more the preview stands beside the list; in a narrower one it goes below the list, and a terminal too short for it leaves it out. When the text is longer than the preview, a count such as `9/12` says which row shows last, and `ctrl+shift+n` and `ctrl+shift+p` scroll it. `alt+p` hides the preview and shows it again; the picker remembers that choice until omp quits.

`alt+e` edits the chosen draft in place. The preview opens if it is hidden and shows the draft's raw text with a cursor, while the list and the prompt stay in view. A tag before the preview's tags shows the editor's mode. `ctrl+s` saves the text and goes back to the list. An empty draft is not saved. `ctrl+c` stops editing without saving. If you changed the text, the key row first shows `ctrl-c discard changes`: a second `ctrl+c` drops the changes, and any other key goes on editing. `ctrl+g` opens the text in the program that `$VISUAL` or `$EDITOR` names. When that program closes, its text is in the editor, not saved yet.

If omp's Vim mode is on, the draft editor works as omp's prompt does in Vim mode, and starts in the mode that omp's `tui.vimStartMode` setting names. It adds `/` and `?` to search the draft, `n`, `N`, `*` and `#` to search again, `H`, `M` and `L`, marks with `m`, `'` and `` ` ``, `ctrl+f`, `ctrl+b`, `ctrl+e` and `ctrl+y` to scroll, and `zz`, `zt` and `zb`. As in omp's prompt, the `+` and `*` registers are the system clipboard: `"+y` copies to the clipboard and `"+p` puts the clipboard's text. If omp's `tui.vimYankToClipboard` setting is on, every yank also copies to the clipboard. If Vim mode is off, the line-edit keys of the filter work, `enter` starts a new line, and `escape` also stops editing.

`alt+i` inserts the draft and keeps it in the stash. `ctrl+y` copies the draft to the clipboard, and the picker stays open. `ctrl+g` opens the draft in the program that `$VISUAL` or `$EDITOR` names. When that program closes, the draft gets the text of its file. If the file is empty, the draft stays as it was.

`tab` selects the chosen draft, or takes its selection away, and moves down one row. A dot marks a selected draft, and the count adds the number of selected drafts, such as `5/6 (2)`. While drafts are selected, the keys that insert, keep, copy, delete or open drafts in an editor act on the selected drafts in the order of the list instead of on the chosen draft. The drafts go in, or are copied, as one text with a blank line between them. `ctrl+g` opens one file for each draft.

A click on a draft chooses it, and a click on the chosen draft inserts it. A click on a tab changes the scope. The mouse wheel over the list moves through the drafts, and over the preview it scrolls the preview.

The row at the bottom shows the most used keys. `ctrl+/` shows all the keys, and shows fewer again.

| Default keys                       | Setting                 | What it does                                                     |
| ---------------------------------- | ----------------------- | ---------------------------------------------------------------- |
| `up`, `ctrl+p`                     | `pickerUpKeys`          | Moves up through the drafts                                      |
| `down`, `ctrl+n`                   | `pickerDownKeys`        | Moves down through the drafts                                    |
| `enter`                            | `pickerInsertKeys`      | Inserts the draft at the cursor                                  |
| `alt+i`                            | `pickerKeepKeys`        | Inserts the draft at the cursor and keeps it in the stash        |
| `alt+up`, `alt+k`                  | `pickerStartKeys`       | Puts the draft on a line above the prompt text                   |
| `alt+down`, `alt+j`                | `pickerEndKeys`         | Puts the draft on a line below the prompt text                   |
| `tab`                              | `pickerMarkKeys`        | Selects the draft, or takes its selection away                   |
| `ctrl+y`                           | `pickerCopyKeys`        | Copies the draft to the clipboard                                |
| `alt+e`                            | `pickerEditKeys`        | Edits the draft in place                                         |
| `ctrl+s`                           | `pickerSaveKeys`        | Saves the draft that you edit                                    |
| `ctrl+c`                           | `pickerCancelKeys`      | Stops editing the draft without saving it                        |
| `ctrl+g`                           | `pickerEditorKeys`      | Opens the draft in `$VISUAL` or `$EDITOR`                        |
| `ctrl+x`                           | `pickerDeleteKeys`      | Deletes the draft                                                |
| `ctrl+-`, `ctrl+_`, `ctrl+shift+-` | `pickerUndoKeys`        | Undoes the last deletion. This key works until the picker closes |
| `ctrl+space`                       | `pickerScopeKeys`       | Changes the scope: this folder, this project, or all drafts      |
| `alt+p`                            | `pickerPreviewKeys`     | Shows or hides the preview                                       |
| `alt+r`                            | `pickerRawKeys`         | Switches the preview between drawn and raw text                  |
| `ctrl+shift+p`, `shift+up`         | `pickerPreviewUpKeys`   | Scrolls the preview up                                           |
| `ctrl+shift+n`, `shift+down`       | `pickerPreviewDownKeys` | Scrolls the preview down                                         |
| `escape`, `ctrl+c`                 | `pickerCloseKeys`       | Closes the picker                                                |
| `ctrl+/`                           | `pickerHelpKeys`        | Shows or hides all the picker keys                               |

To change the keys of an action, put the key names in its setting with a space between them. Then restart omp:

```bash
omp plugin config set @webdavis/omp-stash pickerScopeKeys "tab ctrl+space"
```

Write a key name as omp writes it: the modifiers in the order `ctrl+alt+shift+super`, then the key. Some terminals send `Ctrl+_` as `ctrl+shift+-`. If two settings have the same key, the action lower in the table gets the key.

## Settings

Change a setting, then restart omp:

```bash
omp plugin config set @webdavis/omp-stash view summary
```

| Setting        | Values                       | Default       | What it does                                                                 |
| -------------- | ---------------------------- | ------------- | ---------------------------------------------------------------------------- |
| `placement`    | `above`, `below`             | `above`       | Puts the indicator above or below the prompt                                 |
| `view`         | `list`, `summary`, `preview` | `list`        | Shows a list of drafts, one summary row, or the summary and the newest draft |
| `listSize`     | `1`, `2`, `3`                | `2`           | Sets the number of drafts in the list                                        |
| `stashKey`     | a key name                   | `alt+s`       | Sets the key that puts the prompt in the stash and restores a draft          |
| `pickKey`      | a key name                   | `alt+shift+s` | Sets the key that opens the picker                                           |
| `stashCopyKey` | a key name                   | `ctrl+alt+s`  | Sets the key that puts the prompt in the stash and leaves the prompt         |
| `swapKey`      | a key name                   | `alt+x`       | Sets the key that swaps the prompt with the newest draft                     |
| `autoRestore`  | `true`, `false`              | `false`       | Sets auto-restore to on at the start of each session                         |
| `scope`        | `path`, `project`, `all`     | `path`        | Sets the scope that the indicator and the picker start with                  |
| `theme`        | `plum`, `omp`, a theme name  | `plum`        | Sets the picker's colours                                                    |

`path` is the folder where omp runs. `project` is the git repository of that folder, with all of its worktrees. Outside a git repository, `project` is the same as `path`. `all` is all drafts.

If two of `stashKey`, `pickKey`, `stashCopyKey` and `swapKey` name the same key, each one you set uses its default and the extension shows a warning.

The picker keys have their own settings. Refer to [The picker](#the-picker).

### Themes

The `theme` setting applies the next time the picker opens, without a restart. `plum` is the picker's own colours. `omp` uses the colours of omp's current theme. Any other name is a theme file:

```
~/.omp/agent/omp-stash/themes/<name>.json
```

If you set `PI_CODING_AGENT_DIR`, the folder is `$PI_CODING_AGENT_DIR/omp-stash/themes`. If you set `PI_CONFIG_DIR`, the folder is `~/$PI_CONFIG_DIR/agent/omp-stash/themes`.

A theme file holds the colours it changes, as `#rrggbb`. The other colours come from plum:

```json
{ "colors": { "tabOn": "#aa3355" } }
```

To start from every colour, copy `themes/plum.json` from this package. When you save the file, the open picker changes its colours within a second. If the file is missing or a colour is not valid, the picker uses plum for it and shows a warning. Themes colour only the picker; the indicator uses omp's colours.

## Limits

- When you restore a draft, the extension does not restore the cursor position, the Vim mode or the attached images.
- In Vim Visual mode, the picker inserts the draft at the cursor and does not change the selection.
- A prompt with a pasted chip or an attached image, such as `📄 #1` or `📷 #1`, does not go in the stash. omp does not let an extension read the content behind the label. The extension shows a warning. To paste plain text, press `Ctrl+Shift+V`.
- A draft can contain a maximum of 1,000,000 characters. A draft cannot contain a NUL character.
- In Vim mode, the draft editor has no block Visual mode, macros, `:` commands, `ctrl+d` or `ctrl+u`.
- While the picker is open, it takes the mouse. To select text with the mouse, hold the terminal's modifier key, usually `shift`.
- The picker and the indicator show only in an interactive session. Subagents do not use the stash.

## Storage

All omp profiles share one database: `~/.local/share/omp-stash/stash.db`. If you set `XDG_DATA_HOME`, the database is `$XDG_DATA_HOME/omp-stash/stash.db`. Only you can read the folder.

Other programs use the `drafts` table. Only the `text` column is necessary. The newest draft has the highest `id`.

```bash
sqlite3 -cmd ".timeout 5000" ~/.local/share/omp-stash/stash.db "insert into drafts (text) values ('rebase the branch')"
```

To show a draft in the scope of a folder, set `path` to the real path of that folder. The table also has the columns `project_root`, `project_name`, `branch`, `repo`, `remote`, `session` and `profile`.

If a different program changes a draft after omp reads it, a restore or a delete leaves that draft in the stash. If a different program removes a draft after omp reads it, a restore or a delete removes nothing. The extension shows a message in both cases.

If your program writes to the database, obey these rules:

- Set a lock wait. By default, SQLite does not wait for a lock, and a write fails if a different program writes at the same time. Use `.timeout 5000` in `sqlite3`, or `sqlite3.connect(path, timeout=5)` in Python.
- Use `delete from drafts` to delete rows. Do not delete the file while omp runs.
- Do not keep a transaction open.

Do not put the database in iCloud, in Dropbox or in a network folder. SQLite file locks do not work across a network.

## Develop

### Setup

Run this once after cloning:

```bash
bun run setup
```

It installs the dependencies, installs the linters for the GitHub Actions workflows and the shell scripts with
Homebrew, and logs you in to GitHub if you are not already, so zizmor can call the GitHub API as CI does.

### Commands

```bash
bun test test/unit         # runs the unit tests, which do not start omp
bun test test/integration  # runs the integration tests, which use a fake omp
bun run test:system        # runs the tests that use real files, processes and other programs
bun run typechecker        # runs the TypeScript type-checker on src/ and test/
bun run format             # formats the files with Prettier
bun run format:check       # checks the format and changes no file
bun run verify             # runs the unit tests, the integration tests, the type-checker and the format check
bun run workflows:check    # runs actionlint and zizmor on the GitHub Actions workflows
bun run scripts:check      # runs shellcheck and shfmt on the shell scripts
```

## Versions

Every merge to `main` publishes a new version to npm. See [Releases](https://github.com/webdavis/omp-stash/releases) for
what changed in each one.

For automatic versioning, `git` commits must follow
[Conventional Commit](https://www.conventionalcommits.org/en/v1.0.0/) style. This means the `git` commit subject line
needs to be written in one of the following formats:

- `type: summary`
- `type(scope): summary`

The commit type sets the next version number. Here is a breakdown of the different commit types and their corresponding
version bumps:

| Commit            | Type                                                                                       | Raises           | Example            |
| ----------------- | ------------------------------------------------------------------------------------------ | ---------------- | ------------------ |
| A breaking change | Any type followed by `!`, such as `feat!`, or a `BREAKING CHANGE:` line in the commit body | The major number | `1.4.2` to `2.0.0` |
| A new feature     | `feat`                                                                                     | The minor number | `1.4.2` to `1.5.0` |
| Anything else     | `fix`, `perf`, `refactor`, `docs`, `style`, `test`, `build`, `ci`, `chore`                 | The patch number | `1.4.2` to `1.4.3` |
