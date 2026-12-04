# Digitale Visitenkarte: businesscard.rfi-irfos.com

Stand 04.12.2026. Status: abgenommen und am 04.12.2026 live gestellt.

## Absicht
Eine offizielle Visitenkarte von RFI-IRFOS, die in Erinnerung bleibt. Wir zeigen einen QR-Code
auf dem Handy, das Gegenüber scannt, speichert den Kontakt und findet unsere Kanäle.

## Ziele
- Eine Seite für die Firma, Hochformat, sofort geladen, auch bei schwachem Netz.
- Knopf „Kontakt speichern“ (vCard).
- Links: Website, LinkedIn, Instagram, TikTok, YouTube, Facebook, GitHub.
- Knopf zum Trust Center (https://trust.rfi-irfos.com/).
- QR-Sperrbildschirmbild als separate Datei (`businesscard/qr/`), außerhalb der Seite.
- Installierbar als PWA (vor allem für unsere eigenen Handys).

## Nicht-Ziele
- Keine Personenkarten, kein Editor, kein Login.
- Kein Tracking, keine Cookies, keine fremden Skripte oder Schriften.
- Das Wort „Linktree“ kommt weder in der Adresse noch im Text vor.

## Ansätze
1. `rfi-irfos.com/card` im Website-Deploy: wenig Aufwand, keine neue Domain.
2. Eigene Subdomain mit eigenem Deploy: unabhängig, kurze eigene Adresse. **Gewählt** (Adresse vom Team gewählt).
3. Route in der React-App: lädt die ganze Website mit.

## Endstand 04.12.2026 (abgenommen)
- Aufbau: Titel frei oben („Digital Business Card“, darunter „RFI-IRFOS“, Großbuchstaben), Glasfläche (75 % deckend)
  nur um die Kanäle, direkt darunter drei Buttons untereinander (Karte teilen, Kontakt speichern, Trust Center),
  dann Name, Adresse, Impressum, Datenschutz, E-Mail. Sprachumschalter in der rechten oberen Bildschirmecke.
- Handy: Liste mit Icon, Name und Kanaladresse. Computer: Icons 4 x 2.
- Icons reinweiße Linien ohne Kacheln (bewusste Ausnahme von der Zweifarbig-Regel der Website).
- Titel: weiße Schrift, „Digital Business Card“ mit schwarzem Rand, „RFI-IRFOS“ mit Verlaufsrand in den Farben des Sterns.
- Hintergrund: eigener Neonverlauf, dazu der Stern sehr blass (Handy mittig, Computer links).
- QR-Code nur im Vollbild nach „Karte teilen“, ohne Namen und Logo, Variante Q7 aus dem Picker
  (weiße Punkte im Glasfeld). Erzeugen: `node qr/oncard.js`. Heller Code auf dunklem Grund: mit echten
  Handykameras prüfen.
- vCard: Organisation RFI-IRFOS, contact@rfi-irfos.com, https://rfi-irfos.com,
  Elisabethinergasse 25/10, 8020 Graz, Österreich. Keine Telefonnummer.
- Sperrbildschirm-Varianten: `node qr/variants.js`.

## Technik
- Ordner `businesscard/` im Repo: statisches HTML/CSS/JS, vCard, Manifest, Service Worker (network first).
- Hosting auf der Kolonie in Graz (Caddy-Container `businesscard`, 127.0.0.1:3113) hinter dem Tunnel `lighthouse`,
  passend zur Datenschutzerklärung. Ausliefern: `./businesscard/deploy/ship.sh`.
- QR-Inhalt ist nur `https://businesscard.rfi-irfos.com`. Diese Adresse bleibt dauerhaft.

## Offen vor dem Livestellen
- Sperrbildschirm-Variante wählen (A bis D).
- Danach mit iPhone und Android: scannen, Kontakt speichern, PWA im Flugmodus öffnen.
- Pille auf trust.rfi-irfos.com, sobald die Karte erreichbar ist.
