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
let xUrls = []; // adresse de l'onglet X à ce passage et au précédent
let failedText = null;
let failedAt = 0;

// Adresse de l'onglet affiché s'il est sur X, sinon null.
async function currentXUrl() {
  const win = await browser.windows.getLastFocused();
  if (!win.focused) return null;
  const [tab] = await browser.tabs.query({ active: true, windowId: win.id, url: X_PAGES });
  return tab ? tab.url : null;
}

// Seuls deux gestes sont convertis : la barre d'adresse (texte identique à
// l'adresse de l'onglet) et le bouton « Copier le lien » (qui ajoute ?s=…).
// « Copier l'adresse de la vidéo » donne …/video/1 : il faut garder ce lien
// intact, sinon la vidéo ne s'incruste plus quand on la reposte sur X.
function isWantedCopy(text) {
  if (/[?&]s=\d+/.test(text)) return true;
  if (/\/video\/\d+\/?$/i.test(text)) return false;
  return xUrls.includes(text);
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
  if (text === failedText) {
    if (Date.now() - failedAt < RETRY_MS) return;
  } else if (!isWantedCopy(text.trim())) {
    return;
  }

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
    const url = await currentXUrl();
    const previous = xUrls[0];
    xUrls = [url, previous].filter(Boolean);
    // Une dernière vérification après avoir quitté X, pour « copier puis Alt+Tab ».
    if (xUrls.length) await convertClipboard();
    if (!url) xUrls = [];
  } catch (e) {
    console.error("FxCopy :", e);
  } finally {
    busy = false;
  }
}

setInterval(tick, POLL_MS);
