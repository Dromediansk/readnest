Ask the user for a commit message if one was not provided.

Commit message from user: $ARGUMENTS

Then:

1. Stage all changes with `git add -A`
2. If no commit message was provided (empty $ARGUMENTS), ask the user to provide one before proceeding
3. Run `git commit -m "<commit message>"`
4. Push to the current branch with `git push`

If there are no changes to commit, let the user know.
If the push fails (e.g., no upstream branch), set the upstream with `git push --set-upstream origin <branch>`.
