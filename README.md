# Tankradar

Günstig tanken in deiner Nähe – als Web-App fürs Handy, ohne Konto und ohne Werbung.

**App öffnen:** https://pmgamer123.github.io/tankradar/

Auf dem iPhone in Safari öffnen, auf **Teilen** und dann **Zum Home-Bildschirm** tippen. Auf Android im Chrome-Menü **App installieren** wählen. Danach startet Tankradar wie eine eigene App.

<p align="center">
  <img src="docs/start.jpg" width="200" alt="Startseite, dunkel">
  <img src="docs/liste.jpg" width="200" alt="Liste der Tankstellen, hell">
  <img src="docs/detail.jpg" width="200" alt="Detailseite einer Tankstelle, dunkel">
  <img src="docs/detail-hell.jpg" width="200" alt="Detailseite einer Tankstelle, hell">
</p>
<p align="center"><sub>Bildschirmfotos mit Beispieldaten</sub></p>

## Funktionen

- Günstigste Tankstelle im Umkreis von 1–50 km, für Super 95, E10 und Diesel
- Preis-Pfeil in der Liste: seit heute früh teurer oder günstiger
- **Lohnt sich die Fahrt?** Ersparnis gegenüber der nächsten Tankstelle, mit eigenem Verbrauch, Tankmenge und echter Fahrstrecke
- Öffnungszeiten: „geöffnet bis 22:00“, „schließt bald“, „öffnet morgen 6:00“
- Österreich (E-Control) und Tschechien (amtlicher Höchstpreis) gleich mit dabei
- Preis-Radar: Prognose für die nächsten 24 Stunden und Rückblick auf die letzte Woche
- Preisverlauf und beste Uhrzeit pro Tankstelle, aus den eigenen gespeicherten Preisen
- Tanken auf der Strecke: günstige Tankstellen entlang der Route, mit Umweg und Fahrtkosten
- Tankstand und Reichweite, Fahrmodus mit großer Anzeige
- Favoriten, Filter nach Marke und Ausstattung (Waschanlage, Shop …)
- Karte mit Preisen, Navigation mit Apple Karten oder Google Maps
- Hell und dunkel, Deutsch und Englisch
- Backup sichern und laden, funktioniert offline mit den zuletzt geladenen Preisen

## Datenschutz

Es gibt kein Konto, kein Tracking und keinen eigenen Server. Einstellungen, Favoriten und Verlauf bleiben im Browser-Speicher des Geräts. Das Gerät fragt die Dienste direkt ab: Tankerkönig, E-Control, OpenStreetMap (Nominatim, Overpass, Kartenkacheln) und OSRM für Routen. Details stehen in der App unter Einstellungen › Datenschutz.

## Datenquellen

| Was | Quelle | Lizenz |
| --- | --- | --- |
| Preise Deutschland | [Tankerkönig](https://creativecommons.tankerkoenig.de), Quelle MTS-K | CC BY 4.0 |
| Preise Österreich | [E-Control Spritpreisrechner](https://www.e-control.at) | |
| Höchstpreise Tschechien | Finanzministerium ČR, Wechselkurs der EZB | |
| Langzeit-Preise | Weekly Oil Bulletin der EU-Kommission | |
| Karte, Orte, Tankstellen CZ | © OpenStreetMap-Mitwirkende | ODbL |
| Routen | [OSRM](https://project-osrm.org) | |
| Kartenbibliothek | [Leaflet](https://leafletjs.com), liegt unter `vendor/leaflet` | BSD-2 |

Alle Angaben ohne Gewähr.

## Aufbau

Kein Framework, kein Build-Schritt – die Dateien werden so ausgeliefert, wie sie im Repo liegen (GitHub Pages).

```
index.html          Grundgerüst der Seite
style.css           komplettes Aussehen (Glas-Look, hell/dunkel)
app.js              die App: Laden der Preise, Liste, Karte, Detailseite, Einstellungen
i18n-en.js          englische Übersetzung, wird nur bei Englisch geladen
sw.js               Service Worker für den Offline-Betrieb
docs/               Bildschirmfotos für diese README
data/               Daten für Tschechien und die EU-Preise (von GitHub Actions aktualisiert)
logos/              Logos der Tankstellen-Marken
scripts/            Python-Skripte, die data/ und logos/ erzeugen
```

Die Skripte in `scripts/` laufen als GitHub Actions (`.github/workflows/`): Tschechien täglich, EU-Preise wöchentlich, Logos bei Bedarf.

### Lokal starten

Ein beliebiger statischer Webserver reicht, z. B.

```sh
python3 -m http.server 8000
```

und dann http://localhost:8000 öffnen. Formatiert wird mit [Prettier](https://prettier.io) (`npx prettier --write app.js style.css`).

### Tankerkönig-Key

Die App bringt einen API-Key für Tankerkönig mit (`KEY0` in `app.js`). Bei einer reinen Web-App ist der Key ohnehin im Browser sichtbar. Wer am Code weiterbaut, holt sich bitte einen eigenen, kostenlosen Key unter [onboarding.tankerkoenig.de](https://onboarding.tankerkoenig.de).
