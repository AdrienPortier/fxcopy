<img src="visuels/icone-128.png" width="72" alt="">

# FxCopy

Extension Firefox : copiez un lien de tweet, collez un lien fxtwitter avec aperçu (Discord, Telegram, etc.).

- Fonctionne depuis la barre d'adresse et le bouton « Copier le lien » de X.
- Si fxtwitter ne répond pas, le lien reste sur x.com.
- Retire les paramètres de suivi (`?s=20&t=...`).
- Ne touche ni aux profils, ni aux textes qui contiennent un lien.
- Laisse intact « Copier l'adresse de la vidéo », pour pouvoir reposter la vidéo dans un tweet.

![Présentation](visuels/presentation-1280x800.png)

## Confidentialité et permissions

Tout le code tient dans [`extension/background.js`](extension/background.js), non minifié et sans dépendance.

| Permission | Utilité |
| --- | --- |
| `clipboardRead`, `clipboardWrite` | Reconnaître un lien de tweet et le remplacer |
| `tabs` | Savoir si l'onglet affiché est sur X/Twitter |
| `https://fxtwitter.com/*` | Vérifier que le site répond |

Firefox ne prévient pas les extensions d'une copie depuis la barre d'adresse. FxCopy lit donc le presse-papiers toutes les 250 ms tant que l'onglet affiché est sur X/Twitter, plus une dernière fois juste après l'avoir quitté.

- Cette lecture porte sur tout le contenu texte du presse-papiers, même copié ailleurs. Ce qui n'est pas un lien de tweet est ignoré.
- Rien n'est enregistré, et le contenu du presse-papiers n'est jamais envoyé.
- La seule requête réseau est un `HEAD` vers `https://fxtwitter.com/`, sans le lien ni cookies. Comme tout site contacté, fxtwitter voit l'adresse IP.

## Essayer depuis le code

1. Ouvrez `about:debugging#/runtime/this-firefox`.
2. Cliquez sur « Charger un module complémentaire temporaire ».
3. Choisissez `extension/manifest.json`.

`python build.py` crée le fichier `fxcopy.zip` à envoyer sur addons.mozilla.org.

## Licence

[MIT](LICENSE). Projet indépendant, sans affiliation avec X Corp. ni FxEmbed.
