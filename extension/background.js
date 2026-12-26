"use strict";

// Firefox ne prévient pas les extensions quand on copie depuis la barre
// d'adresse. On surveille donc le presse-papiers, uniquement tant que l'onglet
// affiché est sur X/Twitter. Cela couvre aussi le bouton « Copier le lien ».

const POLL_MS = 250;
const TIMEOUT_MS = 2000;
const RETRY_MS = 15000; // délai avant de retester le même lien si fxtwitter est en panne

const X_PAGES = ["*://*.x.com/*", "*://*.twitter.com/*"];
// Le presse-papiers doit contenir uniquement un lien de tweet.
const TWEET = /^(?:https?:\/\/)?(?:(?:www|mobile)\.)?(?:x|twitter)\.com(\/(?:i\/web|\w+)\/status\/\d+(?:\/(?:photo|video)\/\d+)?)\/?(?:[?#]\S*)?$/i;

let busy = false;
let wasOnX = false;
let failedText = null;
let failedAt = 0;

async function isOnX() {
  const win = await browser.windows.getLastFocused();
  if (!win.focused) return false;
  const tabs = await browser.tabs.query({ active: true, windowId: win.id, url: X_PAGES });
  return tabs.length > 0;
}

async function fxResponds() {
  try {
    // HEAD sur la racine : un GET redirigerait vers un autre site, et le lien
    // copié n'est ainsi envoyé nulle part.
    const res = await fetch("https://fxtwitter.com/", {
      method: "HEAD",
      cache: "no-store",
      credentials: "omit",
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok || res.type === "opaqueredirect";
  } catch {
    return false;
  }
}

async function convertClipboard() {
  const text = await navigator.clipboard.readText();
  const match = TWEET.exec(text.trim());
  if (!match) {
    failedText = null;
    return;
  }
  if (text === failedText && Date.now() - failedAt < RETRY_MS) return;

  const up = await fxResponds();
  const link = `https://${up ? "fxtwitter.com" : "x.com"}${match[1]}`;

  // L'utilisateur a pu copier autre chose pendant le test.
  if ((await navigator.clipboard.readText()) !== text) return;
  if (link !== text) await navigator.clipboard.writeText(link);

  failedText = up ? null : link;
  failedAt = Date.now();
}

async function tick() {
  if (busy) return;
  busy = true;
  try {
    const onX = await isOnX();
    // Une dernière vérification après avoir quitté X, pour « copier puis Alt+Tab ».
    if (onX || wasOnX) await convertClipboard();
    wasOnX = onX;
  } catch (e) {
    console.error("FxCopy :", e);
  } finally {
    busy = false;
  }
}

setInterval(tick, POLL_MS);
