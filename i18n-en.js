// Tankradar – English. Only loaded when the app language is English.
// Translates the German interface on the fly: whole texts first, then texts with numbers (# = number),
// then known phrases inside longer texts. Numbers keep their order.
(() => {
  const D = {
    // ---------- Allgemein
    Tankradar: 'Tankradar',
    Preise: 'Prices',
    Karte: 'Map',
    Favoriten: 'Favourites',
    Bereiche: 'Sections',
    Einstellungen: 'Settings',
    'Einstellungen durchsuchen': 'Search settings',
    '‹ Einstellungen': '‹ Settings',
    Zurück: 'Back',
    Schließen: 'Close',
    Abbrechen: 'Cancel',
    Speichern: 'Save',
    Löschen: 'Delete',
    Bearbeiten: 'Edit',
    Details: 'Details',
    Route: 'Route',
    Los: 'Go',
    'Mehr dazu': 'Learn more',
    Ok: 'OK',
    Hinweis: 'Note',
    Antwort: 'Answer',
    Aktualisieren: 'Refresh',
    'Preise aktualisieren': 'Refresh prices',
    'Lädt …': 'Loading …',
    'Wird geladen …': 'Loading …',
    Alle: 'All',
    Aus: 'Off',
    Immer: 'Always',
    'Immer an': 'Always on',
    Aktiv: 'Active',
    Kostenlos: 'Free',
    Empfohlen: 'Recommended',
    bereit: 'ready',
    jetzt: 'now',
    Jetzt: 'Now',
    heute: 'today',
    'gerade eben': 'just now',
    gleich: 'same',
    'Ort, PLZ oder Adresse': 'Place, postcode or address',
    Suchort: 'Search location',
    Tankstelle: 'Station',
    Tankstellen: 'Stations',
    'Tankst.': 'stations',
    '# Tankstellen': '# stations',
    '# Tankst.': '# stations',
    '# Tankstelle': '# station',
    Liter: 'litres',
    Min: 'min',
    Std: 'h',
    Tag: 'day',
    Tage: 'days',
    Tagen: 'days',
    '# Min': '# min',
    '# Std': '# h',
    '# Stunden': '# hours',
    '# Tage': '# days',
    '# Jahr': '# year',
    '# Jahre': '# years',
    '# Mon': '# mo',
    'vor # Min': '# min ago',
    'um #': 'at #',
    'um #.': 'at #.',
    'ab #': 'from #',
    'bis #': 'until #',
    'alle # Min': 'every # min',
    Deutschland: 'Germany',
    Österreich: 'Austria',
    Tschechien: 'Czechia',
    Länder: 'Countries',
    '· Österreich': '· Austria',
    '· Tschechien': '· Czechia',
    '(AT)': '(AT)',
    '(CZ)': '(CZ)',
    OFFLINE: 'OFFLINE',
    'Live ·': 'Live ·',
    LIVE: 'LIVE',
    Beispiel: 'Sample',
    Beispielpreise: 'Sample prices',
    Beispielort: 'Sample town',
    '(Beispielmodus)': '(sample mode)',
    'Super E5': 'Super E5',
    'Super E10': 'Super E10',
    Diesel: 'Diesel',
    'Super 95': 'Super 95',
    'N · # km': 'N · # km',
    'NO · # km': 'NE · # km',
    'O · # km': 'E · # km',
    'SO · # km': 'SE · # km',
    'S · # km': 'S · # km',
    'SW · # km': 'SW · # km',
    'W · # km': 'W · # km',
    'NW · # km': 'NW · # km',

    // ---------- Kopf, Suche, Filter
    'Kein Standort': 'No location',
    'Standort wird gesucht…': 'Finding your location…',
    'Standort wird gesucht …': 'Finding your location …',
    'Aktueller Standort': 'Current location',
    'Aktuellen Standort verwenden': 'Use current location',
    '📍 Mein Standort': '📍 My location',
    'Dein Standort': 'Your location',
    'Mein Standort': 'My location',
    'Letzte Suchen': 'Recent searches',
    'Noch keine Suchen': 'No searches yet',
    'Nichts gefunden.': 'Nothing found.',
    Umkreis: 'Radius',
    Geöffnet: 'Open',
    '24 h': '24 h',
    Marken: 'Brands',
    'Sortieren nach': 'Sort by',
    Preis: 'Price',
    Nähe: 'Distance',
    Gesamt: 'Total',
    'A–Z': 'A–Z',
    Ersparnis: 'Savings',
    Fahrmodus: 'Drive mode',
    'Fahrmodus beenden': 'Exit drive mode',
    'Alle Filter zurücksetzen': 'Reset all filters',
    'Filter zurückgesetzt': 'Filters reset',

    // ---------- Startseite / Hero / Liste
    "Los geht's": "Let's go",
    'Wo bist du?': 'Where are you?',
    'Tippe auf den Pfeil oben, um deinen Standort zu verwenden, oder suche nach einem Ort.':
      'Tap the arrow above to use your location, or search for a place.',
    'Suche Tankstellen…': 'Searching for stations…',
    'Tankstellen werden gesucht …': 'Looking for stations …',
    'Keine Treffer': 'No results',
    'Nichts im Umkreis von # km': 'Nothing within # km',
    'Nichts im Umkreis von': 'Nothing within',
    'Vergrößere den Umkreis oder zeige auch geschlossene Tankstellen.':
      'Increase the radius or show closed stations too.',
    'Vergrößere den Umkreis.': 'Increase the radius.',
    'Vergrößere den Umkreis': 'Increase the radius',
    'oder zeige auch geschlossene Tankstellen': 'or show closed stations too',
    'Keine, die rund um die Uhr offen ist. Vergrößere den Umkreis oder schalte „# h“ aus.':
      'None open around the clock. Increase the radius or switch off “# h”.',
    'Suche Tankstellen, die rund um die Uhr offen sind …': 'Looking for stations open around the clock …',
    'Keine Tankstelle passt zu deinen Filtern.': 'No station matches your filters.',
    'Bester Deal': 'Best deal',
    Günstigste: 'Cheapest',
    '♥ Lieblingsmarke': '♥ Favourite brand',
    Zielpreis: 'Target price',
    'Bester Deal · Diesel': 'Best deal · Diesel',
    'Bester Deal · Super E#': 'Best deal · Super E#',
    'Am besten · Diesel': 'Best · Diesel',
    'Am besten · Super E#': 'Best · Super E#',
    'Bester Deal · Tippe auf einen Preis': 'Best deal · Tap a price',
    'Weiter fahren lohnt nicht': "Driving further isn't worth it",
    'ggü.': 'vs.',
    bei: 'at',
    'Anfahrt schon abgezogen': 'trip already deducted',
    'l – Anfahrt schon abgezogen': 'l – trip already deducted',
    nächste: 'nearest',
    'nächste Tankstelle': 'nearest station',
    'spart # €': 'saves # €',
    'spart mind. # €': 'saves at least # €',
    'spart mindestens # €': 'saves at least # €',
    '+# €': '+# €',
    '# € gesamt': '# € total',
    '# € teurer': '# € more',
    '# € teurer als die nächste': '# € more than the nearest',
    'teurer als die nächste': 'more than the nearest',
    teurer: 'more expensive',
    günstig: 'cheap',
    'Weitere # anzeigen': 'Show # more',
    'Alle # Tankstellen anzeigen': 'Show all # stations',
    'Weniger anzeigen': 'Show less',
    'Kurzes Tippen gespürt? Dann klappt die Haptik.': 'Felt a short tap? Then haptics work.',
    'Nichts gespürt? Manche iOS-Versionen erlauben Web-Apps kein Vibrieren.':
      'Felt nothing? Some iOS versions don’t let web apps vibrate.',
    'vor Ort oft günstiger': 'often cheaper on site',
    'vor Ort meist günstiger': 'often cheaper at the pump',
    'Höchstpreis vom Staat': 'Official price cap',
    'Tankrabatt endet in # Tagen': 'Fuel discount ends in # days',
    'So günstig wie seit 7 Tagen nicht': 'Cheapest in 7 days',
    'Teuer für diese Woche': 'Pricey for this week',
    'Genau im 7-Tage-Schnitt': 'Right at the 7-day average',
    '# ct unter dem 7-Tage-Schnitt': '# ct below the 7-day average',
    '# ct über dem 7-Tage-Schnitt': '# ct above the 7-day average',
    'Bester Preis in deiner Nähe': 'Best price near you',
    '# Preise · # Tage': '# prices · # days',
    '# Preise · # Tag': '# prices · # day',
    '12-Uhr-Regel & ADAC': 'Noon rule & ADAC',
    'Tagesverlauf laut ADAC': 'Daily pattern per ADAC',
    'Nach Updates suchen': 'Check for updates',
    'Du hast schon die neueste Version': 'You already have the latest version',
    'Gerade keine Verbindung – versuch es gleich noch mal': 'No connection right now – try again in a moment',
    'mehr als der Schnitt im Umkreis': 'more than the local average',
    'Genau so viel wie der Schnitt im Umkreis': 'Exactly the local average',
    'Dieses Jahr schon # € gespart': 'Already # € saved this year',
    'Verglichen mit dem Durchschnittspreis in deiner Nähe': 'Compared with the average price near you',
    Rückgängig: 'Undo',
    'Eintrag entfernt': 'Entry removed',
    'Am günstigsten ist es': 'The cheapest day is',
    'günstigster Tag': 'cheapest day',
    'teuerster Tag': 'priciest day',
    'Ø-Preis pro Tag': 'avg. price per day',
    'Vibration testen': 'Test vibration',
    'Haptik ist ausgeschaltet': 'Haptics are turned off',
    'Kurz vibriert?': 'Did it vibrate?',
    'Nichts gespürt? Am iPhone unter Einstellungen › Töne & Haptik die System-Haptik einschalten.':
      'Felt nothing? On your iPhone, turn on System Haptics under Settings › Sounds & Haptics.',
    'Update bereit': 'Update ready',
    'Neue Version von Tankradar': 'A new version of Tankradar',
    Laden: 'Load',
    'Deine Daten gehören dir. Tankradar sammelt nichts über dich.':
      'Your data belongs to you. Tankradar collects nothing about you.',
    'Kein Konto': 'No account',
    'Ohne Anmeldung': 'No sign-up',
    'Keine Werbung': 'No ads',
    Nirgends: 'Anywhere',
    'Kein Tracking': 'No tracking',
    'Keine Analyse': 'No analytics',
    'Auf deinem iPhone': 'On your iPhone',
    'Einstellungen, Favoriten, Orte und Preisverlauf. Nichts davon geht an einen Server – außer du teilst selbst ein Backup.':
      'Settings, favourites, places and price history. None of it goes to a server – unless you share a backup yourself.',
    'Nur mit deiner Erlaubnis und nur, solange die App offen ist.':
      'Only with your permission and only while the app is open.',
    'Diese Dienste fragt dein Gerät direkt': 'Services your device contacts directly',
    'Preise und Öffnungszeiten in Deutschland': 'Prices and opening hours in Germany',
    'Preise in Österreich – nur in Grenznähe, abschaltbar':
      'Prices in Austria – only near the border, can be turned off',
    'Ortssuche, Karte im Kartenbereich und Fahrmodus, Ausstattung einer Tankstelle, wenn du sie öffnest':
      "Place search, the map in the Map tab and drive mode, a station's amenities when you open it",
    'Stellt die App bereit, dazu die Daten für Tschechien': 'Hosts the app, plus the data for Czechia',
    'Wie bei jeder Website': 'Like any website',
    'Diese Dienste sehen deine IP-Adresse und die jeweilige Anfrage – mehr nicht.':
      'These services see your IP address and the request itself – nothing more.',
    'Alles löschen': 'Delete everything',
    'Einstellungen › Daten & Backup': 'Settings › Data & backup',
    'Oder die Website-Daten im Browser entfernen': 'Or remove the website data in your browser',
    'günstiger als beim letzten Preis': 'cheaper than the last price',
    'teurer als beim letzten Preis': 'more than the last price',
    'Stand #': 'As of #',
    'Stand gerade eben': 'As of just now',
    teuer: 'expensive',
    '# € gespart · #× getankt': '# € saved · #× filled up',
    '# Std # Min': '# h # min',
    '≈ # km Reichweite': '≈ # km range',
    'ca. # von # l · # l/# km': 'approx. # of # l · # l/# km',
    'günstig #': 'cheap #',
    '# teuer': '# expensive',
    '# € gespart': '# € saved',
    'Einmal „Hier getankt“': 'Once “Filled up here”',
    'Gesamt bei # l, Anfahrt einfache Strecke': 'Total for # l, incl. one-way drive',
    'Gesamt bei # l, Anfahrt hin & zurück': 'Total for # l, incl. drive there & back',
    'Bisher:': 'So far:',
    'letzte # Tage': 'last # days',
    Stand: 'As of',
    'Ab # km Restreichweite': 'From # km of range left',
    'Du tankst meist # l': 'You usually fill up # l',
    'von # € · geschafft 🎉': 'of # € · done 🎉',
    'von # € · noch # €': 'of # € · # € to go',
    'von # €': 'of # €',
    'Spar-Ziel #': 'Savings goal #',
    '#× getankt · gegenüber dem Schnitt im Umkreis': '#× filled up · compared with the local average',
    '#× getankt · diese Woche # € · gegenüber dem Schnitt im Umkreis':
      '#× filled up · # € this week · compared with the local average',
    'Zielpreis erreicht · günstig bis #': 'Target price reached · cheap until #',
    'Wochentief · günstig bis #': 'Weekly low · cheap until #',
    'Am günstigsten ab Mitternacht': 'Cheapest from midnight',
    'Am günstigsten morgen ab #': 'Cheapest tomorrow from #',
    'Am günstigsten ab #': 'Cheapest from #',
    'Am günstigsten bis #': 'Cheapest until #',
    'Günstig bis #': 'Cheap until #',
    'Preise dürfen nur um # steigen – am günstigsten kurz davor.': 'Prices may only rise at # – cheapest just before.',
    'Bereiche mit „Immer da“ lassen sich nicht ausblenden. „Sorte & Filter“ steht immer über deinen Karten – nur der Tank-Tipp darf darüber.':
      "Sections marked “Always on” can't be hidden. “Fuel & filters” always sits above your cards – only the fuel tip may go above it.",
    'Beim Öffnen nur der beste Preis auf einen Blick – „Ganze App öffnen“ führt weiter':
      'On launch, just the best price at a glance – “Open full app” takes you further',
    '◂ # km kürzer': '◂ # km shorter',
    'Du sparst # € – das ist dein „Bester Deal“': "You save # € – that's your “Best deal”",
    '# von # Ländern an': '# of # countries on',
    'Öffnet Google Maps · auch in': 'Opens Google Maps · also in',
    'Öffnet Apple Karten · auch in': 'Opens Apple Maps · also in',
    bezahlt: 'paid',
    'Für Tankstellen in Deutschland, drei Wochen lang gespeichert': 'For stations in Germany, kept for three weeks',
    'Bis 31.12.2026 nach der 12-Uhr-Regel, danach ohne. Sobald genug eigene Daten da sind, nach deinen echten Preisen.':
      "Until 31 Dec 2026 by the 12 o'clock rule, then without. Once there is enough data of your own, by your real prices.",
    'Zuhause und Arbeit speichern – mit einem Tipp bist du dort.': "Save home and work – one tap and you're there.",
    'Automatisch orten': 'Locate automatically',
    'Die zweitbeste Wahl, Anfahrt eingerechnet – falls die erste nicht passt.':
      "The second-best choice, drive included – in case the first doesn't suit you.",
    'Weiter fahren lohnt sich nicht – die nächste ist schon die beste Wahl.':
      "Driving further doesn't pay off – the nearest one is already the best choice.",
    '· dreimal: wieder normal. Die Zahl zeigt, wie viele es in der Nähe gibt.':
      '· three times: back to normal. The number shows how many are nearby.',
    ausblenden: 'hide',
    '· zweimal:': '· twice:',
    'Einmal tippen:': 'Tap once:',
    'gegenüber dem Schnitt im Umkreis': 'compared with the local average',
    'Hier sind die günstigsten Tankstellen in deiner Nähe.': 'Here are the cheapest stations near you.',
    Günstig: 'Cheap',
    'Am günstigsten': 'Cheapest',
    'Nimmt deinen letzten Ort. Neu orten: Pfeil in der Suchleiste':
      'Uses your last place. To locate again: arrow in the search bar',
    'Was du gegenüber der nächsten Tankstelle sparst, Anfahrt schon abgezogen':
      'What you save compared with the nearest station, with the drive already deducted',
    'Was weiter weg liegt, wird nie als „Bester Deal“ empfohlen. Gezählt wird nur der Mehrweg gegenüber der nächsten Tankstelle.':
      'Anything further away is never recommended as “Best deal”. Only the extra distance compared with the nearest station counts.',
    'So viel musst du mindestens sparen, damit Tankradar eine weiter entfernte Tankstelle empfiehlt.':
      'You need to save at least this much for Tankradar to recommend a station further away.',
    'Blendet Favoriten aus, die gerade keinen Preis melden': "Hides favourites that aren't reporting a price right now",
    'Gilt für alle Sorten und auch beim Planen einer Strecke. In der Detailansicht steht der Rabatt direkt beim Preis.':
      'Applies to all fuels and to route planning. In the details the discount is shown right next to the price.',
    'Wie voll ist dein Tank? Dann zeigt dir Tankradar, wo du spätestens tanken musst.':
      'How full is your tank? Then Tankradar shows where you need to fill up at the latest.',
    'Laut OpenStreetMap. Dort ist nicht jede Tankstelle vollständig eingetragen – gezeigt werden nur sichere Treffer.':
      'According to OpenStreetMap. Not every station is fully listed there – only sure matches are shown.',
    'Tippe oben auf den Pfeil für deinen Standort – oder such nach einem Ort.':
      'Tap the arrow above to use your location – or search for a place.',
    'Dein Browser gibt keinen Standort frei. Such oben nach einem Ort.':
      "Your browser doesn't share a location. Search for a place above.",
    'Dein Standort ließ sich nicht bestimmen. Such oben nach einem Ort.':
      "Couldn't find your location. Search for a place above.",
    'Der Routen-Dienst antwortet gerade nicht. Versuch es gleich noch mal.':
      "The routing service isn't responding. Try again shortly.",
    'Ausstattung gerade nicht abrufbar. Versuch es gleich noch mal.':
      'Amenities unavailable right now. Try again shortly.',
    'Beim Start: Sorte & Umkreis': 'On start: fuel & radius',
    'Anzeige & Karte': 'Display & map',
    Liste: 'List',
    'Gewählter Ort': 'Chosen place',
    'Guten Morgen.': 'Good morning.',
    'Hallo.': 'Hello.',
    'Guten Abend.': 'Good evening.',
    'Gute Nacht.': 'Good night.',
    'Günstigster Preis der Woche': 'Lowest price this week',
    'Noch mal': 'Try again',
    'Ort suchen': 'Search place',
    'Echte Preise sind gerade nicht verfügbar.': 'Live prices are not available right now.',
    'Gerade keine Preise': 'No prices right now',
    'Preise konnten nicht geladen werden': 'Prices could not be loaded',
    'Noch mal versuchen': 'Try again',
    'Gerade hat keine geöffnet.': 'None is open right now.',
    'Hier meldet gerade keine Tankstelle einen Preis.': 'No station here is reporting a price right now.',
    'Umkreis # km': 'Radius # km',
    'Filter entfernen': 'Remove filter',
    '„# h“ aus': 'Turn off “# h”',
    'Auch geschlossene': 'Include closed',
    'Keine mit Waschanlage eingetragen.': 'None listed with a car wash.',
    'Keine mit Shop eingetragen.': 'None listed with a shop.',
    'Keine mit Waschanlage und Shop eingetragen.': 'None listed with a car wash and shop.',
    'Keine, die rund um die Uhr offen ist.': 'None open around the clock.',
    'Tankerkönig nimmt gerade keine Anfragen an. Versuch es in ein paar Minuten noch einmal.':
      'Tankerkönig is not accepting requests right now. Try again in a few minutes.',
    'Tankerkönig ist gerade nicht erreichbar. Versuch es gleich noch einmal.':
      'Tankerkönig cannot be reached right now. Try again in a moment.',
    'Tankerkönig nimmt gerade keine Anfragen an – du siehst die Preise von # Uhr.':
      'Tankerkönig is not accepting requests right now – showing prices from #.',
    'Tankerkönig ist gerade nicht erreichbar – du siehst die Preise von # Uhr.':
      'Tankerkönig cannot be reached right now – showing prices from #.',
    'seit heute früh +# ct': 'since this morning +# ct',
    Bedienung: 'Controls',
    'seit heute früh −# ct': 'since this morning −# ct',
    // ---------- Lohnt-sich-Karte neu, Darstellung
    'Lohnt sich – du sparst': 'Worth it – you save',
    'Teurer als die nächste': 'Pricier than the nearest',
    'Pro Liter': 'Per litre',
    'Wie das iPhone': 'Like the iPhone',
    'Hell am Tag, dunkel am Abend – automatisch': 'Light by day, dark in the evening – automatically',

    // ---------- Ausstattung als Kacheln
    'Was es hier gibt': "What's here",
    '1 Extra': '1 extra',

    // ---------- Preisverlauf + Uhrzeit
    'Beste Uhrzeit': 'Best time',
    'aus # Tagen nach Uhrzeit': 'from # days by time of day',
    'aus # Tag nach Uhrzeit': 'from # day by time of day',

    // ---------- Tschechien-Karte neu, Fahrt + Tankmenge
    'Wie viel tankst du?': 'How much are you filling?',
    'bei # l': 'at # l',
    '#-Preis an der Säule gesehen?': 'Seen the # price at the pump?',
    'Neuer #-Preis an der Säule?': 'New # price at the pump?',
    'Super 95-Preis an der Säule gesehen?': 'Seen the Super 95 price at the pump?',
    'E10-Preis an der Säule gesehen?': 'Seen the E10 price at the pump?',
    'Diesel-Preis an der Säule gesehen?': 'Seen the Diesel price at the pump?',
    'Neuer Super 95-Preis an der Säule?': 'New Super 95 price at the pump?',
    'Neuer E10-Preis an der Säule?': 'New E10 price at the pump?',
    'Neuer Diesel-Preis an der Säule?': 'New Diesel price at the pump?',
    'Trag ihn ein – dann rechnet Tankradar hier mit dem echten Preis.':
      'Enter it – then Tankradar uses the real price here.',
    'Diesel · Höchstpreis': 'Diesel · price cap',
    'Benzin · Höchstpreis': 'Petrol · price cap',
    '# € pro Liter': '# € per litre',
    'eingetragen am #': 'entered on #',
    'Amtlicher Höchstpreis: Teurer darf keine Tankstelle sein, oft ist es an der Säule etwas günstiger. Kurs der EZB.':
      'Official price cap: no station may charge more, often it is a bit cheaper at the pump. ECB exchange rate.',

    // ---------- Quellen & Lizenzen neu
    'Tankradar nutzt offene Daten. Danke an alle, die sie bereitstellen.':
      'Tankradar uses open data. Thanks to everyone who provides it.',
    'Preise und Öffnungszeiten in Deutschland, Daten der MTS-K': 'Prices and opening hours in Germany, data from MTS-K',
    'Spritpreisrechner für Österreich': 'Fuel price calculator for Austria',
    'Höchstpreise für Tschechien': 'Maximum prices for Czechia',
    'Europäische Zentralbank': 'European Central Bank',
    'Wechselkurs Kronen in Euro': 'Exchange rate koruna to euro',
    'Karte & Wege': 'Map & routes',
    'Karte, Ortssuche, Ausstattung und Tankstellen in Tschechien. © OpenStreetMap-Mitwirkende':
      'Map, place search, amenities and stations in Czechia. © OpenStreetMap contributors',
    'Fahrstrecke und Fahrzeit': 'Driving distance and time',
    Kartendarstellung: 'Map display',
    'Website-Symbole der Anbieter über Google. Die Marken gehören ihren Inhabern.':
      'Website icons of the providers via Google. The brands belong to their owners.',
    'Privates Projekt': 'Private project',
    'Ohne Verbindung zu den genannten Anbietern oder Marken. Alle Angaben ohne Gewähr.':
      'Not affiliated with the providers or brands named. All information without guarantee.',

    // ---------- Detailseite neu, App-Tour
    'Platz # von #': 'Rank # of #',
    'verglichen mit': 'compared with',
    Merken: 'Save',
    'Jetzt vergl.': 'Compare now',
    Vergleichsbasis: 'Baseline',
    'zu wenig Daten': 'not enough data',
    'Tipp: bis ½ · # l': 'Tip: to ½ · # l',
    'Tipp: bis ¾ · # l': 'Tip: to ¾ · # l',
    'Tipp: bis Voll · # l': 'Tip: to full · # l',
    '# Extras': '# extras',
    'Tief #': 'Low #',
    'App-Tour starten': 'Start app tour',
    'App-Tour': 'App tour',
    Überspringen: 'Skip',
    Weiter: 'Next',
    'Los geht’s': "Let's go",
    'Hier steht immer die Tankstelle, bei der du mit Anfahrt am meisten sparst. Wisch zur Seite für die günstigste und die nächste.':
      'This always shows the station where you save the most, including the drive. Swipe sideways for the cheapest and the nearest.',
    'Wähle Super 95, E10 oder Diesel, stell den Umkreis ein und filtere nach Marken, Waschanlage oder Shop.':
      'Choose Super 95, E10 or Diesel, set the radius and filter by brand, car wash or shop.',
    'Wischen in der Liste': 'Swipe in the list',
    'Nach links wischen = Favorit, nach rechts = Route. Antippen zeigt alle Details zur Tankstelle.':
      'Swipe left = favourite, right = route. Tap to see all details about the station.',
    'Zeigt, wann es in den nächsten 24 Stunden wohl günstiger wird – und wie die letzte Woche lief.':
      'Shows when it will probably get cheaper in the next 24 hours – and how last week went.',
    'Karte & Favoriten': 'Map & favourites',
    'Unten wechselst du zur Karte mit allen Preisen und zu deinen gespeicherten Tankstellen.':
      'At the bottom you switch to the map with all prices and to your saved stations.',
    'Hier stellst du Auto, Verbrauch, Design und vieles mehr ein. Tipp: Oben runterziehen aktualisiert die Preise.':
      'Set up your car, consumption, design and much more here. Tip: pull down at the top to refresh prices.',

    'Dein Preis-Radar': 'Your price radar',
    Prognose: 'Forecast',
    'Rückblick · letzte # Tage': 'Review · last # days',
    'Prognose · nächste # Stunden': 'Forecast · next # hours',
    'Nächste # h': 'Next # h',
    'Letzte # Tage': 'Last # days',
    // ---------- Runde .29.11: Prognose, Ausstattung, Skelette
    'Preis-Prognose': 'Price forecast',
    'nächste # Stunden': 'next # hours',
    'Jetzt ist gut': 'Now is good',
    'in den nächsten 24 h wohl nicht günstiger': 'probably not cheaper in the next 24 h',
    'wahrscheinlich am günstigsten': 'probably cheapest',
    'heute #': 'today #',
    'Morgen früh (#) wahrscheinlich': 'Tomorrow morning (#) probably',
    'als jetzt – also lieber heute tanken.': 'than now – better fill up today.',
    'als jetzt.': 'than now.',
    'Schätzung aus deinem Preisverlauf der letzten # Tage – keine Garantie.':
      'Estimate from your price history of the last # days – no guarantee.',
    'Für die Prognose sammelt Tankradar noch Daten (# von # Tagen). Öffne die App ab und an zu verschiedenen Uhrzeiten.':
      'Tankradar is still collecting data for the forecast (# of # days). Open the app now and then at different times.',
    Filter: 'Filter',
    'Autowäsche an oder direkt neben der Tankstelle': 'Car wash at or right next to the station',
    'Mit Shop oder Kiosk für Snacks und Getränke': 'With a shop or kiosk for snacks and drinks',
    'Laut OpenStreetMap – nicht jede Tankstelle ist dort vollständig eingetragen. Gezeigt werden nur Tankstellen, bei denen es sicher eingetragen ist.':
      "According to OpenStreetMap – not every station is fully listed there. Only stations where it's definitely listed are shown.",
    'Suche Ausstattung in der Nähe …': 'Looking up facilities nearby …',
    'Ausstattung gerade nicht abrufbar – versuch es gleich nochmal':
      "Facilities can't be loaded right now – try again shortly",
    'Keine mit Waschanlage eingetragen. Vergrößere den Umkreis oder nimm den Filter raus.':
      'None with a car wash listed. Increase the radius or remove the filter.',
    'Keine mit Shop eingetragen. Vergrößere den Umkreis oder nimm den Filter raus.':
      'None with a shop listed. Increase the radius or remove the filter.',
    'Keine mit Waschanlage und Shop eingetragen. Vergrößere den Umkreis oder nimm den Filter raus.':
      'None with a car wash and shop listed. Increase the radius or remove the filter.',

    // ---------- Runde .29.9: Vektor-Karte, beste Uhrzeit, Tankmenge, Kacheln, Konfetti
    'Scharfe Vektor-Karte': 'Sharp vector map',
    'Gestochen scharf, mit echtem Dunkelmodus': 'Crisp and sharp, with a real dark mode',
    'Beste Uhrzeit hier': 'Best time here',
    'aus # Tagen an dieser Tankstelle': 'from # days at this station',
    'aus # Tag an dieser Tankstelle': 'from # day at this station',
    'Noch zu wenig Daten. Öffne Tankradar ab und an zu verschiedenen Uhrzeiten – nach ein paar Tagen siehst du hier, wann genau diese Tankstelle am günstigsten ist.':
      "Not enough data yet. Open Tankradar now and then at different times – after a few days you'll see here when exactly this station is cheapest.",
    'meist am günstigsten': 'usually cheapest',
    'kaum Unterschied': 'hardly any difference',
    'Am teuersten ist es hier meist gegen': "It's usually most expensive here around",
    '. Bei # l sparst du im günstigen Fenster rund': '. With # l you save about',
    'im günstigen Fenster': 'in the cheap window',
    'Wie viel tanken?': 'How much to fill?',
    'Tankstand unbekannt – gerechnet ab leer': 'Fuel level unknown – calculated from empty',
    'Tank gerade bei # %': 'Tank currently at # %',
    Gerade: 'Right now',
    '# ct günstiger': '# ct cheaper',
    '# ct teurer': '# ct more expensive',
    'als hier üblich – lohnt sich, voll zu machen.': 'than usual here – worth filling up.',
    'als hier üblich – tank nur so viel wie nötig und den Rest später.':
      'than usual here – only fill what you need and the rest later.',
    'Normaler Preis – tank so viel, wie du brauchst.': 'Normal price – fill up as much as you need.',
    Tipp: 'Tip',
    'bis ½': 'to ½',
    'bis ¾': 'to ¾',
    'bis Voll': 'to full',
    '# l': '# l',
    'Kachel-Ansicht': 'Tile view',
    'Tank-Tipp, Tankstand, Ersparnis und Favoriten als kompakte Kacheln':
      'Fuel tip, fuel level, savings and favourites as compact tiles',
    'Zum Eintragen antippen': 'Tap to enter',
    '#× getankt': 'filled up #×',
    'noch nichts getankt': 'nothing filled yet',
    gespeichert: 'saved',
    'noch keine': 'none yet',
    'günstig bis #': 'cheap until #',
    'günstiger ab #': 'cheaper from #',
    'günstiger #': 'cheaper #',
    'Wie voll ist dein Tank gerade?': 'How full is your tank right now?',
    'Spar-Ziel # erreicht! 🎉': 'Savings goal # reached! 🎉',

    'Unterm Strich': 'Bottom line',
    'beide gleich teuer': 'both cost the same',
    'Weg (Straße)': 'Distance (road)',
    'Unser Vorschlag': 'Our pick',
    'Mit diesem Stopp losfahren': 'Go with this stop',
    'Tank leer': 'Tank empty',
    'Wie voll ist dein Tank? Dann sage ich dir, wo du spätestens tanken musst.':
      "How full is your tank? Then I'll tell you where to fill up at the latest.",
    Standard: 'Default',
    Nacht: 'Night',
    Schwarz: 'Black',
    'Tankkarten & Rabatte': 'Fuel cards & discounts',
    'Eigene Rabatte, z. B. −2 ct bei Aral': 'Your own discounts, e.g. −2 ct at Aral',
    'Trag ein, wo du günstiger tankst – Tankradar rechnet den Rabatt in alle Preise ein.':
      'Add where you get a discount – Tankradar includes it in all prices.',
    'Noch keine Rabatte': 'No discounts yet',
    'z. B. ADAC, Payback, Tankkarte vom Arbeitgeber': 'e.g. ADAC, Payback, company fuel card',
    'Marke hinzufügen': 'Add brand',
    Hinzufügen: 'Add',
    'Gilt für alle Sorten und auch für die Strecken-Planung. Der Rabatt steht in der Detailansicht beim Preis dabei.':
      'Applies to all fuels and to route planning. The discount is shown next to the price in the details.',
    'Mit Familie teilen': 'Share with family',
    'Favoriten, Auto & Rabatte per Link schicken': 'Send favourites, car & discounts as a link',
    'Geteilt mit dir': 'Shared with you',
    'Jemand hat dir Tankstellen und ein Auto für Tankradar geschickt.':
      'Someone sent you stations and a car for Tankradar.',
    Übernehmen: 'Import',
    'Nein danke': 'No thanks',
    Übernommen: 'Imported',
    Rabatte: 'Discounts',
    'Guten Morgen': 'Good morning',
    Hallo: 'Hello',
    'Guten Abend': 'Good evening',
    'Gute Nacht': 'Good night',
    'Tipp: Abends zwischen 18 und 22 Uhr ist Sprit meist am günstigsten.':
      'Tip: fuel is usually cheapest in the evening between 6 and 10 pm.',
    'Gerade ist eine gute Zeit zum Tanken – abends ist Sprit meist günstiger.':
      'Now is a good time to fill up – fuel is usually cheaper in the evening.',
    'Als Bild teilen': 'Share as image',
    'gespart gegenüber dem Schnitt im Umkreis': 'saved compared with the local average',
    getankt: 'fill-ups',
    ausgegeben: 'spent',
    '★ Zu Favoriten hinzugefügt': '★ Added to favourites',
    'Aus Favoriten entfernt': 'Removed from favourites',
    Indigo: 'Indigo',
    Rot: 'Red',
    Gold: 'Gold',
    Braun: 'Brown',
    'Amtlicher Höchstpreis': 'Official maximum price',
    'Preis-Wecker': 'Price alert',
    'Sag Bescheid, wenn es günstig wird': 'Let me know when it gets cheap',
    'gerade erreicht': 'reached right now',
    Fahrtkosten: 'Trip cost',
    'Fahrtkosten berechnen': 'Calculate trip cost',
    'Was kostet die Fahrt nach …?': 'What does the trip to … cost?',
    'Kosten teilen durch': 'Split cost by',
    'Nur ich': 'Just me',
    Fahrzeit: 'Drive time',
    Sprit: 'Fuel',
    'für die ganze Fahrt': 'for the whole trip',
    'Deine Ersparnis': 'Your savings',
    Jahresziel: 'Yearly goal',
    Abzeichen: 'Badges',
    'Erster Stopp': 'First stop',
    Stammkunde: 'Regular',
    Vielfahrer: 'Frequent driver',
    Sparfuchs: 'Savvy saver',
    'Tank-Profi': 'Fuel pro',
    Schnäppchen: 'Bargain',
    Sammler: 'Collector',
    Fuhrpark: 'Fleet',
    'Läuft bei dir': 'Going well',
    'Erste Ersparnis': 'First savings',
    '10× getankt': 'Filled up 10×',
    '25× getankt': 'Filled up 25×',
    '3 Favoriten gespeichert': '3 favourites saved',
    'Zwei Autos angelegt': 'Two cars added',
    '10 ct unter dem Schnitt getankt': 'Filled up 10 ct below average',
    Haptik: 'Haptics',
    'Kurzes Vibrieren beim Umschalten und Speichern': 'A short vibration when switching and saving',
    Töne: 'Sounds',
    'Leises Klicken beim Tippen': 'A soft click when you tap',
    'Als Widget starten': 'Start as widget',
    'Ganze App öffnen': 'Open full app',
    Name: 'Name',
    '＋ Auto': '＋ Car',
    'Mein Auto': 'My car',
    'Wohin? Ort oder Adresse': 'Where to? Place or address',
    'Effektiv pro Liter': 'Effective per litre',
    Anfahrt: 'Drive',
    Vorwoche: 'Last week',
    'Deine Woche': 'Your week',
    'letzte 7 Tage im Umkreis': 'last 7 days nearby',
    'mit Preis': 'with price',
    'Ø deiner Favoriten': 'Average of your favourites',
    'Deine Favoriten im Vergleich': 'Your favourites compared',
    günstigste: 'cheapest',
    'alle gleich': 'all equal',
    'Dein Tankstand': 'Your fuel level',
    '🇩🇪 Deutschland': '🇩🇪 Germany',
    '🇦🇹 Österreich': '🇦🇹 Austria',
    '🇨🇿 Tschechien': '🇨🇿 Czechia',
    'Grenz-Radar': 'Border radar',
    'im Umkreis': 'nearby',
    ausgeschaltet: 'switched off',
    'Tankstellen von nebenan erscheinen, sobald du in Grenznähe bist.':
      'Stations from next door appear as soon as you are near the border.',
    'Quellen an': 'Sources active',
    Aktualisierung: 'Refresh',
    'Tippe an, wie voll er gerade ist – dann zeigt Tankradar, wie weit du noch kommst.':
      'Tap how full it is right now – Tankradar then shows how far you can still go.',
    'ab Mitternacht': 'from midnight',
    Vorschau: 'Preview',
    'Folgt deinem iPhone': 'Follows your iPhone',
    'Immer dunkel': 'Always dark',
    'Immer hell': 'Always light',
    'So sieht deine Liste aus': 'This is your list',
    Kompakt: 'Compact',
    Normal: 'Normal',
    'mit Ersparnis': 'with savings',
    'mit Tankfüllung': 'with fill-up cost',
    'mit Abstand zum Schnitt': 'with difference to average',
    'Reichweiten-Warnung': 'Range warning',
    'Im Fahrmodus warnt Tankradar, sobald dein Tank nur noch für diese Strecke reicht.':
      'In drive mode, Tankradar warns you as soon as your tank only lasts for this distance.',
    'Laut deinem Tankstand kommst du noch ca.': 'Based on your fuel level you can still drive about',
    'die Warnung wäre jetzt an': 'the warning would be on now',
    'Dein Standort · per GPS': 'Your location · via GPS',
    'Gesuchter Ort': 'Searched place',
    'Noch kein Standort': 'No location yet',
    'Orten auf Tippen': 'Locate on tap',
    'Orten automatisch': 'Locate automatically',
    'Reihenfolge ändern': 'Change order',
    Fertig: 'Done',
    'Von oben nach unten': 'Top to bottom',
    'Mit den Pfeilen verschieben': 'Move with the arrows',
    Fest: 'Fixed',
    'Steht immer direkt über deinen Karten': 'Always right above your cards',
    'Ursprüngliche Reihenfolge': 'Original order',
    'Nach oben': 'Move up',
    'Nach unten': 'Move down',
    '„Sorte & Filter“ steht immer über deinen Karten – nur der Tank-Tipp darf darüber.':
      '“Fuel & filters” always sits above your cards – only the fuel tip can go above it.',
    Strecke: 'Route',
    'Hin & zurück': 'There & back',
    'Nur Hinweg': 'One way',
    'Du fährst danach wieder zurück – der Rückweg zählt mit': 'You drive back afterwards – the way back counts too',
    'Die Tankstelle liegt sowieso auf deinem Weg': 'The station is on your way anyway',
    'So viel musst du mindestens sparen, damit eine weitere Tankstelle empfohlen wird.':
      'The minimum you need to save for another station to be recommended.',
    'Höchstens so viel Umweg': 'Maximum detour',
    Egal: 'Any',
    'Weiter entfernte Tankstellen werden nie als „Bester Deal“ empfohlen – gezählt wird der Mehrweg gegenüber der nächsten Tankstelle.':
      'Stations further away are never recommended as “Best deal” – counted is the extra distance compared with the nearest station.',
    'Kosten pro Kilometer': 'Cost per kilometre',
    'Nur Sprit': 'Fuel only',
    'Zusätzlich zum Sprit: Abnutzung von Reifen, Bremsen & Co. für jeden Kilometer Anfahrt.':
      'On top of fuel: wear on tyres, brakes & co. for every kilometre of driving there.',
    Rechenbeispiel: 'Example',
    'Rechenbeispiel mit deinen Tankstellen': 'Example with your stations',
    Nächste: 'Nearest',
    Günstiger: 'Cheaper',
    Zusammen: 'Total',
    'Tankstelle A': 'Station A',
    'Tankstelle B': 'Station B',
    'Deine Werte': 'Your values',
    'Reichweite mit vollem Tank': 'Range on a full tank',
    'Ersparnis zählen': 'Track savings',
    'mit einer zweiten': 'with another one',
    'Jetzt vergleichen': 'Compare now',
    'Preis aus Tschechien': 'Price from Czechia',
    'Dort gibt es keine Preis-Meldepflicht': 'Prices don’t have to be reported there',
    'Preis an der Säule gesehen?': 'Seen the price at the pump?',
    'Dein Preis an der Säule': 'Your price at the pump',
    'Weiß / Schwarz': 'White / Black',
    'Wähle, was auf deiner Startseite steht und in welcher Reihenfolge.':
      "Choose what's on your home screen and in which order.",
    'Immer da': 'Always on',
    'Sorte & Filter': 'Fuel & filters',
    'Super, Diesel, Umkreis, Geöffnet, Marken': 'Petrol, diesel, radius, open, brands',
    'Bester Deal, Günstigste und Nächste zum Wischen': 'Best deal, cheapest and nearest – swipe through',
    'Erscheint, sobald du welche gespeichert hast': 'Appears once you have saved some',
    'Wie weit du mit deinem Tank noch kommst': 'How far your tank will take you',
    'Tankstellen-Liste': 'Station list',
    'Alle Tankstellen im Umkreis, sortiert': 'All stations nearby, sorted',
    'Tiefst- und Höchstwerte, dein Ersparnis-Zähler': 'Lows and highs, your savings counter',
    'Jetzt tanken oder warten – mit Tagesverlauf': 'Fill up now or wait – with daily pattern',
    'Bereiche mit „Immer da“ lassen sich nicht ausblenden. Ausgeblendete Karten kannst du hier jederzeit wieder einschalten.':
      'Sections marked “Always on” can’t be hidden. You can switch hidden cards back on here any time.',
    'So sieht dein Tipp gerade aus': 'Your tip right now',
    'Wonach sich der Tipp richtet': 'What the tip is based on',
    'Ohne Preis ausblenden': 'Hide if no price',
    'Favoriten, die gerade keinen Preis melden, werden nicht angezeigt':
      'Favourites that currently report no price are hidden',
    '1 Favorit ohne aktuellen Preis ausgeblendet': '1 favourite without a current price hidden',
    '# Favoriten ohne aktuellen Preis ausgeblendet': '# favourites without a current price hidden',
    'mit vollem Tank': 'on a full tank',
    'pro Tankfüllung': 'per fill-up',
    'pro 100 km': 'per 100 km',
    'Abstand zum Schnitt': 'Difference to average',
    'Was du ggü. der nächsten Tankstelle sparst – Anfahrt abgezogen':
      'What you save vs. the nearest station – trip deducted',
    'Was # Liter dort kosten': 'What # litres cost there',
    'Cent unter oder über dem Schnitt im Umkreis': 'Cents below or above the local average',
    'Beim Öffnen sucht Tankradar deinen Standort': 'Tankradar finds your location when it opens',
    'Nimmt deinen letzten Ort – neu orten mit dem Pfeil in der Suche':
      'Uses your last place – tap the arrow in the search to relocate',
    'Bis 31.12.2026 mit 12-Uhr-Regel, danach ohne. Mit genug eigenen Daten nach deinen echten Preisen.':
      "12 o'clock rule until 31 Dec 2026, then without. With enough of your own data, based on your real prices.",
    'Preise dürfen nur um 12 Uhr steigen – am günstigsten kurz davor.':
      'Prices may only rise at 12:00 – cheapest just before.',
    'Typischer Tagesverlauf: abends meist am günstigsten.': 'Typical daily pattern: usually cheapest in the evening.',
    'Vergleich:': 'Compared with:',
    'inkl. Anfahrt': 'incl. the trip',
    '✓ Auch die günstigste': '✓ Also the cheapest',
    '✓ Auch die nächste': '✓ Also the nearest',
    '✓ Auch die günstigste & nächste': '✓ Also the cheapest & nearest',
    'Günstig tanken in der Nähe – mit Tankradar': 'Find cheap fuel nearby – with Tankradar',
    'Günstigste im Umkreis': 'Cheapest nearby',
    spart: 'saves',
    'Preis teilen': 'Share price',
    'Bild speichern': 'Save image',
    'Als Text teilen': 'Share as text',
    Preiskarte: 'Price card',
    Zweitbeste: 'Runner-up',
    'Am besten': 'Best pick',
    'Am schnellsten erreicht.': 'Quickest to reach.',
    'Am schnellsten erreicht – # ct teurer als': 'Quickest to reach – # ct pricier than',
    'Der niedrigste Preis im Umkreis': 'The lowest price nearby',
    'unter dem Schnitt': 'below average',
    'Mit der Anfahrt sparst du bei': 'Counting the trip, you save more at',
    'aber mehr.': 'though.',
    'Zugleich die': 'Also the',
    'Die zweitbeste Wahl mit Anfahrt – falls die erste nicht passt.':
      "Second-best choice incl. the trip – in case the first doesn't suit.",
    'Weiter fahren lohnt sich hier nicht – die nächste ist auch die beste Wahl.':
      "Driving further doesn't pay off – the nearest is also the best choice.",
    'Auf der Karte ansehen': 'Show on map',
    'Beste an der Strecke': 'Best on the route',
    'Beste in Reichweite': 'Best within range',
    'Platz #': 'No. #',
    Stopp: 'Stop',
    Ändern: 'Change',
    'Tank reicht bis hier': 'Tank lasts until here',
    'Nicht mehr in Reichweite': 'Out of range',
    'Strecke schließen': 'Close route',
    'Ziel ändern': 'Change destination',
    günstiger: 'cheaper',
    Start: 'Start',
    '# von # Karten': '# of # cards',
    'Bester Deal · # von #': 'Best deal · # of #',
    'Günstigste · # von #': 'Cheapest · # of #',
    'Nächste · # von #': 'Nearest · # of #',
    'bei # l – Anfahrt schon abgezogen': 'at # l – trip already deducted',
    'Weitere -# anzeigen': 'Show more',
    'Weitere anzeigen': 'Show more',
    '# km · Ø #': '# km · avg #',
    'km · Ø': 'km · avg',
    '✎': '✎',
    '24 h geöffnet': 'open 24 h',
    geöffnet: 'open',
    'geöffnet bis': 'open until',
    'geöffnet bis #': 'open until #',
    schließt: 'closes',
    'schließt #': 'closes #',
    geschlossen: 'closed',
    'geschlossen · öffnet': 'closed · opens',
    'geschlossen · öffnet #': 'closed · opens #',
    'geschlossen · öffnet morgen #': 'closed · opens tomorrow #',
    'gerade geschlossen': 'currently closed',
    'Öffnungszeiten unbekannt': 'Opening hours unknown',
    morgen: 'tomorrow',
    'morgen #': 'tomorrow #',
    'außerhalb Umkreis': 'outside radius',
    'kein Preis gemeldet': 'no price reported',
    zuletzt: 'last',
    'zuletzt heute #': 'last today #',
    'Zuletzt gesehen:': 'Last seen:',

    // ---------- Tank-Tipp
    'Tank-Tipp': 'Fuel tip',
    'Tank-Tipp · #': 'Fuel tip · #',
    'Jetzt tanken oder lieber warten?': 'Fill up now or wait?',
    'Jetzt tanken': 'Fill up now',
    'Besser warten': 'Better wait',
    'Später günstiger': 'Cheaper later',
    'Geht schon': "It's OK",
    'Jetzt tanken – Wochentief': 'Fill up now – weekly low',
    'Jetzt tanken – Zielpreis erreicht': 'Fill up now – target price reached',
    'Kurz gesagt:': 'In short:',
    'Basis:': 'Based on:',
    'Basis: # Preise aus # Tagen in deiner Gegend.': 'Based on # prices from # days in your area.',
    '# Preise aus # Tagen in deiner Gegend': '# prices from # days in your area',
    'Preise aus': 'prices from',
    'Tagen in deiner Gegend': 'days in your area',
    'Tagen in deiner Gegend.': 'days in your area.',
    'Basis: #-Uhr-Regel und ADAC – bald deine eigenen Daten.': 'Based on: the noon rule and ADAC – soon your own data.',
    'Basis: typischer Tagesverlauf laut ADAC – bald deine eigenen Daten.':
      'Based on: typical daily pattern according to ADAC – soon your own data.',
    '#-Uhr-Regel': 'Noon rule',
    'Ohne Regel': 'No rule',
    'Automatisch:': 'Automatic:',
    '#-Uhr-Regel bis #, danach ohne. Mit genug eigenen Daten richtet sich der Tipp nach deinen echten Preisen.':
      'Noon rule until #, then without. With enough data of your own, the tip follows your real prices.',
    'Abends ist Sprit meist am günstigsten – gerade passt es gut,':
      'Fuel is usually cheapest in the evening – right now is a good time,',
    'Deine Daten zeigen: Gerade ist die günstigste Zeit des Tages –':
      'Your data shows: right now is the cheapest time of day –',
    'Der Preis sinkt noch – am günstigsten': 'The price is still falling – cheapest',
    'Der Preis sinkt seit Mittag, ist aber noch hoch. Am günstigsten wird’s':
      'The price has been falling since noon but is still high. Cheapest',
    'Der Preis sinkt seit Mittag. Wenn’s nicht eilt:': "The price has been falling since noon. If it's not urgent:",
    'Gerade ist es bei dir eher teuer. Günstiger wird’s': 'Prices are rather high near you right now. Cheaper',
    'Geht schon – am günstigsten ist es meist': "It's OK – usually cheapest",
    'Geht schon – am günstigsten war es bei dir bisher': "It's OK – so far it was cheapest near you",
    'Morgens ist Sprit meist am teuersten. Günstiger wird’s': 'Fuel is usually most expensive in the morning. Cheaper',
    'Nachts ist Sprit meist teurer. Günstiger wird’s': 'Fuel is usually more expensive at night. Cheaper',
    'Kurz vor 12 ist Sprit am günstigsten. Ab 12 Uhr darf der Preis wieder steigen – du hast noch':
      'Fuel is cheapest just before noon. From 12:00 the price may rise again – you still have',
    'Kurz vor # ist Sprit am günstigsten. Ab # darf der Preis wieder steigen – du hast noch':
      'Fuel is cheapest just before #. From # the price may rise again – you still have',
    'Um # ging der Preis nach oben. Bis morgen früh sinkt er wieder – am günstigsten':
      'At # the price went up. It falls again until tomorrow morning – cheapest',
    'Spätestens vor 12 Uhr tanken.': 'Fill up before noon at the latest.',
    'Spätestens vor #.': 'Fill up before # at the latest.',
    '. Spätestens vor # tanken.': '. Fill up before # at the latest.',
    'Bei dir ist die Uhrzeit fast egal': 'The time of day hardly matters near you',
    'Über den Tag schwanken die Preise in deiner Gegend nur um': 'Over the day, prices in your area only vary by',
    '– noch zu wenig für eine Aussage.': '– not enough for a clear statement.',
    'ist es am günstigsten.': 'is cheapest.',
    'heute Abend': 'tonight',
    'heute Abend #–#': 'tonight #–#',
    'morgen #–#': 'tomorrow #–#',
    'morgen ab #': 'tomorrow from #',
    'und dann': 'and then',
    'Typischer Tagesverlauf: grün günstig, orange teuer': 'Typical day: green cheap, orange expensive',
    Früh: 'Early',
    'Vorm.': 'Morn.',
    Mittag: 'Noon',
    'Nachm.': 'Aft.',
    Abends: 'Evening',
    Spät: 'Late',
    Nachts: 'Night',
    Vormittags: 'Morning',
    Mittags: 'Midday',
    Nachmittags: 'Afternoon',
    Spätabends: 'Late evening',
    'meist günstig': 'usually cheap',
    'meist teuer': 'usually expensive',
    Tief: 'Low',
    Hoch: 'High',
    'Tankrabatt endet in': 'Fuel discount ends in',
    '⏳ Tankrabatt endet in # Tagen': '⏳ Fuel discount ends in # days',
    'Heute letzter Tag mit Tankrabatt': 'Last day of the fuel discount today',
    'Ab #. Januar wird Sprit voraussichtlich knapp # ct/l teurer – bei # l rund # € pro Tankfüllung. Auch die #-Uhr-Regel fällt weg. Vor Silvester volltanken lohnt sich.':
      "From # January fuel is expected to cost almost # ct/l more – around # € per fill-up at # l. The noon rule also ends. Filling up before New Year's Eve pays off.",
    'Ab #. Januar wird Sprit voraussichtlich knapp # ct/l teurer – bei':
      'From # January fuel is expected to cost almost # ct/l more – at',
    'pro Tankfüllung. Auch die #-Uhr-Regel fällt weg. Vor Silvester volltanken lohnt sich.':
      "per fill-up. The noon rule also ends. Filling up before New Year's Eve pays off.",
    'l rund': 'l around',
    '📈 Der beste Preis in deiner Nähe liegt # ct über deinem #-Tage-Schnitt.':
      '📈 The best price near you is # ct above your #-day average.',
    '📈 Gerade eher teuer: Der beste Preis in deiner Nähe liegt am oberen Ende der letzten # Tage.':
      '📈 Rather expensive right now: the best price near you is at the top of the last # days.',
    '📉 So günstig wie seit # Tagen nicht – der beste Preis in deiner Nähe ist gerade ganz unten.':
      '📉 Cheapest in # days – the best price near you is at the very bottom right now.',
    '↔️ Der beste Preis in deiner Nähe liegt genau auf deinem #-Tage-Schnitt.':
      '↔️ The best price near you is exactly at your #-day average.',
    'Der beste Preis in deiner Nähe liegt': 'The best price near you is',
    'deinem #-Tage-Schnitt.': 'your #-day average.',
    'als üblich': 'than usual',
    'etwa wie üblich': 'about as usual',

    // ---------- Tankstand
    Tankstand: 'Fuel level',
    'Wie voll ist dein Tank?': 'How full is your tank?',
    Reserve: 'Reserve',
    Voll: 'Full',
    Reichweite: 'Range',
    'Reichweite ≈ # km': 'Range ≈ # km',
    '≈ # km': '≈ # km',
    'Reichweite ≈ # km · gerechnet mit # l': 'Range ≈ # km · calculated with # l',
    'Bald tanken!': 'Fill up soon!',
    'Günstig in Reichweite:': 'Cheap within range:',
    'Im Umkreis ist keine Tankstelle sicher erreichbar – vergrößere den Umkreis.':
      'No station within the radius is safely reachable – increase the radius.',
    '🛣️ Tanken auf der Strecke planen': '🛣️ Plan fuel stops on your route',
    '🛣️ Strecke planen': '🛣️ Plan route',
    'außer Reichweite': 'out of range',
    'nicht mehr in Reichweite': 'no longer in range',
    'günstigste in Reichweite': 'cheapest within range',

    // ---------- Auswertung
    Auswertung: 'Insights',
    'aus deinen Daten': 'from your data',
    'Deine Woche · Diesel': 'Your week · Diesel',
    'Deine Woche · Super E#': 'Your week · Super E#',
    'Deine Woche ·': 'Your week ·',
    Tiefstwert: 'Lowest',
    Höchstwert: 'Highest',
    'ggü. Vorwoche': 'vs. last week',
    'noch keine Daten': 'no data yet',
    'Am günstigsten war': 'The cheapest day was',
    '. Größter Unterschied:': '. Biggest difference:',
    'Größter Unterschied:': 'Biggest difference:',
    '– bei # l sind das # €.': "– at # l that's # €.",
    'l sind das': "l that's",
    'Noch zu wenig Preisdaten für diese Woche – öffne Tankradar ab und zu, dann füllt sich der Rückblick.':
      'Not enough price data for this week yet – open Tankradar now and then and the review fills up.',
    'Mit Tankradar gespart': 'Saved with Tankradar',
    Verlauf: 'History',
    '#× getankt · diese Woche # € · ggü. Ø im Umkreis': '#× filled up · this week # € · vs. local average',
    '#× getankt · diese Woche -# € · ggü. Ø im Umkreis': '#× filled up · this week -# € · vs. local average',
    '#× getankt · ggü. Ø im Umkreis': '#× filled up · vs. local average',
    '× getankt': '× filled up',
    'Tippe bei einer Tankstelle auf „Hier getankt“': 'Tap “Filled up here” at a station',
    Getankt: 'Filled up',
    'Gespart gegenüber dem Durchschnitt im Umkreis:': 'Saved compared with the local average:',
    'Eintrag löschen': 'Delete entry',
    '#. Dez. · # l Diesel · # €': '# Dec · # l Diesel · # €',
    'Wann tanken': 'When to fill up',
    'Wann tanken? · Diesel': 'When to fill up? · Diesel',
    'Wann tanken? · Super E#': 'When to fill up? · Super E#',
    'Wann tanken? ·': 'When to fill up? ·',
    'Wann tanken? (deine Daten)': 'When to fill up? (your data)',
    'Noch zu wenig Daten (# Tage). Tankradar merkt sich bei jedem Öffnen die Preise – in ein paar Tagen siehst du hier, wann es bei dir am günstigsten ist.':
      "Not enough data yet (# days). Tankradar remembers the prices every time you open it – in a few days you'll see here when it's cheapest near you.",
    'Noch zu wenig Daten (': 'Not enough data yet (',
    '). Tankradar merkt sich bei jedem Öffnen die Preise – in ein paar Tagen siehst du hier, wann es bei dir am günstigsten ist.':
      "). Tankradar remembers the prices every time you open it – in a few days you'll see here when it's cheapest near you.",
    'Noch keine klare Tageszeit': 'No clear time of day yet',
    'Öffne die App zu verschiedenen Uhrzeiten, dann wird die Auswertung schnell genauer.':
      'Open the app at different times of day and the analysis quickly gets more accurate.',
    '#–# am günstigsten': 'cheapest #–#',
    'Uhr am günstigsten': 'cheapest',
    'Gegenüber mittags sparst du bei # l rund': 'Compared with midday you save around this at # l:',
    'Gegenüber früh sparst du bei # l rund': 'Compared with early morning you save around this at # l:',
    Gegenüber: 'Compared with',
    'sparst du bei': 'you save at',
    'Nach Tageszeit': 'By time of day',
    'Nach Wochentag': 'By weekday',
    'ct/l ggü. Schnitt': 'ct/l vs. average',
    'Tippe auf eine Säule für Details.': 'Tap a bar for details.',
    'Wochentage ab 2 Wochen Daten (bisher': 'Weekdays after 2 weeks of data (so far',
    'Wochentage ab # Wochen Daten (bisher': 'Weekdays after # weeks of data (so far',
    Messung: 'measurement',
    Messungen: 'measurements',
    'Messungen an': 'measurements on',
    '· wird mit der Zeit genauer': '· gets more accurate over time',
    Preisentwicklung: 'Price trend',
    'Preisentwicklung · Wochenschnitt': 'Price trend · weekly average',
    'Preisentwicklung über Jahre': 'Price trend over the years',
    'Preisentwicklung (Jahre)': 'Price trend (years)',
    Tiefster: 'Lowest',
    Höchster: 'Highest',
    'ggü. einem Jahr': 'vs. a year ago',
    'vor einem Jahr': 'a year ago',
    'vor # Monaten': '# months ago',
    'vor # Jahren': '# years ago',
    'Woche ab': 'Week from',
    'Woche ab #': 'Week from #',
    'Woche ab #: # €': 'Week from #: # €',
    'Landesweit, inkl. Steuern': 'Nationwide, incl. taxes',
    'Landesweit, inkl. Steuern · EU-Kommission': 'Nationwide, incl. taxes · EU Commission',
    'Landesweit, inkl. Steuern · E# wie Super · EU-Kommission':
      'Nationwide, incl. taxes · E# like Super · EU Commission',
    '· EU-Kommission': '· EU Commission',
    '· E# wie Super': '· E# like Super',
    'Diesel in Deutschland': 'Diesel in Germany',
    'Super # in Deutschland': 'Super # in Germany',
    'Super E# in Deutschland': 'Super E# in Germany',
    Preisverlauf: 'Price history',
    'Preisverlauf · Diesel': 'Price history · Diesel',
    'Preisverlauf · Super E#': 'Price history · Super E#',
    'Preisverlauf ·': 'Price history ·',
    'dieser Tankstelle': 'of this station',
    'Entsteht automatisch – bei jedem Öffnen merkt sich Tankradar die Preise dieser Tankstelle.':
      "Builds up automatically – every time you open the app, Tankradar remembers this station's prices.",
    'Entsteht automatisch – bei jedem Öffnen merkt sich Tankradar die Preise':
      'Builds up automatically – every time you open the app, Tankradar remembers the prices',
    'Simulierte Beispieldaten – mit API-Key siehst du deinen echten Verlauf.':
      "Simulated sample data – with an API key you'll see your real history.",
    'Mit API-Key entsteht hier dein echter Preisverlauf.': 'With an API key your real price history builds up here.',
    '24 Std': '24 h',
    '3 Tage': '3 days',
    '7 Tage': '7 days',
    '3 Mon': '3 mo',
    '1 Jahr': '1 year',
    '5 Jahre': '5 years',
    '# Std ': '# h',
    jährlich: 'yearly',
    Täglich: 'Daily',

    // ---------- Detail
    'Als Favorit speichern': 'Save as favourite',
    'Favorit entfernen': 'Remove favourite',
    'Als Favorit gespeichert': 'Saved as favourite',
    'Favorit entfernt': 'Favourite removed',
    Favorit: 'Favourite',
    'mit Apple Karten · oder': 'with Apple Maps · or',
    'mit Google Maps · oder': 'with Google Maps · or',
    'Apple Karten': 'Apple Maps',
    'Google Maps': 'Google Maps',
    '· oder': '· or',
    'Hier getankt': 'Filled up here',
    Vergleichen: 'Compare',
    Mit: 'With',
    'Wie viel hast du getankt?': 'How much did you fill up?',
    'Tankradar merkt sich, wie viel du gegenüber dem Durchschnitt im Umkreis gespart hast.':
      'Tankradar keeps track of how much you saved compared with the local average.',
    Gespeichert: 'Saved',
    'Gespeichert – # € gespart gegenüber dem Schnitt': 'Saved – # € saved compared with the average',
    'Gespeichert –': 'Saved –',
    'gespart ggü. Ø': 'saved vs. average',
    'Bitte die Liter eingeben, z. B. #': 'Please enter the litres, e.g. #',
    'Tippe jetzt eine zweite Tankstelle an': 'Now tap a second station',
    'Tippe eine zweite Tankstelle an.': 'Tap a second station.',
    'Lohnt sich die Fahrt?': 'Is the trip worth it?',
    'Lohnt sich –': 'Worth it –',
    'Lohnt sich – # € gespart': 'Worth it – # € saved',
    'Nächste Tankstelle': 'Nearest station',
    'Mit ihr werden alle anderen verglichen.': 'All others are compared with it.',
    gegenüber: 'compared with',
    '), Anfahrt eingerechnet': '), trip included',
    '· Anfahrt eingerechnet': '· trip included',
    'Rechnung ansehen': 'Show calculation',
    'Tanken: # l × # €': 'Fuel: # l × # €',
    'Tanken:': 'Fuel:',
    'Anfahrt hin & zurück: # km ≈ # l': 'Trip there & back: # km ≈ # l',
    'Anfahrt einfache Strecke: # km ≈ # l': 'Trip one way: # km ≈ # l',
    Gesamtkosten: 'Total cost',
    'Effektiver Literpreis': 'Effective price per litre',
    'Nächste:': 'Nearest:',
    'Mit Höchstpreis gerechnet – echte Ersparnis meist höher':
      'Calculated with the maximum price – real savings usually higher',
    'Bei diesem Preis lohnt sich die Fahrt bis ca.': 'At this price the trip pays off up to about',
    'Fahrstrecke entfernt.': 'driving distance away.',
    'Diese Station rechnet sich ab etwa': 'This station pays off from about',
    'Tankmenge.': 'fill-up amount.',
    'Der Literpreis ist hier nicht günstiger als bei der nächsten Tankstelle – der Umweg kann sich nicht lohnen.':
      "The price per litre here is not lower than at the nearest station – the detour can't pay off.",
    'Mit # l, # l/# km und echter Strecke gerechnet.': 'Calculated with # l, # l/# km and the real route.',
    Öffnungszeiten: 'Opening hours',
    Ausstattung: 'Amenities',
    'Laut OpenStreetMap – kann unvollständig sein': 'According to OpenStreetMap – may be incomplete',
    'Laut OpenStreetMap': 'According to OpenStreetMap',
    'an Feiertagen evtl. abweichend': 'may differ on public holidays',
    'bis Mitternacht': 'until midnight',
    'bis # ': 'until #',
    Notiz: 'Note',
    'Eigene Notiz zu dieser Tankstelle': 'Your own note about this station',
    'z. B. Waschanlage top, Kasse oft voll …': 'e.g. great car wash, often a queue …',
    'Nur für dich, bleibt auf deinem Gerät': 'Only for you, stays on your device',
    'Preis von E-Control. Österreich meldet nur Super 95 – gilt hier für E5 und E10.':
      'Price from E-Control. Austria only reports Super 95 – used here for E5 and E10.',
    'Preis von E-Control. Österreich meldet nur Super # – gilt hier für E# und E#.':
      'Price from E-Control. Austria only reports Super # – used here for E# and E#.',
    'Das sind Beispielpreise, keine echte Tankstelle.': 'These are sample prices, not a real station.',
    Shop: 'Shop',
    Waschanlage: 'Car wash',
    Toilette: 'Toilet',
    Luft: 'Air',
    Sauger: 'Vacuum',
    Geldautomat: 'ATM',
    Kartenzahlung: 'Card payment',
    Ladesäule: 'EV charging',
    'Snacks & Kaffee': 'Snacks & coffee',
    'Autogas (LPG)': 'Autogas (LPG)',
    'Erdgas (CNG)': 'Natural gas (CNG)',
    'LKW-Diesel': 'Truck diesel',
    AdBlue: 'AdBlue',
    'Tschechien hat keine Preis-Meldepflicht.': 'Czechia has no obligation to report prices.',
    'Dein eingetragener Preis:': 'Your entered price:',
    'Gezeigt wird der amtliche Höchstpreis': 'Shown is the official maximum price',
    'Kč pro Liter, umgerechnet mit': 'CZK per litre, converted at',
    'Kč, Diesel': 'CZK, Diesel',
    ': Benzin': ': petrol',
    Benzin: 'Petrol',
    'Teurer darf keine Tankstelle sein, oft ist es etwas günstiger.':
      "No station may charge more – often it's a little cheaper.",
    'Für heute ist kein amtlicher Höchstpreis bekannt.': 'No official maximum price is known for today.',
    'Öffnungszeiten laut OpenStreetMap:': 'Opening hours according to OpenStreetMap:',
    'Preis in Kronen': 'Price in CZK',
    'Bitte den Literpreis in Kč eingeben, z. B. #': 'Please enter the price per litre in CZK, e.g. #',
    'Preis gespeichert': 'Price saved',
    'Der Staat legt jeden Tag einen': 'The government sets a daily',
    Höchstpreis: 'maximum price',
    'fest. Vor Ort ist es oft etwas günstiger – den echten Preis kannst du bei der Tankstelle selbst eintragen.':
      ". On site it's often a little cheaper – you can enter the real price at the station yourself.",
    'max.': 'max.',
    'Gerade geschlossen – dann gibt es keinen Preis.': "Closed right now – so there's no price.",
    'Gerade kein Preis für': 'No price right now for',
    'Gerade kein Preis für Diesel.': 'No price right now for Diesel.',
    'Gerade kein Preis für Super E#.': 'No price right now for Super E#.',
    'nicht im Beispiel': 'not in the sample',
    'Ohne Marke': 'No brand',
    'Freie Tankstelle': 'Independent station',

    // ---------- Vergleich
    Vergleich: 'Compare',
    vs: 'vs',
    Weg: 'Distance',
    'Anfahrt (hin & zurück)': 'Trip (there & back)',
    'Anfahrt (einfach)': 'Trip (one way)',
    '# l tanken': '# l fuel',
    'Unterm Strich gleich teuer': 'Same cost overall',
    'Anfahrt eingerechnet': 'trip included',
    'bei # l, Anfahrt hin & zurück eingerechnet': 'at # l, trip there & back included',
    'bei # l, Anfahrt einfach eingerechnet': 'at # l, one-way trip included',
    'ist # € günstiger': 'is # € cheaper',
    'Vergleichen mit': 'Compare with',

    // ---------- Karte
    'In diesem Gebiet suchen': 'Search this area',
    'Tankstellen zeigen': 'Show stations',
    'Meinen Standort zeigen': 'Show my location',
    Kartenausschnitt: 'Map area',
    'Die Karte konnte nicht geladen werden. Bist du online?': 'The map could not be loaded. Are you online?',
    'Karte folgt dir': 'Map follows you',
    'Jetzt am günstigsten · Diesel': 'Cheapest now · Diesel',
    'Jetzt am günstigsten · Super E#': 'Cheapest now · Super E#',
    'Jetzt am günstigsten ·': 'Cheapest now ·',
    '# von #': '# of #',
    Option: 'Option',
    Vorherige: 'Previous',

    // ---------- Favoriten
    'Noch keine gespeichert': 'None saved yet',
    '# gespeichert': '# saved',
    'So speicherst du Favoriten': 'How to save favourites',
    'Öffne eine Tankstelle in der Liste oder auf der Karte und tippe auf':
      'Open a station in the list or on the map and tap',
    '„☆ Als Favorit speichern“': '“☆ Save as favourite”',
    '☆ Als Favorit speichern': '☆ Save as favourite',
    '★ Favorit – entfernen': '★ Favourite – remove',
    '. Hier siehst du dann ihre Preise – auch außerhalb deines Umkreises.':
      ". You'll then see its prices here – even outside your radius.",
    'Tippe auf ⊖, um einen Favoriten zu entfernen.': 'Tap ⊖ to remove a favourite.',
    'alle gleich teuer': 'all the same price',
    'ct unter': 'ct below',
    'Gerade ein Problem': 'A problem right now',
    'Keine Tankstelle': 'No station',

    // ---------- Fahrmodus
    'Beste Wahl': 'Best choice',
    'Beste Wahl · # von #': 'Best choice · # of #',
    'Am nächsten': 'Nearest',
    'Am nächsten · # von #': 'Nearest · # of #',
    'Option # · # von #': 'Option # · # of #',
    'Nur Tankstellen in Fahrtrichtung': 'Only stations ahead',
    'Alle Richtungen': 'All directions',
    'Alle Richtungen · Apple Karten · Karte © OpenStreetMap': 'All directions · Apple Maps · Map © OpenStreetMap',
    'Nur Tankstellen in Fahrtrichtung · Apple Karten · Karte © OpenStreetMap':
      'Only stations ahead · Apple Maps · Map © OpenStreetMap',
    'Alle Richtungen · Google Maps · Karte © OpenStreetMap': 'All directions · Google Maps · Map © OpenStreetMap',
    'Nur Tankstellen in Fahrtrichtung · Google Maps · Karte © OpenStreetMap':
      'Only stations ahead · Google Maps · Map © OpenStreetMap',
    '· Karte © OpenStreetMap': '· Map © OpenStreetMap',
    Zentrieren: 'Recentre',
    'in Fahrtrichtung': 'ahead',
    'im Umkreis von': 'within',
    'Sprachansage an': 'Voice guidance on',
    'Sprachansage aus': 'Voice guidance off',
    Sprachansage: 'Voice guidance',
    '– bald tanken': '– fill up soon',
    'spart # € ': 'saves # €',

    // ---------- Strecke planen
    'Tanken auf der Strecke': 'Fuel stops on your route',
    Ziel: 'Destination',
    'Ziel, z. B. München': 'Destination, e.g. Munich',
    'Wohin geht’s? Tankradar findet die günstigsten Tankstellen an deiner Route und prüft, ob dein Tank reicht.':
      'Where are you going? Tankradar finds the cheapest stations along your route and checks whether your tank will last.',
    'Wohin geht’s? Tankradar findet die günstigsten Tankstellen an deiner Route':
      'Where are you going? Tankradar finds the cheapest stations along your route',
    'und prüft, ob dein Tank reicht': 'and checks whether your tank will last',
    'Route wird berechnet …': 'Calculating route …',
    'Ziel wird gesucht …': 'Looking up destination …',
    'Suche Tankstellen an der Strecke …': 'Looking for stations along the route …',
    'Route konnte nicht berechnet werden.': 'The route could not be calculated.',
    'Für dieses Ziel wurde keine Route gefunden.': 'No route found for this destination.',
    'Der Routen-Dienst antwortet gerade nicht. Bitte gleich noch mal versuchen.':
      "The routing service isn't responding right now. Please try again shortly.",
    'Keine Tankstellen direkt an der Strecke gefunden.': 'No stations found directly on the route.',
    'Erst deinen Standort bestimmen oder oben einen Startort suchen.':
      'First determine your location or search for a starting point above.',
    'Route mit Stopp': 'Route with stop',
    'Route mit': 'Route with',
    'Tankstellen an der Strecke, Ø': 'stations along the route, avg',
    'Sprit für die Fahrt: ≈': 'Fuel for the trip: ≈',
    'Dein Tank reicht bis ans Ziel (≈': 'Your tank will last to the destination (≈',
    'km). Tank einfach, wo’s am günstigsten ist.': "km). Just fill up wherever it's cheapest.",
    'Du musst unterwegs tanken – spätestens bei': 'You need to fill up on the way – at the latest at',
    'Tipp: Trag auf der Startseite deinen Tankstand ein – dann siehst du, wie weit du kommst.':
      "Tip: enter your fuel level on the home screen – then you'll see how far you can get.",
    'l und mit Umweg. „Route mit Stopp“ plant die Tankstelle als Zwischenziel ein.':
      'l and with the detour. “Route with stop” adds the station as a waypoint.',
    '(hin und zurück': '(there and back',
    '(Reichweite ≈': '(range ≈',
    'km).': 'km).',
    'weitere Tankstelle': 'more stations',
    'am Anfang': 'at the start',
    über: 'over',

    // ---------- Fehler & Meldungen
    'Keine Internetverbindung': 'No internet connection',
    'Keine Internetverbindung.': 'No internet connection.',
    'Keine Internetverbindung. Prüfe WLAN oder mobile Daten.': 'No internet connection. Check Wi-Fi or mobile data.',
    'Offline – du siehst die zuletzt geladenen Preise': "Offline – you're seeing the last loaded prices",
    'Unbekannter Fehler': 'Unknown error',
    'Zu viele Abfragen auf einmal – warte einen Moment': 'Too many requests at once – wait a moment',
    'Die Preise sind schon aktuell': 'Prices are already up to date',
    'Preise werden aktualisiert': 'Updating prices',
    'Kein Zugriff auf deinen Standort – such oben einfach nach einem Ort.':
      'No access to your location – just search for a place above.',
    'Kein Standortzugriff – bitte in den iPhone-Einstellungen erlauben':
      'No location access – please allow it in the iPhone settings',
    'Kein Standortzugriff. Erlaube ihn unter Einstellungen › Datenschutz › Ortungsdienste – oder such oben nach einem Ort.':
      'No location access. Allow it under Settings › Privacy › Location Services – or search for a place above.',
    'Kein Standortzugriff. Erlaube ihn im Browser – oder such oben nach einem Ort.':
      'No location access. Allow it in your browser – or search for a place above.',
    'Dein Browser gibt keinen Standort frei. Suche oben nach einem Ort.':
      "Your browser doesn't share a location. Search for a place above.",
    'Standort konnte nicht ermittelt werden. Suche oben nach einem Ort.':
      'Your location could not be determined. Search for a place above.',
    'Der API-Key wird nicht akzeptiert. Prüfe ihn in den Einstellungen.':
      'The API key is not accepted. Check it in the settings.',
    'Tankerkönig meldet: „': 'Tankerkönig reports: “',
    '“ wurde nicht gefunden.': '” was not found.',
    'Gerade sind keine echten Preise verfügbar.': 'No real prices are available right now.',
    'Nur Beispielpreise': 'Sample prices only',
    'Für echte Preise fehlt noch ein Key.': 'A key is still missing for real prices.',
    'Key eintragen': 'Enter key',
    'Kein Key': 'No key',
    'Key holen': 'Get key',
    '✓ Key eingetragen': '✓ Key entered',
    'Für echte Preise brauchst du einen kostenlosen Key von Tankerkönig – dauert eine Minute. Bis dahin: Beispielpreise.':
      'For real prices you need a free key from Tankerkönig – takes a minute. Until then: sample prices.',
    'Kostenlosen API-Key eintragen – sonst siehst du nur Beispielpreise ›':
      "Enter a free API key – otherwise you'll only see sample prices ›",
    'Link kopiert': 'Link copied',
    'In die Zwischenablage kopiert': 'Copied to clipboard',
    'Zum Bestätigen noch mal tippen': 'Tap again to confirm',
    'Neue Version verfügbar': 'New version available',
    'Tippe hier, um Tankradar zu aktualisieren.': 'Tap here to update Tankradar.',
    'Noch keine Tankstellen geladen.': 'No stations loaded yet.',

    // ---------- Willkommen & Standort
    Willkommen: 'Welcome',
    'Willkommen bei Tankradar': 'Welcome to Tankradar',
    'Die günstigste Tankstelle in deiner Nähe – und ob sich der Umweg lohnt.':
      'The cheapest station near you – and whether the detour is worth it.',
    'Live-Preise im Umkreis bis 50 km': 'Live prices within up to 50 km',
    'Live-Preise im Umkreis bis # km': 'Live prices within up to # km',
    'Ganz Deutschland – in Grenznähe auch Österreich und Tschechien':
      'All of Germany – near the border also Austria and Czechia',
    'Lohnt sich der Umweg?': 'Is the detour worth it?',
    'Gerechnet mit deinem Verbrauch und dem echten Weg': 'Calculated with your consumption and the real route',
    'Die günstigsten Stopps entlang deiner Route': 'The cheapest stops along your route',
    'Ohne Konto, ohne Werbung': 'No account, no ads',
    'Alles bleibt auf deinem Gerät': 'Everything stays on your device',
    '1. Standort': '1. Location',
    '#. Standort': '#. Location',
    '2. Live-Preise (kostenlos)': '2. Live prices (free)',
    '#. Live-Preise (kostenlos)': '#. Live prices (free)',
    '#. Als App installieren': '#. Install as app',
    '2. Als App installieren': '2. Install as app',
    'Damit Tankradar die Tankstellen um dich findet. Dein iPhone fragt gleich nach – tippe auf':
      'So Tankradar can find the stations around you. Your iPhone will ask in a moment – tap',
    '„Erlauben“': '“Allow”',
    Erlauben: 'Allow',
    'Standort verwenden': 'Use location',
    '✓ Standort ist freigegeben': '✓ Location is allowed',
    Standort: 'Location',
    'Tankradar braucht deinen Standort': 'Tankradar needs your location',
    'Damit du sofort die günstigsten Tankstellen um dich herum siehst – unterwegs immer aktuell.':
      'So you instantly see the cheapest stations around you – always up to date on the go.',
    'Bleibt auf deinem Gerät': 'Stays on your device',
    'Nur solange die App offen ist': 'Only while the app is open',
    'Lieber einen Ort suchen': 'Search for a place instead',
    'Gleich fragt dein iPhone nach – tippe dort auf': 'Your iPhone will ask in a moment – tap',
    '. Damit es nicht jedes Mal fragt: Einstellungen › Apps › Safari › Standort ›':
      ". So it doesn't ask every time: Settings › Apps › Safari › Location ›",
    'Damit es nicht jedes Mal fragt: Einstellungen › Apps › Safari › Standort ›':
      "So it doesn't ask every time: Settings › Apps › Safari › Location ›",
    'In Safari auf': 'In Safari tap',
    'In Safari': 'In Safari',
    'Im Browser-Menü': 'In the browser menu',
    'Das Browser-Menü öffnen': 'Open the browser menu',
    Teilen: 'Share',
    'Zum Home-Bildschirm': 'Add to Home Screen',
    '– fertig.': '– done.',
    'Dann startet Tankradar wie eine echte App.': 'Then Tankradar starts like a real app.',
    'Tankradar startet im Vollbild – wie eine richtige App.': 'Tankradar starts full screen – like a real app.',
    'Startet dann im Vollbild – ohne Browserleiste.': 'It then starts full screen – without the browser bar.',
    'Tankradar ist auf diesem Gerät als App installiert. 👍': 'Tankradar is installed as an app on this device. 👍',
    'Als App installiert': 'Installed as app',
    'Live-Preise sind an': 'Live prices are on',
    'Du musst nichts einrichten': 'Nothing to set up',
    'Du musst nichts einrichten · zuletzt #': 'Nothing to set up · last #',
    'Live-Preise einschalten': 'Turn on live prices',

    // ---------- Einstellungen: Übersicht
    Anzeige: 'Display',
    Unterwegs: 'On the go',
    Daten: 'Data',
    Mehr: 'More',
    Darstellung: 'Appearance',
    'Darstellung & Navi': 'Appearance & navigation',
    'Liste & Anzeige': 'List & display',
    Startseite: 'Home screen',
    'Unterwegs & Fahrmodus': 'On the go & drive mode',
    'Standort & Orte': 'Location & places',
    'Dein Auto': 'Your car',
    'Auto & Rechnen': 'Car & calculation',
    'Umweg-Rechnung': 'Detour calculation',
    'Marken & Autobahn': 'Brands & motorway',
    'Live-Preise': 'Live prices',
    'Daten & Backup': 'Data & backup',
    'Über Tankradar': 'About Tankradar',
    'Quellen & Datenschutz': 'Sources & privacy',
    Quellen: 'Sources',
    Datenschutz: 'Privacy',
    'Einstellungen zurücksetzen': 'Reset settings',
    'Wirklich zurücksetzen?': 'Really reset?',
    'Wirklich löschen?': 'Really delete?',
    'Wirklich alles?': 'Really everything?',
    'Favoriten und Einstellungen bleiben': 'Favourites and settings are kept',
    'Favoriten, Orte und Preisverlauf bleiben': 'Favourites, places and price history are kept',
    'Noch nicht festgelegt': 'Not set yet',
    Zuletzt: 'Last used',
    Ausgeschaltet: 'Switched off',

    // ---------- Darstellung
    'So sieht Tankradar für dich aus.': 'How Tankradar looks for you.',
    'Sprache · Language': 'Sprache · Language',
    Automatisch: 'Automatic',
    Deutsch: 'Deutsch',
    English: 'English',
    Design: 'Design',
    System: 'System',
    Hell: 'Light',
    Dunkel: 'Dark',
    Akzentfarbe: 'Accent colour',
    Blau: 'Blue',
    Grün: 'Green',
    Orange: 'Orange',
    Pink: 'Pink',
    Lila: 'Purple',
    Türkis: 'Teal',
    'Beim Öffnen zeigen': 'Open with',
    'Marken-Logos': 'Brand logos',
    'Zeigt die echten Logos der Tankstellen': "Shows the stations' real logos",
    'Ausstattung anzeigen': 'Show amenities',
    'Shop, Waschanlage & Co. aus OpenStreetMap': 'Shop, car wash & more from OpenStreetMap',
    'Preis-Farben': 'Price colours',
    'Grün = günstig, Rot = teuer': 'Green = cheap, red = expensive',
    'Reichweite zeigen': 'Show range',
    'Ein Kreis zeigt, wie weit dein Tank noch reicht': 'A circle shows how far your tank will take you',
    Navigation: 'Navigation',
    'Damit startet die Navigation, wenn du auf „Los“ oder „Route“ tippst.':
      'Navigation starts in this app when you tap “Go” or “Route”.',

    // ---------- Liste & Anzeige
    'So zeigt Tankradar die Tankstellen in der Liste.': 'How Tankradar shows the stations in the list.',
    'Rechts unter dem Preis': 'Right below the price',
    Tankfüllung: 'Fill-up',
    'Zum Schnitt': 'vs. average',
    'Ersparnis gegenüber der nächsten Tankstelle, Anfahrt schon abgezogen.':
      'Savings compared with the nearest station, with the drive already deducted.',
    'Was # Liter dort kosten.': 'What # litres cost there.',
    Was: 'What',
    'Liter dort kosten.': 'litres cost there.',
    'Cent unter oder über dem Durchschnitt.': 'Cents below or above the average.',
    Entfernung: 'Distance',
    'Zeit + km': 'Time + km',
    'Nur Zeit': 'Time only',
    'Nur km': 'km only',
    'Kompakte Liste': 'Compact list',
    'Kleinere Zeilen – mehr Tankstellen auf einen Blick': 'Smaller rows – more stations at a glance',
    'Weniger Bewegung': 'Reduce motion',
    'Ruhiger, ohne Animationen': 'Calmer, without animations',
    'Nur geöffnete Tankstellen': 'Open stations only',
    'Blendet geschlossene Tankstellen aus': 'Hides closed stations',
    'Favoriten zuerst': 'Favourites first',
    'Deine Favoriten stehen ganz oben': 'Your favourites come first',
    'Beim Start': 'On start',

    // ---------- Startseite-Karten
    'Wähle, was du auf der Startseite sehen willst.': 'Choose what you want to see on the home screen.',
    'Tankstand & Reichweite': 'Fuel level & range',
    'Tankstand und Reichweite': 'Fuel level and range',
    'Wochenrückblick & Ersparnis': 'Weekly review & savings',
    Wochenrückblick: 'Weekly review',

    // ---------- Unterwegs
    'Für unterwegs: große Anzeige, Warnung bei wenig Sprit.': 'For the road: big display, warning when fuel is low.',
    'Reichweiten-Warnung ab': 'Range warning from',
    'Warnung ab # km': 'Warning from # km',
    'Warnung ab': 'Warning from',
    'Nur in Fahrtrichtung': 'Only ahead',
    'Blendet Tankstellen hinter dir aus': 'Hides stations behind you',
    'Bildschirm anlassen': 'Keep screen on',
    'Im Fahrmodus geht das Display nicht aus': 'The screen stays on in drive mode',
    'Sagt dir die beste Tankstelle an – auch mit 🔊 im Fahrmodus':
      'Announces the best station – also via 🔊 in drive mode',

    // ---------- Standort & Orte
    'Zuhause und Arbeit – mit einem Tipp dort.': 'Home and work – one tap away.',
    'Standort beim Öffnen': 'Location on launch',
    'Nur auf Tippen': 'Only on tap',
    'iOS fragt bei Web-Apps oft bei jedem Start nach. Mit „Nur auf Tippen“ nimmt Tankradar deinen letzten Ort – neu orten mit dem Pfeil in der Suche.':
      'iOS often asks web apps at every start. With “Only on tap”, Tankradar uses your last place – locate again with the arrow in the search bar.',
    'Mit „Nur auf Tippen“ nimmt Tankradar deinen letzten Ort – neu orten mit dem Pfeil in der Suche.':
      'With “Only on tap”, Tankradar uses your last place – locate again with the arrow in the search bar.',
    Zuhause: 'Home',
    Arbeit: 'Work',
    '🏠 Zuhause': '🏠 Home',
    '💼 Arbeit': '💼 Work',
    'Zuhause festlegen': 'Set home',
    'Arbeit festlegen': 'Set work',
    Hier: 'Here',
    'Gespeicherter Ort': 'Saved place',
    '„Hier“ speichert den Ort, den Tankradar gerade zeigt (': '“Here” saves the place Tankradar is showing right now (',
    '„Hier“ speichert den Ort, den Tankradar gerade zeigt': '“Here” saves the place Tankradar is showing right now',
    '). Andere Adresse? Erst oben suchen.': '). Another address? Search for it above first.',
    'Diesen Ort merken als': 'Remember this place as',
    'Standort vom': 'Location from',
    'Standort vom #': 'Location from #',
    'Suchen nicht merken': "Don't remember searches",
    'Gesuchte Orte werden nicht gespeichert': 'Searched places are not saved',
    'Suchverlauf gelöscht': 'Search history deleted',
    'Verlauf löschen': 'Clear history',
    wählen: 'choose',
    'wählen.': 'choose.',

    // ---------- Auto & Umweg
    Verbrauch: 'Consumption',
    'Dein Verbrauch laut Bordcomputer': 'Your consumption according to the trip computer',
    Tankgröße: 'Tank size',
    'So viel passt in den Tank': 'This much fits in the tank',
    Tankmenge: 'Fill-up amount',
    'So viel tankst du meistens': 'What you usually fill up',
    'Damit rechnet Tankradar Umweg und Reichweite.': 'Tankradar uses this for detours and range.',
    'So rechnet Tankradar, ob sich die Fahrt lohnt.': 'How Tankradar works out whether the trip is worth it.',
    'Hin- und Rückfahrt': 'Round trip',
    'Zählt den Rückweg mit – aus = nur der Hinweg': 'Counts the way back too – off = one way only',
    '„Bester Deal“ erst ab': '“Best deal” only from',
    'Mindest-Ersparnis, damit eine weitere Tankstelle empfohlen wird.':
      'Minimum savings before another station is recommended.',
    'hin & zurück': 'there & back',
    'einfache Strecke': 'one way',
    'nur Hinweg': 'one way only',
    'l/# km': 'l/# km',
    'l/#': 'l/#',

    // ---------- Marken & Autobahn
    Autobahn: 'Motorway',
    'Autobahn-Tankstellen ausblenden': 'Hide motorway stations',
    'An der Autobahn ist Sprit meist deutlich teurer': 'Fuel on the motorway is usually much more expensive',
    'Antippen:': 'Tap:',
    'normal. Die Zahl = Tankstellen in der Nähe.': 'normal. The number = stations nearby.',
    'ausblenden ·': 'hide ·',
    '♥ Lieblingsmarke ·': '♥ favourite brand ·',
    Lieblingsmarke: 'Favourite brand',
    ausgeblendet: 'hidden',
    normal: 'normal',

    // ---------- Live-Preise
    'Woher die Preise kommen': 'Where the prices come from',
    'Automatisch aktualisieren': 'Refresh automatically',
    'Automatisch laden': 'Load automatically',
    'Für Tankstellen in Deutschland – wird # Wochen gemerkt': 'For stations in Germany – remembered for # weeks',
    'Solange die App offen ist – und immer beim Öffnen.': 'While the app is open – and every time you open it.',
    'Markttransparenzstelle · Tankerkönig': 'Market Transparency Unit · Tankerkönig',
    'Echte Preise von jeder Tankstelle, fast in Echtzeit.': 'Real prices from every station, almost in real time.',
    'E-Control · in Grenznähe': 'E-Control · near the border',
    'Echte Preise – in Österreich müssen alle Tankstellen ihre Preise melden.':
      'Real prices – in Austria all stations must report their prices.',
    'Höchstpreis vom Finanzministerium': 'Maximum price from the Ministry of Finance',
    'Finanzministerium ČR': 'Czech Ministry of Finance',
    'Finanzministerium ČR · OpenStreetMap': 'Czech Ministry of Finance · OpenStreetMap',
    'Tschechien: Höchstpreise vom': 'Czechia: maximum prices from',
    'Höchstpreis heute, #': 'Maximum price today, #',
    'heute, #': 'today, #',
    'vom #': 'from #',
    'für #': 'for #',
    'Höchstpreis vom Finanzministerium · heute, #': 'Maximum price from the Ministry of Finance · today, #',
    'Höchstpreis vom Finanzministerium · vom #': 'Maximum price from the Ministry of Finance · from #',
    'Höchstpreis vom Finanzministerium · für #': 'Maximum price from the Ministry of Finance · for #',
    'Benzin max.': 'Petrol max.',
    'Diesel max.': 'Diesel max.',
    'Erscheint in Grenznähe': 'Appears near the border',
    'Keine in deinem Umkreis': 'None within your radius',
    '# in deinem Umkreis': '# within your radius',
    'in deinem Umkreis': 'within your radius',
    'Nah an der Grenze? Dann siehst du auch die Tankstellen von nebenan.':
      "Close to the border? Then you'll also see the stations next door.",
    'Österreich anzeigen': 'Show Austria',
    'Tschechien anzeigen': 'Show Czechia',
    'Preise Österreich:': 'Prices Austria:',
    'E-Control – Preise in Österreich (nur in Grenznähe, abschaltbar)':
      'E-Control – prices in Austria (near the border only, can be turned off)',
    Spritpreisrechner: 'Fuel price calculator',

    // ---------- Daten & Backup
    Backup: 'Backup',
    'Backup sichern': 'Save backup',
    'Backup laden': 'Load backup',
    'Aus einer gesicherten Datei': 'From a saved file',
    'Backup gespeichert': 'Backup saved',
    'Kein Backup': 'No backup',
    'Noch nie gesichert': 'Never backed up',
    'Zuletzt #': 'Last #',
    'Backup vom': 'Backup from',
    'Am besten in iCloud Drive sichern – dann ist beim Handywechsel nichts weg.':
      'Best saved in iCloud Drive – then nothing is lost when you change phones.',
    'Diese Datei ist kein Tankradar-Backup': 'This file is not a Tankradar backup',
    'laden? Deine aktuellen Daten auf diesem Gerät werden ersetzt.':
      '? Your current data on this device will be replaced.',
    Belegt: 'Used',
    'Belegt # KB · nur auf diesem Gerät': 'Uses # KB · only on this device',
    'Belegt # MB · nur auf diesem Gerät': 'Uses # MB · only on this device',
    '· nur auf diesem Gerät': '· only on this device',
    'Preisverlauf löschen': 'Delete price history',
    'Preisverlauf gelöscht': 'Price history deleted',
    'Alles zurücksetzen': 'Reset everything',
    'Wie frisch installiert': 'As if freshly installed',
    'Einstellungen, Favoriten, Orte und Preisverlauf. Alles bleibt auf deinem Gerät – außer du teilst selbst ein Backup.':
      'Settings, favourites, places and price history. Everything stays on your device – unless you share a backup yourself.',

    // ---------- Über & Quellen
    'Günstig tanken in Deutschland, Österreich und Tschechien – mit Umweg-Rechnung.':
      'Cheap fuel in Germany, Austria and Czechia – with detour calculation.',
    'Version #-#-#': 'Version #-#-#',
    'Tankradar · Version #-#-#': 'Tankradar · Version #-#-#',
    Version: 'Version',
    'App teilen': 'Share app',
    'App installieren': 'Install app',
    'Als App installieren': 'Install as app',
    Installieren: 'Install',
    'Einführung ansehen': 'View introduction',
    'Fehler melden oder Idee vorschlagen': 'Report a bug or suggest an idea',
    'Ohne Konto': 'No account',
    'Ohne Werbung': 'No ads',
    'Mit ♥ gemacht für alle, die gern günstig tanken.': 'Made with ♥ for everyone who likes cheap fuel.',
    'Privates Projekt, ohne Verbindung zu den genannten Anbietern oder Marken. Alle Angaben ohne Gewähr.':
      'Private project, not affiliated with the providers or brands mentioned. All information without guarantee.',
    'Günstig tanken in der Nähe – mit Umweg-Rechner:': 'Cheap fuel nearby – with detour calculator:',
    'So startet Tankradar im Vollbild – ohne Browserleiste.':
      'That way Tankradar starts full screen – without the browser bar.',
    'Tankradar auf dem Home-Bildschirm öffnen': 'Open Tankradar from the Home Screen',
    'Quellen & Lizenzen': 'Sources & licences',
    'Preise Deutschland:': 'Prices Germany:',
    ', Lizenz CC BY #, Quelle Markttransparenzstelle für Kraftstoffe (MTS-K)':
      ', licence CC BY #, source: Market Transparency Unit for Fuels (MTS-K)',
    ', Wechselkurs der Europäischen Zentralbank, Tankstellen aus OpenStreetMap':
      ', exchange rate from the European Central Bank, stations from OpenStreetMap',
    'Karten, Orte und Routen: ©': 'Maps, places and routes: ©',
    '-Mitwirkende (ODbL), Routing mit OSRM': ' contributors (ODbL), routing with OSRM',
    'Karte:': 'Map:',
    '(BSD-#-Lizenz)': '(BSD-# licence)',
    'Marken-Logos: Website-Symbole der Anbieter über Google; die Marken gehören ihren Inhabern':
      "Brand logos: the providers' website icons via Google; brands belong to their owners",
    'Alle Preise ohne Gewähr.': 'All prices without guarantee.',
    'Alle Preise und Öffnungszeiten ohne Gewähr.': 'All prices and opening hours without guarantee.',
    'Alle Preise ohne Gewähr · Daten von Tankerkönig, E-Control, MF ČR und OpenStreetMap':
      'All prices without guarantee · data from Tankerkönig, E-Control, MF ČR and OpenStreetMap',
    'Kein Konto, keine Werbung, kein Tracking – und kein Server, der etwas über dich sammelt.':
      'No account, no ads, no tracking – and no server collecting anything about you.',
    'Dein Gerät fragt Preise und Karten direkt bei den Diensten ab.':
      'Your device fetches prices and maps directly from the services.',
    'Welche Dienste dein Gerät direkt abfragt': 'Which services your device contacts directly',
    '(sie sehen – wie bei jeder Website – deine IP-Adresse und die Suchanfrage):':
      '(like any website, they see your IP address and the search request):',
    'Tankerkönig – Preise und Öffnungszeiten in Deutschland': 'Tankerkönig – prices and opening hours in Germany',
    'OSRM-Routing (project-osrm.org) – Fahrstrecke und Fahrzeit':
      'OSRM routing (project-osrm.org) – driving distance and time',
    'OpenStreetMap Nominatim – Ortssuche und Ortsname zu deinem Standort':
      'OpenStreetMap Nominatim – place search and the name of your location',
    'OpenStreetMap Overpass – Ausstattung einer Tankstelle (Shop, Waschanlage …), nur wenn du sie öffnest':
      "OpenStreetMap Overpass – a station's amenities (shop, car wash …), only when you open it",
    'OpenStreetMap-Kartenkacheln – nur im Bereich Karte': 'OpenStreetMap map tiles – only in the Map section',
    'GitHub Pages – stellt die App bereit; tschechische Höchstpreise und Tankstellen kommen als Datei von dort':
      'GitHub Pages – hosts the app; Czech maximum prices and stations come as a file from there',
    'Was auf deinem Gerät gespeichert wird:': 'What is stored on your device:',
    'Alles löschen:': 'Delete everything:',
    'Einstellungen › Deine Daten › Alles löschen, oder die Website-Daten in den Einstellungen deines Browsers entfernen.':
      'Settings › Your data › Delete everything, or remove the website data in your browser settings.',
    'nutzt Tankradar nur mit deiner Erlaubnis und nur, solange die App offen ist.':
      'is only used by Tankradar with your permission and only while the app is open.',
    'von Tankerkönig': 'from Tankerkönig',
    '– du siehst die Preise von': "– you're seeing the prices of",
    Leaflet: 'Leaflet',
    'A JavaScript library for interactive maps': 'A JavaScript library for interactive maps',
  };

  // Wortweise Ersetzungen für Wochentage/Monate aus älteren Daten
  const NUM = /\d+(?:[.,:]\d+)*/g,
    LET = /[A-Za-zÄÖÜäöüß]/;
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const E = new Map(),
    F = new Map();
  for (const [k0, v] of Object.entries(D)) {
    const k = norm(k0);
    E.set(k, v);
    // Teilstücke für längere Texte: ohne Satzzeichen am Rand, mindestens 4 Buchstaben
    const kt = k.replace(/^[\s,.;:()·–—-]+|[\s,.;:()·–—-]+$/g, ''),
      vt = String(v).replace(/^[\s,.;:()·–—-]+|[\s,.;:()·–—-]+$/g, '');
    if ((kt.match(/[A-Za-zÄÖÜäöüß]/g) || []).length < 4 || kt === vt) continue;
    const fw = (kt.match(/^[A-Za-zÄÖÜäöüß]+|^#|^./) || [''])[0];
    if (!F.has(fw)) F.set(fw, []);
    F.get(fw).push([kt, vt]);
  }
  for (const a of F.values()) a.sort((x, y) => y[0].length - x[0].length);
  const isL = c => !!c && LET.test(c);
  function frag(t) {
    let out = '',
      i = 0,
      hit = false;
    while (i < t.length) {
      if ((isL(t[i]) && !isL(t[i - 1])) || t[i] === '#') {
        const w = t[i] === '#' ? '#' : t.slice(i).match(/^[A-Za-zÄÖÜäöüß]+/)[0],
          cs = F.get(w);
        if (cs) {
          const c = cs.find(([k]) => t.startsWith(k, i) && !(isL(k[k.length - 1]) && isL(t[i + k.length])));
          if (c) {
            out += c[1];
            i += c[0].length;
            hit = true;
            continue;
          }
        }
      }
      out += t[i++];
    }
    // kurze Wörter zwischen Namen
    const o2 = out
      .replace(/(^|[\s(])ggü\. /g, '$1vs. ')
      .replace(/ bei (#|\d)/g, ' at $1')
      .replace(/ von (#|\d)/g, ' of $1');
    return hit || o2 !== out ? o2 : null;
  }
  // „18 Uhr“ → „18:00“, „18–21 Uhr“ → „18:00–21:00“, „22:00 Uhr“ → „22:00“
  const clock = s =>
    s
      .replace(/(\d{1,2})–(\d{1,2}) Uhr/g, '$1:00–$2:00')
      .replace(/(\d{1,2}:\d{2}) Uhr/g, '$1')
      .replace(/(\d{1,2}) Uhr/g, '$1:00');
  const cache = new Map();
  function tr(s) {
    if (!s || !LET.test(s)) return s;
    const hit = cache.get(s);
    if (hit !== undefined) return hit;
    const lead = s.match(/^\s*/)[0],
      trail = s.match(/\s*$/)[0];
    const core = clock(norm(s));
    let out = E.get(core);
    if (out === undefined) {
      const nums = core.match(NUM) || [],
        k = core.replace(NUM, '#'),
        fill = v => {
          let i = 0;
          return v.replace(/#/g, () => nums[i++] ?? '#');
        };
      const v = nums.length ? E.get(k) : undefined;
      if (v !== undefined) out = fill(v);
      else {
        const f = frag(k);
        out = f != null ? fill(f) : core === norm(s) ? null : core;
      }
    }
    const res = out == null ? s : lead + out + trail;
    if (cache.size > 6000) cache.clear();
    cache.set(s, res);
    cache.set(res, res);
    return res;
  }
  window.trEN = tr;
  // DOM übersetzen: Textknoten und ein paar Attribute
  const ATTR = ['aria-label', 'placeholder', 'title', 'alt'];
  const skip = el => el && /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(el.tagName);
  function walk(n) {
    if (n.nodeType === 3) {
      if (skip(n.parentElement)) return;
      const v = n.nodeValue,
        t = tr(v);
      if (t !== v) n.nodeValue = t;
      return;
    }
    if (n.nodeType !== 1) return;
    for (const a of ATTR) {
      const v = n.getAttribute(a);
      if (v) {
        const t = tr(v);
        if (t !== v) n.setAttribute(a, t);
      }
    }
    if (skip(n)) return;
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') walk(m.target);
      else if (m.type === 'attributes') {
        const v = m.target.getAttribute(m.attributeName);
        if (v) {
          const t = tr(v);
          if (t !== v) m.target.setAttribute(m.attributeName, t);
        }
      } else m.addedNodes.forEach(walk);
    }
  });
  mo.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTR,
  });
  // Dialoge
  const C = window.confirm.bind(window);
  window.confirm = m => C(tr(String(m)));
  const A = window.alert.bind(window);
  window.alert = m => A(tr(String(m)));
  document.addEventListener('DOMContentLoaded', () => walk(document.body));
  const md = document.querySelector('meta[name=description]');
  if (md)
    md.content =
      'Finds the cheapest fuel station near you and works out whether the detour is worth it. With opening hours, route planning, Austria and Czechia.';
})();
