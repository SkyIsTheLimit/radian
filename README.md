# Radian

A web client for the [Pi](https://pi.dev) coding agent. This slice keeps projects, settings, instruction files, loaded resources, and trust decisions in the browser.

```bash
pnpm install
pnpm dev
```

Working context is stored in `localStorage` under `radian.projects.v1`. It is not a hosted database, and it does not read `~/.pi` from the machine.
