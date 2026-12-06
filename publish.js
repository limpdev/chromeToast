#!/usr/bin/env node
"use strict";

// Uploads toast-chrome.zip to the Chrome Web Store and submits it for review.
// Credentials come from .env (gitignored) — see README "Publishing".

const fs = require("fs");
const env = (k) =>
  process.env[k] || (console.error(`Missing ${k} in .env`), process.exit(1));
const CLIENT_ID = env("CWS_CLIENT_ID");
const CLIENT_SECRET = env("CWS_CLIENT_SECRET");
const REFRESH_TOKEN = env("CWS_REFRESH_TOKEN");
const PUBLISHER_ID = env("CWS_PUBLISHER_ID");
const EXTENSION_ID = env("CWS_EXTENSION_ID");

const ZIP = "toast-chrome.zip";
const API = "https://chromewebstore.googleapis.com";
const ITEM = `publishers/${PUBLISHER_ID}/items/${EXTENSION_ID}`;

async function call(url, init) {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(`${res.status} ${url}\n${JSON.stringify(body, null, 2)}`);
  return body;
}

async function main() {
  const { version } = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
  if (!fs.existsSync(ZIP))
    throw new Error(`${ZIP} not found — run the build first`);

  const { access_token } = await call("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      refresh_token: REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const auth = { Authorization: `Bearer ${access_token}` };

  console.log(`Uploading ${ZIP} (v${version})...`);
  let { uploadState: state } = await call(`${API}/upload/v2/${ITEM}:upload`, {
    method: "POST",
    headers: auth,
    body: fs.readFileSync(ZIP),
  });

  for (let i = 0; state === "IN_PROGRESS" && i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    state = (await call(`${API}/v2/${ITEM}:fetchStatus`, { headers: auth }))
      .lastAsyncUploadState;
  }
  // Most common failure: manifest version wasn't bumped past the published one
  if (state !== "SUCCEEDED") throw new Error(`Upload ended in state ${state}`);

  await call(`${API}/v2/${ITEM}:publish`, { method: "POST", headers: auth });
  console.log(`v${version} submitted for review.`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
