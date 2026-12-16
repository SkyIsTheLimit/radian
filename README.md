<p align="center">
  <img src="./public/favicon.svg" alt="" width="40" height="40">
</p>

<h1 align="center">Radian</h1>

<p align="center">The pi coding agent, now with 57.3° more chill.</p>

<p align="center">A web client for <a href="https://pi.dev/">pi.dev</a> that lets you manage your coding sessions from anywhere over your tailnet.</p>

<p align="center">
  <a href="./docs/images/desktop.png"><img src="./docs/images/desktop.png" alt="Radian on desktop" width="430"></a>
  <a href="./docs/images/mobile.png"><img src="./docs/images/mobile.png" alt="Radian on mobile" width="125"></a>
</p>

## Installation

```sh
git clone https://github.com/SkyIsTheLimit/radian.git
cd radian
pnpm install
pnpm dev
```

## How it works

[![Architecture: Mobile and desktop browsers send HTTP requests to Radian and receive Pi events over SSE. Radian and the local Pi coding agent run on your computer and communicate through the Pi SDK.](./docs/images/architecture.svg)](./docs/images/architecture.svg)
