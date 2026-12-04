<p align="center">
  <img src="banner.png" alt="Long Tags – Made by S1paQ" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.0.0-5865f2?style=for-the-badge" alt="Version 1.0.0">
  <img src="https://img.shields.io/badge/Endcord-Plugin-23a55a?style=for-the-badge" alt="Endcord Plugin">
  <img src="https://img.shields.io/badge/Made%20by-S1paQ-f0b232?style=for-the-badge" alt="Made by S1paQ">
</p>

<h3 align="center">Dein eigenes Tag hinter deinem Namen, wie OFFIZIELL oder BOT.</h3>

---

## Was ist Long Tags?

Discord zeigt bei offiziellen Accounts und Bots ein breites Tag direkt hinter dem Namen. Mit **Long Tags** baust du dir so ein Tag selbst: eigener Text, eigene Farben, Outline und ein Icon davor.

Jeder trägt nur **sein eigenes** Tag. Alle Endcord-Nutzer mit Long Tags sehen die Tags der anderen, normale Discord-Nutzer sehen nichts davon.

<p align="center">
  <img src="chat.png" alt="Long Tags im Chat" width="90%">
</p>

## Installation

1. Endcord öffnen und zu **Einstellungen > Endcord > Plugins** gehen.
2. Auf **Installieren** tippen und diesen Link einfügen:

   ```
   https://raw.githubusercontent.com/s1paqcode/Long-Tags/main/
   ```

3. Den Hinweis zu Community-Plugins bestätigen und das Plugin einschalten.
4. In einem beliebigen Chat **`/long-tag`** eingeben.

## Das Menü

<p align="center">
  <img src="menu.png" alt="Meine Tags und Editor" width="100%">
</p>

| Bereich | Was du dort machst |
|---|---|
| **Meine** | Alle deine gespeicherten Tags. Antippen = anlegen, nochmal antippen = ablegen. Bearbeiten und Löschen direkt in der Liste. |
| **Vorlagen** | 12 fertige Tags wie OFFIZIELL, BOT, APP, OWNER, ADMIN, MOD, SUPPORT, DEV, PARTNER und VIP. Direkt tragen oder als Startpunkt anpassen. |
| **Editor** | Eigenes Tag bauen, mit Live-Vorschau wie im echten Chat und im Profil. |
| **Status** | Verbindung zur Cloud, wie viele Endcord-Nutzer gerade ein Tag tragen, und ob alle Funktionen laufen. |

## Der Editor

- **Text** bis 20 Zeichen, auf Wunsch mit einem Tipp in Großbuchstaben
- **Hintergrundfarbe** und **Textfarbe**: 24 Farbfelder oder eigener Hex-Code
- **Outline** an oder aus, mit eigener Outline-Farbe
- **Icon vor dem Text**, vier Möglichkeiten:
  - **Kein** Icon
  - **Haken** wie beim OFFIZIELL-Tag
  - **Bibliothek** mit über 150 Icons und Suche, automatisch in deiner Textfarbe
  - **Eigenes** Bild aus der Galerie oder per Link
- **Vorschau-Box**, die sich bei jeder Änderung sofort mitändert

## Wo die Tags erscheinen

| Ort | Anzeige |
|---|---|
| Chat | Tag direkt hinter dem Namen, mit Discords eigenem Tag-Stil |
| Mitglieder- und Freundeslisten | Komplettes Tag mit Icon und Outline |
| Menü und Vorschau | Komplettes Tag mit Icon und Outline |

## Gut zu wissen

- Im Chat nutzt Long Tags die Tag-Anzeige von Discord selbst. Dort zeigt Discord **keine Outline**, und ein Icon aus der Bibliothek oder ein eigenes Bild steht **direkt vor** dem Tag statt darin.
- Neue Tags anderer Nutzer werden etwa alle 90 Sekunden geladen. Unter **Status > Jetzt synchronisieren** geht es sofort.
- Deine Tags liegen zusätzlich in der Cloud. Auf einem neuen Handy sind sie nach der Installation wieder da.

## Datenschutz und Speicher

Long Tags speichert in der Firebase-Datenbank **s1paq-cloud** nur das, was für die Anzeige nötig ist:

| Pfad | Inhalt |
|---|---|
| `apps/long-tags/tags/<Discord-ID>` | Das Tag, das du gerade trägst |
| `apps/long-tags/icons/<Discord-ID>` | Dein eigenes Icon, falls du eins hochgeladen hast |
| `apps/long-tags/nutzer/<Discord-ID>/gespeichert` | Deine gespeicherten Tags |
| `apps/long-tags/nutzer/<Discord-ID>/aktiv` | Welches Tag du gerade trägst |

Kein Token, keine Nachrichten, keine Passwörter.

## Credits

Entwickelt von **S1paQ**. Icons: [Lucide](https://lucide.dev) (ISC-Lizenz).

Fehler und Wünsche gerne als [Issue](https://github.com/s1paqcode/Long-Tags/issues) melden.
