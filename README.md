# Tankradar

Günstig tanken in deiner Nähe – als Web-App fürs Handy, ohne Konto und ohne Werbung.

**App öffnen:** https://pmgamer123.github.io/tankradar/

Auf dem iPhone in Safari öffnen, auf **Teilen** und dann **Zum Home-Bildschirm** tippen. Auf Android im Chrome-Menü **App installieren** wählen. Danach startet Tankradar wie eine eigene App.

## Live-Preise

Echte Preise für Deutschland kommen von [Tankerkönig](https://creativecommons.tankerkoenig.de). Dafür braucht jede Person einen eigenen, kostenlosen API-Key: auf [onboarding.tankerkoenig.de](https://onboarding.tankerkoenig.de) registrieren und den Key aus der E-Mail in den Einstellungen einfügen. Ohne Key zeigt die App Beispielpreise; Österreich und Tschechien funktionieren auch ohne Key.

## Funktionen

- Günstigste Tankstelle im Umkreis von 1–30 km, für Super E5, E10 und Diesel
- Lohnt sich der Umweg? Mit eigenem Verbrauch, eigener Tankmenge und echter Fahrstrecke (OpenStreetMap-Routing)
- Öffnungszeiten überall: „geöffnet bis 22:00“, „schließt bald“, „öffnet morgen 6:00“ und Wochenübersicht (Deutschland über Tankerkönig, Österreich über E-Control, Tschechien aus OpenStreetMap)
- Live-Standort: Ort und Entfernungen wandern unterwegs mit, Preise werden ab 2 km neu geladen
- Ländervergleich Deutschland / Österreich / Tschechien mit Ersparnis inklusive Anfahrt
- Tschechien: Tankstellen mit dem amtlichen Höchstpreis (täglich per GitHub Action aktualisiert), eigener Preis in Kč eintragbar
- Tanken auf der Strecke: günstigste Tankstellen an der Route, mit Umweg, Fahrtkosten und Google-Maps-Zwischenstopp
- Tankstand und Reichweite, mit einstellbarer Warnung
- Fahrmodus: große Anzeige der besten Tankstellen in Fahrtrichtung, Bildschirm bleibt an
- Tank-Tipp: jetzt tanken oder warten (12-Uhr-Regel bis Ende 2026, danach eigener Verlauf)
- Preisverlauf, Zielpreis und „Deine beste Tankzeit“ aus den eigenen gespeicherten Preisen
- Favoriten mit Preistrend, Marken-Filter, Autobahn-Tankstellen ausblendbar
- Tankbuch mit Monats- und Jahresbilanz, echtem Verbrauch, Kosten pro 100 km und CSV-Export
- Karte mit Preisen, Navigation mit Apple Karten, Google Maps oder Waze
- Einstellungen für Design (hell/dunkel), Startseite, Länder, Fahrmodus und mehr
- Backup sichern und laden, z. B. für einen Handywechsel
- Funktioniert offline mit den zuletzt geladenen Preisen

## Datenschutz

Es gibt kein Konto, kein Tracking und keinen eigenen Server. Einstellungen, Favoriten, Verlauf und Tankbuch bleiben im Browser-Speicher des Geräts. Das Gerät fragt die Dienste direkt ab: Tankerkönig, E-Control, OpenStreetMap (Nominatim, Kartenkacheln), OSRM-Routing und – abschaltbar – Google für die Marken-Logos. Details stehen in der App unter Einstellungen › Datenschutz.

## Datenquellen

Preise Deutschland: Tankerkönig, CC BY 4.0, Quelle MTS-K · Österreich: E-Control · Tschechien: Höchstpreise vom Finanzministerium ČR, Wechselkurs der EZB · Karten, Orte, tschechische Tankstellen und Routen: © OpenStreetMap-Mitwirkende (ODbL), OSRM · Karte: Leaflet (BSD-2, liegt unter `vendor/leaflet`). Alle Angaben ohne Gewähr.

## Technik

Eine einzige `index.html` ohne Build-Schritt, dazu `sw.js` für den Offline-Betrieb. Die tschechischen Daten erzeugt `scripts/cz_data.py` (läuft als GitHub Action, siehe `.github/workflows/cz-data.yml`).
