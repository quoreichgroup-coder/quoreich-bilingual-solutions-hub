<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules

- AI Gateway calls live in server-only modules under `src/lib/ai/` (provider setup, prompts, run-ID fetch); client-callable wrappers are `createServerFn` in `src/lib/*.functions.ts` that dynamic-import the server module inside the handler, so secrets and gateway code never reach the client bundle.
- AI features return typed `{ ok, result | error }` shapes and the UI maps error codes to bilingual copy — never fake success on gateway failures.
