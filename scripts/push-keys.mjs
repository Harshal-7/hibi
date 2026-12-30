#!/usr/bin/env node
// Makes the two VAPID keys that reminders are signed with. The public one goes to the browser, the private one never leaves the server.
//
//   pnpm push:keys            prints the lines for .env.local or Vercel
//   pnpm push:keys --vercel   sends them straight to the Vercel project "hibi" (Production, as Secrets) instead of printing them
//
// Run it once. With new keys, reminders have to be turned on again on every device.

import { generateVAPIDKeys } from "web-push";

import { sendToVercel } from "./auth-hash.mjs";

const { publicKey, privateKey } = generateVAPIDKeys();

if (process.argv.includes("--vercel")) {
  try {
    sendToVercel("VAPID_PUBLIC_KEY", publicKey);
    sendToVercel("VAPID_PRIVATE_KEY", privateKey);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  console.log("VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are set in Vercel for Production. Redeploy to use them.");
} else {
  console.log("Add these lines to .env.local, and the values to Vercel → Settings → Environment Variables:\n");
  console.log(`VAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}\n`);
}
