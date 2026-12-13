[English](guide.md) · Deutsch

# Tasks Command Center: die Anleitung

Alles, was das Plugin kann, wie du es nutzt, und jede Einstellung, für Version 1.4. Die Bilder zeigen einen Demo-Vault mit erfundenen Projekten und Personen; *Sam Taylor* ist der Besitzer des Vaults. Die Oberfläche auf den Bildern ist englisch; auf Deutsch heißen die Bedienelemente so, wie sie in dieser Anleitung stehen.

**Inhalt**

1. [Deine Aufgaben](#1-deine-aufgaben)
2. [Erste Schritte](#2-erste-schritte)
3. [Die Ansicht](#3-die-ansicht): Kopfzeile, Filterzeile, Ansichten, viele Aufgaben auswählen
4. [Die Reiter](#4-die-reiter): Liste, Mein Tag, Zeitachse, Kanban, Matrix, Projekte, Personen, Heatmap, Stunden
5. [Mit einer Aufgabe arbeiten](#5-mit-einer-aufgabe-arbeiten): Karte, Schnellmenü, Bearbeiten-Dialog
6. [Verantwortlich und Zuarbeit](#6-verantwortlich-und-zuarbeit)
7. [Der Verlauf](#7-der-verlauf)
8. [Schnellerfassung](#8-schnellerfassung)
9. [Erinnerungen](#9-erinnerungen)
10. [Abhängigkeiten](#10-abhängigkeiten)
11. [Vorlagen und Checklisten](#11-vorlagen-und-checklisten)
12. [Mail zur Aufgabe](#12-mail-zur-aufgabe)
13. [Wochenrückblick](#13-wochenrückblick)
14. [Morgen-Briefing](#14-morgen-briefing)
15. [Pomodoro, Zeiterfassung und Zeitexport](#15-pomodoro-zeiterfassung-und-zeitexport)
16. [Links zu anderen Tools](#16-links-zu-anderen-tools)
17. [Dashboards in deinen Notizen](#17-dashboards-in-deinen-notizen)
18. [Excel für Team und Kunde](#18-excel-für-team-und-kunde)
19. [Microsoft Lists](#19-microsoft-lists)
20. [Microsoft To Do](#20-microsoft-to-do)
21. [Outlook und Google Kalender](#21-outlook-und-google-kalender)
22. [Statusbericht](#22-statusbericht)
23. [Einstellungen](#23-einstellungen)
24. [Befehle](#24-befehle)
25. [Datenschutz und Netzwerk](#25-datenschutz-und-netzwerk)
26. [Fragen und Antworten](#26-fragen-und-antworten)
27. [Rückmeldung und Unterstützung](#27-rückmeldung-und-unterstützung)

---

## 1. Deine Aufgaben

Tasks Command Center arbeitet mit den Checkbox-Zeilen des Plugins [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) im Emoji-Format. Es gibt nichts Neues zu lernen: Eine Aufgabe bleibt eine Zeile in einer Notiz. Das Plugin versteht ein paar optionale Teile dieser Zeile:

```markdown
- [ ] **A12 Angebot für die Schnittstelle schicken** *(bis Ende KW 50)* 🔗 [ERP-482](https://acme.atlassian.net/browse/ERP-482) 🔔 2026-12-10 09:00 👤 [[Jane Doe]] 👥 [[John Roe]] (vermutet) #project/acme 🆔 a12 ⏫ ➕ 2026-12-04 📅 2026-12-11 ^a12
    - [x] Preise einsammeln
    - [ ] Rechtsabteilung zu den Bedingungen fragen
    - 05.12.2026 09:00 Sam: Jane hat um ein zweites Angebot gebeten
    - 06.12.2026 14:00 ✏️ Vault (Sam): 📅 10.12. → 11.12.
```

| Teil | Bedeutung |
| --- | --- |
| `**A12 …**` | Nummer und Titel in Fett. Die Nummer ist optional; neue Aufgaben bekommen automatisch die nächste (siehe [Nummern](#nummern)). |
| `*(bis Ende KW 50)*` | Eine ungefähre Frist, die als Text stehen bleibt. Das Wort *bis* ist eine Einstellung. |
| `🔗 [ERP-482](…)` | Ein Link zu einem anderen Tool, siehe [Links](#16-links-zu-anderen-tools). |
| `🔔 2026-12-10 09:00` | Eine [Erinnerung](#9-erinnerungen). |
| `👤 [[Jane Doe]]` | Die verantwortliche Person: ein Link auf eine Personennotiz nach dem Zeichen für Verantwortliche. Eine Aufgabe ohne dieses Zeichen gehört dir. |
| `👥 [[John Roe]] (vermutet)` | Die Zuarbeit, wenn du mit [einer verantwortlichen Person](#6-verantwortlich-und-zuarbeit) arbeitest. *(vermutet)* kennzeichnet eine Person, die noch nicht bestätigt ist. |
| `#project/acme` | Das Projekt-Tag. Ein Projekt-Tag je Aufgabe. |
| `🆔 a12`, `⛔ a3` | [Abhängigkeiten](#10-abhängigkeiten), Felder von Tasks: Andere Aufgaben können auf A12 warten; eine Aufgabe mit `⛔ a3` wartet auf A3. |
| `⏫ ➕ 📅 …` | Priorität und Daten, genau so, wie Tasks sie schreibt. |
| `^a12` | Die Block-ID, über die die Aufgabe wiedergefunden wird. |
| eingerückte Checkboxen | Unteraufgaben: eine [Checkliste](#11-vorlagen-und-checklisten); die Karte zeigt *☑ 1 von 2 erledigt*. |
| eingerückte Zeilen | Der [Verlauf](#7-der-verlauf) der Aufgabe: Kommentare, Ergebnisse, Änderungen, Zeit. |

Alle Zeichen und Wörter lassen sich in den [Einstellungen](#23-einstellungen) ändern. Die Teile stehen in der Reihenfolge, in der Tasks sie selbst schreibt; so bleibt eine Zeile unverändert, wenn du sie im Dialog von Tasks bearbeitest.

## 2. Erste Schritte

1. [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) (ab 8.7) und Tasks Command Center installieren und beide aktivieren.
2. **Einstellungen → Tasks Command Center** öffnen und die wenigen Einstellungen ausfüllen, die von deinem Vault abhängen:
   - **Deine Personennotiz**: der Name deiner eigenen Personennotiz. Aufgaben ohne Verantwortliche, mit dir als verantwortlicher Person oder mit einem Wort für alle sind *deine*.
   - **Ordner für Personen**: wo deine Personennotizen liegen (＋ bietet sie an).
   - **Präfix der Projekt-Tags**: zum Beispiel `#project/`.
   - **Wie Projektnotizen erkannt werden**: an einer Eigenschaft (Standard `type: project`), auf Wunsch nur in einem **Ordner für Projekte**. Seine Unterordner werden die Bereiche der Liste.
   - **Wie eine Projektnotiz ihr Tag nennt**: über eine Eigenschaft (Standard `tasks_tag: project/acme`) oder eine Zeile in der Notiz, zum Beispiel ``Tag für Aufgaben: `#project/acme` ``, wenn du das *Kennzeichen der Tag-Zeile* auf `Tag für Aufgaben` setzt.
3. Entscheiden, ob eine Aufgabe **eine verantwortliche Person mit Zuarbeit** oder **mehrere Verantwortliche** hat (Einstellung *Verantwortliche*, siehe [Verantwortlich und Zuarbeit](#6-verantwortlich-und-zuarbeit)).
4. Die Ansicht über ihr Symbol in der Seitenleiste oder den Befehl **Tasks Command Center öffnen** öffnen.
5. Deine Werkzeuge verbinden, wenn du sie brauchst, in der Reihenfolge unter **Einstellungen → Integrationen → In dieser Reihenfolge einrichten**: zuerst Microsoft (To Do, Outlook-Kalender, Mails), dann Excel, Microsoft Lists und Google Kalender. Jede Seite hat einen Assistenten Schritt für Schritt, dessen Knöpfe die richtige Seite öffnen und kopieren, was du brauchst (siehe [Microsoft To Do](#20-microsoft-to-do) und [Google Kalender](#google-kalender)). Jira, Azure DevOps und GitHub brauchen keine Einrichtung: einen [Link](#16-links-zu-anderen-tools) in die Aufgabe setzen.

### Die Startseite der Einstellungen

![Die Startseite in den Einstellungen](images/settings.jpg)

Die Einstellungen beginnen mit einer Übersicht: Logo und Version, ein Knopf, der die Ansicht öffnet, und Links zu dieser Anleitung, zu den Neuerungen und zu GitHub. Danach kommen die Highlights, jedes mit Symbol und Bild (ein Klick vergrößert es), und alle weiteren Funktionen als Kacheln. Es folgen die Integrationen, jede mit ihrem Status hier (*verbunden* oder *nicht eingerichtet*). Drei mittige Boxen schließen sie ab: *Spendier mir einen Kaffee*, *Ideen und Probleme* und *Danke an Tasks*. Feine Linien mit je einem Punkt links und rechts trennen alle Teile. Das Plugin zeigt sein Logo in der Leiste der Einstellungen, und jeder Bereich und jede Überschrift hat ein Symbol. Darunter folgen die Verbindung zu Tasks, die Sprache und die Einstellungen, in Seiten gegliedert (siehe [Einstellungen](#23-einstellungen)).

#### Kaffee, Ideen und Dank

![Die drei Boxen am Ende der Startseite](images/settings-support.jpg)

Ein Kaffee über PayPal (mit QR-Code), eine Fehlermeldung oder eine Idee auf GitHub und Links zu Tasks, seiner Dokumentation und seiner Unterstützung: jedes in einer eigenen Box.

## 3. Die Ansicht

![Die ganze Ansicht mit der Liste](images/view.jpg)

**Tasks Command Center öffnen** öffnet einen Tab mit neun eigenen Reitern: **Liste, Mein Tag, Zeitachse, Kanban, Matrix, Projekte, Personen, Heatmap, Stunden**. Die Ansicht merkt sich den letzten Reiter und die letzte Zoomstufe von *Mein Tag*. Unter **Einstellungen → Ansicht und Karten → Reiter der Ansicht** bringst du die Reiter in deine Reihenfolge (↑ ↓), blendest aus, was du nicht brauchst, und gibst jedem Reiter eine Farbe: der offene Reiter ist damit gefüllt, die anderen zeigen sie in einem helleren Ton.

![Reiter der Ansicht: Reihenfolge, anzeigen und Farbe](images/settings-tabs.jpg)

### Die Kopfzeile

Die Knöpfe oben rechts tragen ein Symbol und ein Wort (auf schmalen Bildschirmen nur das Symbol). **Einstellungen → Ansicht und Karten → Knöpfe im Kopf** legt ihre Reihenfolge fest und welche du siehst:

![Knöpfe im Kopf: Reihenfolge und anzeigen](images/settings-head.jpg)

| Knopf | Was er tut |
| --- | --- |
| **Neu** | [Schnellerfassung](#8-schnellerfassung): eine neue Aufgabe in einer Zeile. |
| **Nummer** | Öffnet eine Aufgabe über ihre Nummer, siehe [Aufgabe per Nummer öffnen](#aufgabe-per-nummer-öffnen). |
| **Bericht** | Der [Statusbericht](#22-statusbericht) eines Projekts und einer Woche. |
| **Mails** | Markierte Outlook-Mails werden Aufgaben, siehe [Mail zur Aufgabe](#12-mail-zur-aufgabe). |
| **Vorlage** | Aufgaben aus einer Vorlage, siehe [Vorlagen](#11-vorlagen-und-checklisten). |
| **Rückblick** | Der [Wochenrückblick](#13-wochenrückblick). |
| **Briefing** | Das [Morgen-Briefing](#14-morgen-briefing). |
| **To Do** | Gleicht [Microsoft To Do](#20-microsoft-to-do) jetzt ab. |
| **Einstellungen** | Öffnet die Einstellungen des Plugins. |

### Die Filterzeile

![Die Filterzeile mit der Textsuche](images/filters.jpg)

Alle Filter stehen in einer Zeile über jedem Reiter, alle Bedienelemente in derselben Größe:

| Filter | Was er tut |
| --- | --- |
| **Ansichten ▾** | [Gespeicherte Ansichten](#ansichten) und die Presets von Tasks. |
| **Projekt** | Ein Projekt oder alle Projekte. |
| **Text suchen …** | Aufgaben, deren Text das Eingetippte enthält: eine Nummer, Wörter, Namen. Groß- und Kleinschreibung spielt keine Rolle. Gilt in jedem Reiter; Enter wendet sofort an, Esc leert das Feld. |
| **Nur meine** | Nur deine Aufgaben. |
| **Erledigte zeigen** | Auch erledigte und verworfene Aufgaben (nicht in der Liste, die immer offene Aufgaben zeigt). |
| **Personen** | Aufgaben einer der gewählten Personen, als Verantwortliche oder in der Zuarbeit. *ich* steht für deine Aufgaben. |
| **Nummer** | Aufgaben mit einer der gewählten Nummern, zum Beispiel A7 und B12. Tippen sucht; *Alle … Treffer auswählen* nimmt jeden Treffer, zum Beispiel alle Nummern, die mit A beginnen. |
| **Priorität** | Eine oder mehrere Prioritäten. |
| **Datum** | Fällig, Geplant, Angelegt oder Erledigt: **am** einem Tag, **von–bis** ein Zeitraum (an beiden Enden offen möglich) oder ein Zeitraum, der mit dem Kalender mitwandert: **überfällig**, **heute**, **diese Woche**, **nächste 7 Tage**, **nächste Woche**, **dieser Monat**. |
| **Abhängigkeit** | **Blockiert** (wartet auf eine offene Aufgabe), **Blockiert andere**, **Nicht blockiert**. |
| **Abfrage** | Zusätzliche Zeilen in der Abfragesprache von Tasks, zum Beispiel `path includes Meetings` oder `preset mein_preset`. Sie gelten in jedem Reiter. |
| **Sortierung** | *Nach Nummer* (Standard), Fälligkeit, Priorität, Anlage, Planung oder Status, auf- oder absteigend. Die Nummer ist immer das zweite Kriterium. Der Standard ist eine Einstellung. |
| **Auswählen** | Wählt Aufgaben per Klick aus, um viele auf einmal zu ändern (siehe unten). |

Personen, Nummern und Prioritäten sind Auswahllisten mit Suchfeld; die Auswahl gilt sofort. Ein gesetzter Filter ist hervorgehoben und hat ein eigenes **✕**, das nur diesen Filter entfernt. **Filter zurücksetzen** erscheint, sobald ein Filter gesetzt ist, und entfernt alle.

In der Liste werden die Filter zu Zeilen der Tasks-Abfragen (die Textsuche wird zu `description includes …`); so funktionieren Anzahlen, Sortierung und der Bearbeiten-Dialog von Tasks weiter, und Projekte ohne passende Aufgabe fallen weg. In der Ansicht ist das kleine Suchfeld *Filter by description* ausgeblendet, das Tasks an jedes Abfrageergebnis setzt: Die Textsuche der Filterzeile leistet dasselbe für alle Blöcke und alle Reiter auf einmal. Alle Reiter lesen die Aufgaben über die Suche von Tasks selbst (`queryTasks`, Tasks 8.7); deine globale Abfrage von Tasks (zum Beispiel ausgeschlossene Ordner) gilt also überall.

### Ansichten

![Gespeicherte Ansichten](images/views.jpg)

**Ansichten ▾** am Anfang der Zeile speichert den aktuellen Stand unter einem Namen: den Reiter, die Zoomstufe von Mein Tag, das Projekt, *Nur meine*, *Erledigte zeigen*, die Sortierung und alle Filter einschließlich der Textsuche. Der Name wird aus den Filtern vorgeschlagen, zum Beispiel „Acme · John · überfällig“. Ein Klick holt eine Ansicht zurück, der Papierkorb löscht sie. Ansichten mit einem Zeitraum wie *überfällig* oder *diese Woche* bleiben aktuell. Hast du in den Einstellungen von Tasks Presets angelegt, stehen sie ebenfalls dort: Ein Klick setzt `preset <Name>` als Abfrage. *Tasks-Abfrage …* bearbeitet die zusätzliche Abfrage.

### Viele Aufgaben auswählen

![Mehrere Aufgaben ausgewählt](images/bulk.jpg)

**Auswählen** in der Filterzeile (Liste, Kalender, Kanban und Matrix): Ein Klick auf eine Aufgabe wählt sie aus, statt sie zu öffnen. Die Leiste darüber zeigt, wie viele ausgewählt sind, und ändert alle auf einmal: Status, Fälligkeit (heute, morgen, nächsten Montag, in einer Woche, ein Datum nach Wahl, keine), Priorität, Person zuweisen oder entfernen, Projekt, Kommentar. *Alle angezeigten* wählt jede Aufgabe des Reiters. Jede Aufgabe bekommt ihre eigene Verlaufszeile; für so erledigte Aufgaben öffnet sich kein Ergebnisfenster.

## 4. Die Reiter

### Liste

![Die Liste mit Karten](images/hl-list.png)

Dein Projekt-Dashboard. Jede Projektnotiz wird ein Block, gruppiert nach Ordner, geteilt in **Meine Aufgaben** und **Aufgaben anderer** und sortiert nach Nummer (oder nach der Sortierung der Filterzeile). Die Anzahl der Aufgaben steht als Plakette oben rechts an jedem Block. Eine neue Projektnotiz erscheint von selbst; ein Projekt mit abgeschlossenem Status verschwindet. Am Ende: Aufgaben ohne Projekt und Aufgaben mit einem Projekt-Tag ohne Projektnotiz.

Mit einer verantwortlichen Person sind *Meine Aufgaben* die, für die du verantwortlich bist; Aufgaben, bei denen du zuarbeitest, stehen unter *Aufgaben anderer*. Der Filter *Personen → ich* findet beide.

### Mein Tag

Der Kalender deines Tages, mit vier Zoomstufen: **Tag, Woche, Monat** und **Agenda**. Neben deinen Aufgaben zeigt er deine Termine aus Outlook oder Google Kalender, sobald du angemeldet bist (siehe [Outlook und Google Kalender](#21-outlook-und-google-kalender)). **Termine** blendet sie ein oder aus, der Knopf zum Neuladen holt sie neu. Der Befehl *Mein Tag öffnen* öffnet ihn bei heute. Der Reiter erscheint sofort; Termine, die noch nicht geladen sind, folgen einen Moment später (*Termine werden geladen …*), und das Plugin lädt die Termine von heute und dieser Woche schon kurz nach dem Start von Obsidian.

Deine eigenen Termine ohne Teilnehmer, zum Beispiel Zeitblöcke, lassen sich auf eine andere Uhrzeit **ziehen**, am **unteren Rand** verlängern oder verkürzen und per Rechtsklick **löschen** (nach einer Rückfrage). Termine mit Teilnehmern öffnen sich nur in Outlook oder Google, damit niemand eine unerwartete Aktualisierung bekommt.

#### Tag

![Der Tag mit Aufgaben und Terminen](images/cal-day.jpg)

Links steht, was der Tag bringt: **Für den Tag geplant** (Aufgaben mit geplantem Datum ⏳ an diesem Tag), **Am Tag fällig**, für heute außerdem **Überfällig** und **In Bearbeitung**, danach **Vorschläge** (deine Aufgaben, die in drei Tagen fällig sind oder hohe Priorität haben). ☀ plant eine Aufgabe für den Tag, ✕ nimmt sie wieder herunter, ✓ erledigt sie.

Rechts stehen die Stunden des Tages (Einstellungen *Tag beginnt um* und *Tag endet um*) mit deinen Terminen. **Zieh eine Aufgabe auf eine Uhrzeit**, um sie zu blocken: Das Plugin legt einen Termin in der Länge eines Zeitblocks an (Einstellung, Standard 30 Minuten), in Outlook, sonst in Google Kalender, und plant die Aufgabe für diesen Tag. Ohne Kalender wird die Aufgabe nur für den Tag geplant. Nimmst du eine Aufgabe vom Tag, fragt das Plugin, ob auch ihr Zeitblock gelöscht werden soll. Der Verlauf der Aufgabe bekommt eine Zeile `📆 Outlook: …`.

#### Woche

![Die Woche mit Zeitblöcken](images/cal-week.jpg)

Sieben Tage nebeneinander mit ihren Stunden und Terminen. Zieh eine Aufgabe auf eine Uhrzeit für einen Zeitblock oder in die obere Zeile eines Tages, um sie für diesen Tag zu planen. Eigene Termine lassen sich auch hier verschieben und in der Länge ändern, auch von einem Tag auf einen anderen.

#### Monat

![Der Monat](images/calendar.jpg)

Ein Monat mit deinen fälligen und geplanten Aufgaben, überfällige in Rot, und deinen Terminen. Zieh eine Aufgabe auf einen anderen Tag, um sie zu verschieben; ein Klick bearbeitet sie.

#### Agenda

![Die Agenda](images/agenda.jpg)

Was überfällig ist, was heute, morgen und an jedem der nächsten 7, 14 oder 30 Tage ansteht, mit den Terminen jedes Tages.

### Zeitachse

![Die Zeitachse mit Pfeilen für Abhängigkeiten](images/timeline.jpg)

Ein Balken je Aufgabe vom Start, vom geplanten oder vom Anlagedatum bis zur Fälligkeit, eine Raute am Fälligkeitstag und eine rote Linie von einem überschrittenen Fälligkeitstag bis heute. **Pfeile** verbinden eine Aufgabe mit den Aufgaben, die auf sie warten ([Abhängigkeiten](#10-abhängigkeiten)); ein Pfeil wird rot, wenn die wartende Aufgabe beginnen soll, bevor die andere fällig ist.

- **‹ Heute ›** verschiebt den Ausschnitt; **Wochen / Monate / Halbjahr** ändert den Zoom.
- **Projekte / Personen** gruppiert die Zeilen; **Ohne Termin** nimmt offene Aufgaben ohne Datum dazu, vom Anlegen bis heute.
- Ein Klick auf einen Balken bearbeitet die Aufgabe; Ziehen verschiebt ihre Termine; Ziehen am rechten Rand ändert nur die Fälligkeit. Cmd/Strg-Klick oder ein Klick auf den Namen öffnet die Notiz.

### Kanban

![Das Kanban-Board](images/kanban.jpg)

Spalten nach Status (Offen, In Bearbeitung, Erledigt der letzten 14 Tage, Verworfen) oder nach Priorität, auf Wunsch in Bahnen je Projekt oder Person. Zieh eine Karte in eine andere Spalte, um Status oder Priorität zu ändern. Beim Erledigen fragt das Plugin nach einem optionalen Ergebnis.

### Matrix

![Die Eisenhower-Matrix](images/matrix.jpg)

Die Eisenhower-Matrix deiner offenen Aufgaben in vier Feldern: **Sofort erledigen** (wichtig und dringend), **Planen** (wichtig, nicht dringend), **Delegieren** (dringend, nicht wichtig) und **Später oder streichen** (weder noch).

- **Wichtig** heißt hohe oder höchste Priorität (die Einstellung *Mittlere Priorität gilt als wichtig* nimmt mittlere dazu).
- **Dringend** heißt fällig in zwei Tagen (Einstellung *Dringend innerhalb von Tagen*) oder für heute geplant.
- **Ziehen** in ein anderes Feld ändert Priorität oder Fälligkeit entsprechend.

### Projekte

![Eine Kachel je Projekt](images/projects.jpg)

Eine Kachel je Projekt, gruppiert wie die Liste: offen, überfällig, in Arbeit und diese Woche erledigt, der erledigte Anteil (*68 % erledigt, 34 von 50*), ein kleines Diagramm der offenen Aufgaben über acht Wochen mit der Veränderung zur Vorwoche, und die nächsten fälligen Aufgaben. Die **Ampel** wird rot bei drei oder mehr überfälligen Aufgaben oder (ab vier offenen) wenn mehr als ein Viertel überfällig ist, gelb bei einzelnen überfälligen, sonst grün. *Liste zeigen* öffnet die Liste mit diesem Projekt.

### Personen

![Arbeitslast je Person und Woche](images/people.jpg)

Die offenen Aufgaben je Person und Woche (4, 6, 8 oder 12 Wochen voraus; Einstellung *Wochen im Reiter Personen*), nach Fälligkeit, sonst nach geplantem Datum, dazu *Später*, *Ohne Datum* und die Summe. Ein Klick auf eine Zahl zeigt diese Aufgaben; ein Klick auf einen Namen öffnet das **Nachfassen** bei dieser Person:

- alle offenen Aufgaben der Person mit ihrem Alter, *überfällig seit* und *seit n Tagen ohne Neuigkeit*,
- **Als Text kopieren** oder **Als Liste mit Links kopieren**, fertig für eine Mail oder einen Chat,
- **Outlook-Entwurf**: Eine freundliche Mail mit allen offenen Punkten landet in deinen Outlook-Entwürfen, adressiert an die Mailadresse aus der Personennotiz. Verschickt wird nichts. Braucht die Berechtigung *Mail.ReadWrite*.

### Heatmap

![Die Heatmap gegen die Tageskapazität](images/heatmap.jpg)

Wann wird es eng? Die fälligen Aufgaben je Tag für die kommenden Wochen, gemessen an deiner **Kapazität** (Einstellung *Kapazität pro Tag*, Standard 5 Aufgaben): frei, ruhiges Blau bis zur halben Kapazität, normal bis zur Kapazität, dann wärmer und **rot, wenn ein Tag überlastet ist**. Tage mit überfälligen Aufgaben sind dunkelrot. Der Schalter darüber zeigt stattdessen **Fällig**, **Erledigt** (grün) oder **Angelegt** (lila).

- **Heute ist ausgewählt**, wenn du den Reiter öffnest; ist heute nichts fällig, der nächste Tag mit Aufgaben. Der ausgewählte Tag listet seine Aufgaben unter der Karte.
- **Zieh eine Aufgabe** aus dieser Liste auf einen anderen Tag der Karte, um ihre Fälligkeit zu verschieben.
- Über der Karte: die überlasteten Tage der nächsten vier Wochen, die freien Tage dieser Woche und die Summe je Woche.

### Stunden

![Der Reiter Stunden](images/time.jpg)

Die erfasste Zeit: diese Woche, dieser Monat, die letzten 30 Tage oder alles; je Tag, je Projekt und je Aufgabe, mit der Zahl der Pomodoros und den Stunden je Arbeitstag. **Monat exportieren** schreibt eine Excel-Datei, siehe [Zeitexport](#zeitexport). (Bis 1.3 hieß dieser Reiter *Zeit*.)

## 5. Mit einer Aufgabe arbeiten

### Die Karte

![Eine Aufgabenkarte mit Verantwortlich, Zuarbeit und Verlauf](images/card.jpg)

Jede Aufgabe, die eine Abfrage, ein Dashboard oder die Ansicht zeigt, ist eine Karte: Checkbox und fetter Titel in der ersten Zeile, dann je eine Zeile für die Frist als Text, den Link, die Erinnerung, die verantwortliche Person, die Zuarbeit, die Checkliste, die Abhängigkeiten, Priorität, Daten, die Quelle und den Verlauf. Links vor jedem Teil steht ein Icon oder ein Wort; überfällige Daten sind rot. Unter **Einstellungen → Ansicht und Karten → Teile der Karte** legst du je Teil fest, ob die Karte ihn zeigt, ob ein Icon oder ein Wort davor steht und welche Farbe er hat (✕ nimmt wieder die Farbe deines Designs).

![Teile der Karte: anzeigen, Icon oder Wort, Farbe](images/settings-parts.jpg)

| Auf der Karte | Ein Klick … |
| --- | --- |
| Checkbox | ändert den Status (wie in Tasks eingerichtet). Erledigst du eine Aufgabe selbst, fragt ein Fenster nach einem optionalen Ergebnis: *Ergebnis speichern*, *Ohne Ergebnis* oder *Abbrechen* (das nimmt das Erledigen zurück). |
| Titel | benennt die Aufgabe um: Der Cursor steht dort, wo du klickst. Enter speichert, Esc bricht ab. Nummer, Personen und Projekt bleiben, wie sie sind; die Änderung bekommt eine Verlaufszeile. |
| **✕** hinter einer Person | entfernt die Person. Aus der letzten verantwortlichen Person wird der Platzhalter für Unbekannte. |
| **＋** | fügt eine Person hinzu; die Personen des Projekts stehen vorn (Personennotizen, die das Projekt verlinken, Teilnehmer seiner Besprechungen, Verantwortliche seiner Aufgaben). Mit einer verantwortlichen Person fragt ＋, ob die Person verantwortlich wird oder zuarbeitet. |
| Priorität | schaltet weiter: normal ➖ → mittel 🔼 → hoch ⏫ → niedrig 🔽 → normal. |
| 💬 | schreibt einen Kommentar in den Verlauf. |
| ⏩ und ✏️ (Tasks) | verschiebt die Aufgabe; öffnet den [Bearbeiten-Dialog](#der-bearbeiten-dialog). |
| **Quelle** | öffnet die Notiz an der Aufgabe, in der Leseansicht, wo Aufgaben genauso aussehen und dieselben Knöpfe haben. |

### Schnellmenü

![Das Schnellmenü](images/menu.jpg)

**Rechtsklick auf jede Aufgabe**: in der Ansicht, auf Dashboards, in Abfrageergebnissen und auf Aufgabenzeilen in deinen Notizen, in der Live-Vorschau genauso wie in der Leseansicht. Das Menü bietet:

- **Status** (Offen, In Bearbeitung, Erledigt, Verworfen) und **Priorität**.
- **Fällig**: heute, morgen, nächsten Montag, in einer Woche, Fälligkeit entfernen.
- **Für heute planen** (☀, setzt das geplante Datum auf heute).
- **Erinnerung …**: in einer Stunde, heute 15:00, morgen 9:00, am Fälligkeitstag 9:00 oder entfernen (siehe [Erinnerungen](#9-erinnerungen)).
- **Wartet auf …** und *Nicht mehr warten auf …* (siehe [Abhängigkeiten](#10-abhängigkeiten)).
- **Pomodoro starten** und **Zeiterfassung starten**.
- **Kommentar …**, **Person zuordnen …** (mit einer verantwortlichen Person auch *Als verantwortlich setzen …* und *Zuarbeit hinzufügen …*), **Projekt wechseln …**, **Link setzen …**.
- **Als Outlook-Termin anlegen …** und **Als Google-Termin anlegen …** (mit Google Meet; ein Hinweis, solange Google nicht verbunden ist).
- **In To Do übernehmen**: schickt die Aufgabe nach Microsoft To Do, auch eine Aufgabe anderer, die du im Blick behalten willst.
- **Notiz öffnen**.

### Der Bearbeiten-Dialog

![Der erweiterte Bearbeiten-Dialog von Tasks](images/edit.jpg)

Der Knopf ✏️ öffnet den Bearbeiten-Dialog von Tasks. Tasks Command Center erweitert ihn, damit alles an einem Ort ist:

- **Titel**: nur der Titel, neben der Nummer der Aufgabe. Nummer, Personen, Projekt, Link, Frist und Erinnerung haben eigene Felder, so bleibt die Zeile in ihrem Format. Der Knopf `<>` (*Ganze Zeile bearbeiten*) zeigt den vollen Text von Tasks für alles andere; Enter im Titel übernimmt den Dialog.
- **Verantwortlich** (bei einer verantwortlichen Person) oder **Verantwortliche**: die Personen als Chips mit ✕ und *＋ Person …* zum Hinzufügen; ohne Person steht dort *du*.
- **Zuarbeit** (bei einer verantwortlichen Person): dasselbe für die Personen nach 👥.
- **„bis …“ (Text)**: die ungefähre Frist, zum Beispiel *Ende KW 50*.
- **Erinnerung**: Datum und Uhrzeit, ✕ entfernt sie.
- **Projekt** (eine Auswahl deiner Projektnotizen) und **Link**.
- Unter den Daten: der **letzte Verlauf** (die letzten fünf Einträge) und die Aktionen des Schnellmenüs als Knöpfe: *Für heute planen*, *Kommentar …*, *Als Outlook-Termin anlegen …*, *Als Google-Termin anlegen …*, *In To Do übernehmen* (wenn du angemeldet bist), *Pomodoro starten*, *Zeiterfassung starten*, *Notiz öffnen*.

Die Felder ändern den Text der Aufgabe; Tasks speichert ihn wie gewohnt mit *Apply*, und die Änderung bekommt eine Verlaufszeile. Abhängigkeiten setzt du im Dialog von Tasks selbst (*Before this* / *After this*) oder über das Schnellmenü.

### Aufgabe per Nummer öffnen

![Aufgabe per Nummer öffnen](images/jump.jpg)

Der Knopf **Nummer** in der Ansicht oder der Befehl *Aufgabe per Nummer öffnen*: `K139`, einen Teil der Nummer oder Wörter des Titels tippen und mit Enter die Notiz an der Aufgabe öffnen.

### Im Editor

Rechtsklick auf eine Aufgabenzeile im Editor: das Schnellmenü von oben, dazu *Projekt wechseln …*, *Kommentar hinzufügen …*, *Link setzen …* und *Als Outlook-Termin anlegen …*. Dieselben Aktionen gibt es als [Befehle](#24-befehle), damit du ihnen Tastenkürzel geben kannst.

## 6. Verantwortlich und Zuarbeit

Die Einstellung **Verantwortliche** legt fest, wie Personen in einer Aufgabe stehen:

- **Mehrere Verantwortliche (wie bisher)**, der Standard: Alle Namen nach 👤 sind verantwortlich, durch Komma getrennt: `👤 [[Jane Doe]], [[John Roe]]`.
- **Eine verantwortliche Person, andere arbeiten zu**: Genau eine Person nach 👤 ist verantwortlich, wer zuarbeitet, steht nach 👥: `👤 [[Jane Doe]] 👥 [[John Roe]], [[Maria Lopez]]`.

Mit einer verantwortlichen Person zeigt die Karte sie in einer Zeile und darunter die Zuarbeit mit eigenem Personensymbol 👥. Zeilen, die vor dem Umschalten entstanden sind, können noch mehrere Namen nach 👤 tragen: Der erste gilt als verantwortlich, die anderen als Zuarbeit, und sobald du so eine Zeile per Klick änderst, wird sie zu `👤 erste Person 👥 weitere`. ＋ fragt, ob eine Person verantwortlich wird oder zuarbeitet; die bisher verantwortliche Person arbeitet dann zu. Zuarbeit zählt für den Personenfilter, die Arbeitslast, Einladungen und To Do (Aufgaben, bei denen du zuarbeitest, werden mit abgeglichen), aber nicht als verantwortlich: *Meine Aufgaben* sind die, für die du verantwortlich bist.

Weitere Regeln in beiden Fällen:

- `(vermutet)` hinter einem Namen kennzeichnet eine Person, die noch nicht bestätigt ist.
- Ein Wort für alle (Einstellung, zum Beispiel *alle*) steht für das ganze Team; solche Aufgaben zählen auch als deine.
- Personen ohne Personennotiz stehen in eckigen Klammern: `[unklar]` für unbekannt, `[Projektleitung]` für eine Rolle.
- Eine Aufgabe ohne 👤 gehört dir.

## 7. Der Verlauf

Der Verlauf ist die Liste der eingerückten Zeilen unter einer Aufgabe; die Karte zeigt ihn unter der Überschrift **Verlauf**. Jede Zeile beginnt mit einem Zeitstempel, und seit 1.4 steht dort auch, **wer** geändert hat (Einstellung *Namen im Verlauf*, standardmäßig an; dein eigener Name ist der Vorname deiner Personennotiz oder die Einstellung *Dein Name im Verlauf*).

| Zeile | Geschrieben von |
| --- | --- |
| `11.12.2026 09:30 Sam: Mit Jane telefoniert, sie ist einverstanden` | dir, mit 💬, dem Schnellmenü oder dem Befehl *Kommentar zur Aufgabe hinzufügen* |
| `11.12.2026 09:45 Ergebnis (Sam): Angebot verschickt` | dem Ergebnisfenster, wenn du eine Aufgabe erledigst |
| `11.12.2026 10:02 ✏️ Vault (Sam): Status Offen → In Bearbeitung · Priorität normal → hoch` | dem Plugin, für jede Änderung per Klick, im Schnellmenü oder im Dialog von Tasks |
| `11.12.2026 10:05 📊 Excel (Jane Doe): Status Offen → Erledigt` | dem Plugin, für Änderungen aus der Excel-Datei; der Name ist die Person, die die Datei zuletzt gespeichert hat |
| `11.12.2026 10:06 📋 Lists (John Roe): 📅 15.12. → 18.12.` | dem Plugin, für Änderungen aus Microsoft Lists; der Name ist der Bearbeiter des Eintrags |
| `11.12.2026 ☑️ To Do (Sam): erledigt` | dem Plugin, für Änderungen aus Microsoft To Do |
| `11.12.2026 10:10 📆 Outlook: Termin am 15.12.2026 10:00 (30 Min.) angelegt` | dem Plugin, wenn es einen Outlook-Termin anlegt, verschiebt oder löscht (`📆 Google` ebenso) |
| `11.12.2026 10:12 📥 Mail: neu aus Mail „Angebot“ von Jane Doe vom 10.12.2026` | dem Plugin, für eine Aufgabe aus einer markierten Mail |
| `11.12.2026 08:00 ⏱ 25 min 🍅` | dem Timer, siehe [Zeiterfassung](#15-pomodoro-zeiterfassung-und-zeitexport) |

Namen aus Excel und Lists werden deinen Personennotizen zugeordnet (Dateiname, Alias, „Nachname, Vorname“, Mailadresse); ein Name, der zu dir passt, wird zu deinem eigenen Namen. Ältere Zeilen ohne Namen bleiben, wie sie sind.

Mehrere Änderungen an derselben Aufgabe innerhalb des Zeitfensters *Zusammenfassen in Minuten* (2 Minuten) aktualisieren eine Zeile; Änderungen, die sich aufheben, entfernen sie wieder. Eine Änderung liest sich *alt → neu*: `Status Offen → Erledigt`, `Priorität normal → hoch`, `📅 10.12. → 11.12.`, `👤 + Jane Doe`, `👤 − John Roe`, `👥 + Maria Lopez`, `🔔 12.12.2026 09:00`, `⛔ wartet auf A3`, `Projekt Acme Rollout → Beta Migration`, `🔗 ERP-482`. Verlaufszeilen werden danach nie mehr geändert.

## 8. Schnellerfassung

![Schnellerfassung](images/capture.jpg)

Der Knopf **Neu** in der Ansicht oder der Befehl **Aufgabe schnell erfassen**. Eine Zeile tippen; die Vorschau zeigt, was gespeichert wird.

| Eingabe | Für |
| --- | --- |
| `#acme` | das Projekt (Name oder Tag) |
| `@Jane`, `@"Jane Doe"` | die verantwortliche Person; ohne `@` gehört die Aufgabe dir |
| `heute`, `morgen`, `Freitag`, `15.12.`, `2026-12-15`, `KW 51`, `in 3 Tagen`, `nächste Woche`, `Monatsende` | die Fälligkeit |
| `!` oder *dringend*, *wichtig* | hohe Priorität |
| eine Adresse | der [Link](#16-links-zu-anderen-tools) |

Statt `#…` kannst du das Projekt auch in der Liste unter der Zeile wählen; die Liste merkt sich deine Wahl für das nächste Mal. Ein getipptes `#Projekt` gilt nur für diese Aufgabe: Es übernimmt die Liste, sobald du es tippst, und wenn du es löschst, steht wieder deine Wahl da.

Die Aufgabe bekommt die nächste Nummer des Projekts und landet in der Projektnotiz unter der Überschrift für neue Aufgaben (Standard `## Aufgaben`). Ohne Projekt kommt sie in die heutige Tagesnotiz, auf Wunsch mit einem Nummernkürzel.

## 9. Erinnerungen

Eine Erinnerung ist eine Uhrzeit im Aufgabentext: `🔔 2026-12-12 09:00`. Du setzt sie über das Schnellmenü (*Erinnerung …*: in einer Stunde, heute 15:00, morgen 9:00, am Fälligkeitstag 9:00), im [Bearbeiten-Dialog](#der-bearbeiten-dialog) oder mit dem Befehl *Erinnerung für die Aufgabe setzen*.

- Zu dieser Zeit zeigt Obsidian einen Hinweis mit *Öffnen* und *+1 Stunde*, und dein Rechner eine Mitteilung (Einstellung *In Obsidian benachrichtigen*).
- Für Aufgaben, die mit [Microsoft To Do](#20-microsoft-to-do) abgeglichen werden, wird die Erinnerung auch dort gesetzt und erreicht so dein Handy. Eine Erinnerung, die du in To Do setzt oder änderst, kommt in die Aufgabe zurück.
- Optional: *To-Do-Erinnerung am Fälligkeitstag* gibt deinen Aufgaben ohne eigene Erinnerung eine To-Do-Erinnerung zu dieser Uhrzeit am Fälligkeitstag.
- Die Karte zeigt die Erinnerung in einer eigenen Zeile; eine vergangene wird blasser. Das [Morgen-Briefing](#14-morgen-briefing) listet die Erinnerungen des Tages.

Ein leeres *Zeichen für Erinnerungen* in den Einstellungen schaltet Erinnerungen ab.

## 10. Abhängigkeiten

Eine Aufgabe kann auf eine andere warten. Tasks hält das in zwei Feldern fest: `🆔 a12` an der Aufgabe, auf die andere warten, und `⛔ a12` an der wartenden Aufgabe.

- **Setzen**: Schnellmenü → **Wartet auf …**, dann Nummer oder einen Teil des Titels der anderen Aufgabe tippen. Hat die andere Aufgabe noch keine ID, bekommt sie eine (ihre Nummer in Kleinbuchstaben). *Nicht mehr warten auf …* nimmt es zurück. Der Befehl *Aufgabe wartet auf andere Aufgabe* tut dasselbe im Editor. Der Verlauf bekommt `⛔ wartet auf A12`.
- **Sehen**: Die Karte zeigt *wartet auf A12* oder *blockiert A14* mit Links zu den anderen Aufgaben; erledigte sind gekennzeichnet. Die [Zeitachse](#zeitachse) zeichnet Pfeile.
- **Filtern**: *Abhängigkeit* in der Filterzeile zeigt Aufgaben, die blockiert sind, die andere blockieren oder die nicht blockiert sind.
- **Wochenrückblick**: Aufgaben, auf die du wartest, kommen unter *Warten auf andere*.

## 11. Vorlagen und Checklisten

![Aufgaben aus einer Vorlage anlegen](images/templates.jpg)

Wiederkehrende Arbeit, zum Beispiel ein Monatsabschluss oder ein Onboarding, als Vorlage: eine Notiz im Ordner der Aufgabenvorlagen (Einstellung *Ordner der Aufgabenvorlagen*; halte ihn aus deinen Aufgabenabfragen heraus, zum Beispiel über die globale Abfrage von Tasks). Die Aufgaben schreibst du wie gewohnt, mit **relativen Daten** und **Unteraufgaben**:

```markdown
- [ ] Rechnungslauf vorbereiten 📅 +3d
    - [ ] Stunden prüfen
    - [ ] Stundenzettel exportieren ⏳ +1d
- [ ] Rechnungen verschicken 📅 +1w
```

**Vorlage** in der Ansicht oder der Befehl *Aufgaben aus Vorlage anlegen*: Vorlage, Projekt (vorbelegt, wenn eine Projektnotiz offen ist) und Startdatum wählen. Relative Daten (`+3d` Tage, `+1w` Wochen, `+1m` Monate) zählen ab dem Startdatum. Die Aufgaben landen in der Projektnotiz unter der Überschrift für neue Aufgaben (ohne Projekt: in der heutigen Tagesnotiz), die oberen Aufgaben bekommen die nächsten Nummern des Projekts, und jede Aufgabe bekommt die Verlaufszeile *neu aus Vorlage „…“*.

**Unteraufgaben** sind eine Checkliste: Die Karte der übergeordneten Aufgabe zeigt *☑ 2 von 5 erledigt* mit einem kleinen Fortschrittsbalken. Die Einstellung *Auch Unteraufgaben nummerieren* gibt auch ihnen Nummern; dann sind sie in allen Ansichten eigene Aufgaben.

## 12. Mail zur Aufgabe

Kennzeichne eine Mail in Outlook, und sie kann eine Aufgabe werden: **Mails** in der Ansicht oder der Befehl *Markierte Mails als Aufgaben übernehmen*.

- Ein Dialog listet deine markierten Mails, die noch keine Aufgabe sind. Text, Projekt und Fälligkeit kannst du je Mail ändern; **Ausblenden** bietet eine Mail nie wieder an.
- **n Aufgaben anlegen** legt nummerierte Aufgaben an, mit einem Link zur Mail (`🔗 [Mail](…)`) und der Verlaufszeile `📥 Mail: neu aus Mail „Betreff“ von Absender vom Datum`.
- Optional: *Mails in Outlook als erledigt kennzeichnen* (auch als Einstellung) setzt die Kennzeichnung auf „erledigt“.

Braucht die Anmeldung bei Microsoft mit der Berechtigung **Mail.ReadWrite**. Das [Morgen-Briefing](#14-morgen-briefing) sagt dir, wenn markierte Mails warten.

## 13. Wochenrückblick

![Der Wochenrückblick](images/review.jpg)

Einmal pro Woche, zehn Minuten, und nichts geht verloren: **Rückblick** in der Ansicht oder der Befehl *Wochenrückblick starten*. Beim ersten Mal wählst du die Gruppen, die du durchgehen willst:

| Gruppe | Was hineinkommt |
| --- | --- |
| **Überfällig** | deine Aufgaben nach der Fälligkeit |
| **Ohne Verantwortlichen** | Aufgaben mit unbekannter verantwortlicher Person: Wer macht es? |
| **Warten auf andere** | Aufgaben anderer, überfällig oder seit 14 Tagen ohne Neuigkeit |
| **Liegengeblieben** | deine Aufgaben seit 14 Tagen ohne Verlaufseintrag (Einstellung *Liegengeblieben nach Tagen*) |
| **Ohne Datum** | deine Aufgaben ohne Fälligkeit und Planung, älter als eine Woche |

Dann eine Aufgabe nach der anderen, mit ihrem letzten Verlauf: erledigen, verwerfen, verschieben (*+1 Woche* oder *Fällig am …*), kommentieren, die Person ändern oder **Passt so**, das hält sie 14 Tage aus dem Rückblick heraus (außer sie wird überfällig). *Überspringen* und *Zurück* blättern. Am Ende zeigt eine Zusammenfassung, was du getan hast. Das [Morgen-Briefing](#14-morgen-briefing) erinnert dich, wenn der letzte Rückblick länger als eine Woche her ist.

## 14. Morgen-Briefing

![Das Morgen-Briefing](images/briefing.jpg)

Beginne den Tag mit dem Wichtigen: **Briefing** in der Ansicht oder der Befehl *Morgen-Briefing anzeigen*. Mit der Einstellung *Morgen-Briefing* öffnet es sich beim ersten Start des Tages von selbst.

- eine Begrüßung und die Zahlen: überfällig, heute fällig, bei anderen überfällig,
- deine **Termine heute** (mit verbundenem Kalender),
- die **Erinnerungen** des Tages,
- **Lohnt sich heute**: Der Wochenrückblick ist fällig, markierte Mails warten,
- **Mein Tag öffnen** öffnet den [Kalender bei heute](#tag).

## 15. Pomodoro, Zeiterfassung und Zeitexport

### Pomodoro und Stoppuhr

![Der Timer in der Statusleiste](images/timer.png)

Starte einen **Pomodoro** oder die **Stoppuhr** für eine Aufgabe über das Schnellmenü, den Bearbeiten-Dialog oder die Befehle *Pomodoro für Aufgabe starten* und *Zeiterfassung für Aufgabe starten*. Der Timer läuft in der Statusleiste; ein Klick darauf stoppt und speichert die Zeit, verwirft sie oder öffnet die Aufgabe. Ein fertiger Pomodoro (25 Minuten) schreibt `⏱ 25 min 🍅` in den Verlauf und startet eine Pause (5 Minuten, nach vier Pomodoros 15), mit einem kurzen Ton. Die Stoppuhr schreibt `⏱ … min`, wenn du sie anhältst. Ein laufender Timer übersteht einen Neustart von Obsidian. Der Reiter [Stunden](#stunden) fasst alles zusammen.

### Zeitexport

![Zeitexport](images/timeexport.jpg)

**Monat exportieren** im Reiter Stunden oder der Befehl *Erfasste Zeit eines Monats exportieren* schreibt eine Excel-Datei für Stundenzettel und Rechnungen: eine Zeile je Tag und eine Spalte je Projekt mit Tages- und Monatssummen, alle Einträge und die Stunden je Aufgabe. Monat wählen und auf Wunsch ein Projekt. Die Datei landet in deinem Download-Ordner (Einstellung *Ordner für Exporte*; auf Mobilgeräten ein Ordner im Vault).

## 16. Links zu anderen Tools

Eine Aufgabe kann einen Link zu einem anderen Tool tragen, zum Beispiel zu einem Jira-Ticket oder einem Work Item in Azure DevOps: `🔗 [ERP-482](https://…)`. Füge nur die Adresse in das Feld **Link** des Bearbeiten-Dialogs ein, nutze den Befehl *Link der Aufgabe setzen* oder das Schnellmenü: Die Beschriftung ergänzt sich von selbst für Jira (`ERP-482`), Azure DevOps (`DevOps 4711`) und GitHub (`GitHub #123`). Die Karte zeigt den Link in einer eigenen Zeile.

## 17. Dashboards in deinen Notizen

Die Ansicht ist ein eigener Tab und liegt in keiner Notiz. Willst du dasselbe in einer Notiz, nimm Codeblöcke (Befehle *Dashboard einfügen*, *Zeitachse einfügen*, *Planer einfügen*):

````markdown
```tasks-command-center
```
````

Das Dashboard der Liste: ein Block je Projekt. Jede Zeile im Codeblock wird an jede Abfrage angehängt, zum Beispiel `sort by due` oder `hide backlink`.

````markdown
```tasks-command-center-planner
view: calendar
zoom: week
header: true
```
````

Optionen: `view` (list, calendar, timeline, kanban, matrix, projects, people, heatmap, time), `zoom` für den Kalender (day, week, month, agenda; ohne Zoom der Monat), `header` (true zeigt die Kopfzeile mit ihren Knöpfen und die Reiter, für eine vollständige Dashboard-Notiz), `mine`, `done`, `project`, `days` (7, 14, 30 für die Agenda), `columns` (status, priority) und `lanes` (none, project, person) für das Kanban-Board, `weeks` (4, 6, 8, 12) für den Reiter Personen. Die früheren Werte `view: today` und `view: agenda` funktionieren weiter.

````markdown
```tasks-command-center-timeline
zoom: month
group: person
mine: true
```
````

Optionen: `zoom` (week, month, quarter), `group` (project, person), `mine`, `done`, `undated` (true oder false) und `project` (ein oder mehrere Tags, durch Komma getrennt).

## 18. Excel für Team und Kunde

Eine `.xlsx` je Projekt, für alle, die nicht mit Obsidian arbeiten. Leg sie in einen Ordner, den OneDrive oder SharePoint mit deinem Team teilt, und alle arbeiten in derselben Datei. Nur auf dem Desktop.

### Einrichten

![Excel-Einstellungen](images/settings-excel.jpg)

*Einstellungen → Excel*, die Zeile des Projekts: den Pfad der Datei eintragen, auf Wunsch über den Bild-Knopf ein Logo wählen. Der Hochlade-Knopf schreibt die Datei sofort; den ersten Export startest immer du.

**Vorlage**: *Einstellungen → Excel → Excel-Vorlage → Vorlage speichern* (oder der Befehl *Excel: leere Vorlage speichern*) legt eine leere Datei im Format des Plugins in deinen Ordner für Exporte. Zeig sie deinem Team oder lass sie ausfüllen: Trägst du sie bei einem Projekt als Datei ein, werden die Zeilen zu Aufgaben. Du kannst sie auch herunterladen: [Deutsch](https://github.com/eszeem/tasks-command-center/raw/main/docs/excel/tasks-command-center-vorlage.xlsx), [Englisch](https://github.com/eszeem/tasks-command-center/raw/main/docs/excel/tasks-command-center-template.xlsx).

### Die Arbeitsmappe

![Das Blatt Aufgaben der Arbeitsmappe](images/excel.jpg)

| Blatt | Inhalt |
| --- | --- |
| Übersicht | Logo, sechs Kennzahlen (offen, überfällig, in 7 Tagen fällig, in Bearbeitung, in 30 Tagen erledigt, Durchschnittsalter) und sechs Diagramme: Status, offen je Person, neu und erledigt je Woche, offen im Zeitverlauf, Priorität, Alter |
| Aufgaben | Eine Excel-Tabelle aller Aufgaben des Projekts: dunkelblaue Überschriften für die Spalten, die dein Team ändern darf, graue für die, die automatisch gefüllt werden; der Status als farbiges Feld, hohe Priorität und überfällige Daten in Rot, geschlossene Zeilen grau; Auswahllisten für Status und Priorität, Filter, fixierte Kopfzeile und leere Zeilen für neue Punkte |
| Kennzahlen | Die Formeln hinter den Diagrammen, live in Excel |
| Info | Wie man mit der Datei arbeitet |

Steht eine Aufgabe zweimal in deinem Vault, etwa in der Kopie einer Notiz aus einem Synchronisationskonflikt, kommt sie nur einmal in die Datei, und ein Hinweis nennt sie. Fehlt einer älteren Kopie der Datei eine Spalte, gilt sie nicht als geleert; an deinen Aufgaben wird dadurch nichts entfernt.

### Die Spalten

| Spalte | Team darf ändern | Inhalt |
| --- | --- | --- |
| Nr. | – | die Nummer der Aufgabe |
| Aufgabe | ✓ | der Titel |
| Verantwortlich | ✓ | die verantwortliche Person (bei einer verantwortlichen Person genau eine) |
| Zuarbeit | ✓ | die Personen nach 👥, durch Komma getrennt |
| Status | ✓ | Offen, In Bearbeitung, Erledigt, Verworfen |
| Priorität | ✓ | Auswahlliste |
| Fällig | ✓ | die Fälligkeit |
| Bis (Freitext) | ✓ | die ungefähre Frist |
| Checkliste | – | Fortschritt der Unteraufgaben, zum Beispiel 2/5 |
| Link | ✓ | der Link zu einem anderen Tool |
| Wartet auf | – | die Aufgaben, auf die diese wartet |
| Blockiert | – | die Aufgaben, die auf diese warten |
| Termin, Outlook | ✓ | optional, siehe unten |
| Angelegt | – | das Anlagedatum |
| Zuletzt aktualisiert | – | das Datum der letzten Änderung oder des letzten Verlaufseintrags, ohne dessen Inhalt |
| Erledigt am | – | Erledigt- oder Verworfen-Datum |
| Quelle | – | die Notiz, in der die Aufgabe steht |
| Letzter Stand | – | optional (Einstellung, standardmäßig aus): der neueste Verlaufseintrag; die Leser sähen deine Kommentare |
| Rückmeldung | ✓ | eine Anmerkung des Teams, kommt als Verlaufszeile zurück |
| ID | – | der Schlüssel der Zeile (ausgeblendet) |

Neue Zeilen (ohne Nummer) werden Aufgaben.

### Wie Änderungen zurückkommen

Das Plugin prüft die Datei alle zwei Minuten und beim Start von Obsidian.

- Mit **Änderungen aus Excel und Lists automatisch übernehmen** geht jede Änderung direkt in deine Notizen, jeweils mit einer Verlaufszeile `📊 Excel (Name): …` und der Zeit, zu der die Datei gespeichert wurde. Der Name ist die Person, die die Datei zuletzt gespeichert hat (aus den Dateieigenschaften). Wurde eine Aufgabe auch in deinen Notizen geändert, gilt Excel.
- Ohne diese Einstellung bittet dich ein Hinweis um Prüfung: Ein Dialog listet jede Änderung, Konflikte sind mit ⚠ markiert, und nur was du abhakst, wird übernommen.
- Eine Rückmeldung wird zur Verlaufszeile `📊 Excel (Name): Rückmeldung „…“`. Eine neue Zeile wird eine nummerierte Aufgabe in der Projektnotiz, unter der Überschrift für neue Aufgaben. Namen werden Personennotizen über Dateiname, Alias oder einen eindeutigen Vornamen im Projekt zugeordnet; unbekannte Namen stehen als `[Name]` da, eine Zeile ohne Verantwortliche bekommt den Platzhalter für Unbekannte.
- Danach wird die Datei neu geschrieben. Gelesen werden nur die Spalten oben; Layout-Änderungen und weitere Blätter bleiben nicht erhalten.

### Outlook-Termine aus Excel

Mit den Spalten *Termin* und *Outlook* (Einstellung; braucht die [Anmeldung bei Microsoft](#20-microsoft-to-do)) können Leser der Datei einen Termin wünschen: „Ja“ in *Outlook* legt einen Termin in deinem Kalender an, zur Zeit in *Termin*, zum Beispiel `15.12.2026 10:00` oder `15.12.2026 10:00-11:00`. Ohne Uhrzeit ist der Termin ganztägig und als frei markiert; ein leerer *Termin* nimmt die Fälligkeit. Die Spalte zeigt danach „angelegt“, und eine neue Zeit in *Termin* verschiebt den Termin. Verantwortliche werden nur mit der Einstellung *Verantwortliche zu diesen Terminen einladen* eingeladen.

### Schutz

Einstellung *Schützen, was das Team nicht ändern soll* (standardmäßig an): Die oben mit „–“ markierten Spalten und die Blätter Übersicht, Kennzahlen und Info sind mit einem Blattschutz ohne Passwort gesperrt. Alles, was das Team ändern darf, bleibt offen, auch die leeren Zeilen unter der Tabelle für neue Einträge; die Filter der Tabelle funktionieren weiter.

### Sicherheit

- Das Plugin überschreibt nie eine Datei, die es nicht selbst angelegt hat.
- Solange Excel auf demselben Rechner die Datei geöffnet hat (Excel legt dann eine versteckte Datei `~$Name.xlsx` daneben), schreibt das Plugin nicht: Excel würde später seine ältere Kopie darüber speichern. Änderungen werden trotzdem übernommen, gemerkt, und die Datei wird geschrieben, sobald Excel sie schließt. Wer in Excel online oder auf anderen Rechnern arbeitet, blockiert nichts.
- Dateien werden atomar geschrieben: erst eine temporäre Datei, dann ein Umbenennen.
- Mit **Datei automatisch aktualisieren** wird die Datei neu geschrieben, sobald sich Aufgaben des Projekts ändern, aber nur, wenn seit dem letzten Export niemand die Datei geändert hat.

## 19. Microsoft Lists

Eine Alternative zu Excel für Teams, die in Microsoft Teams oder SharePoint arbeiten: eine Liste je Projekt, **Eintrag für Eintrag** in beide Richtungen abgeglichen. Es gibt keine Datei, die neu geschrieben werden muss; nichts wartet also auf eine Datei, die irgendwo offen ist, und SharePoint führt je Eintrag einen Versionsverlauf.

**Einrichten**: *Einstellungen → Microsoft Lists*, die Zeile des Projekts: die Adresse der SharePoint-Site (zum Beispiel `https://contoso.sharepoint.com/sites/Projekte`) und der Name der Liste. Der Listen-Knopf legt die Liste mit ihren Spalten an (Aufgabe, Nr., Verantwortlich, Zuarbeit, Status, Priorität, Fällig, Bis, Link, Wartet auf, Rückmeldung, Angelegt, Quelle, ID). Braucht die Anmeldung bei Microsoft (siehe [To Do](#20-microsoft-to-do)) mit den Berechtigungen **Sites.ReadWrite.All** und, zum Anlegen von Listen, **Sites.Manage.All**.

**So wird abgeglichen** (alle paar Minuten, Einstellung; Befehl *Microsoft Lists: jetzt abgleichen*):

- Änderungen in der Liste (Status, Verantwortlich, Zuarbeit, Priorität, Fälligkeit, Frist, Link, Titel, Rückmeldung) kommen mit einer Verlaufszeile `📋 Lists (Name): …` in deine Notizen, wobei der Name die Person ist, die den Eintrag geändert hat; automatisch oder nach deiner Prüfung (derselbe Schalter wie bei Excel). Wurde eine Aufgabe an beiden Stellen geändert, gilt die Liste.
- Neue Einträge des Teams werden nummerierte Aufgaben in der Projektnotiz; der Eintrag bekommt seine Nummer zurück. Dafür braucht das Projekt ein Nummernkürzel; die Nummer wird vor allem anderen gespeichert, so wird aus einem Eintrag nie zwei Aufgaben.
- Änderungen in deinen Notizen gehen in die Liste. *Wartet auf* füllt nur das Plugin. Abgeglichen werden nur nummerierte Aufgaben, ihre Block-ID ist der Schlüssel. Ein Eintrag, den das Team löscht, wird nicht neu angelegt; Aufgaben, die das Projekt verlassen, verschwinden aus der Liste, nie mehr als ein Drittel auf einmal.
- Die Liste muss von Tasks Command Center angelegt sein (Spalte TccId); andere Listen bleiben unberührt. Lists arbeitet im Microsoft 365 deiner eigenen Anmeldung; eine Liste im Mandanten einer anderen Firma braucht eine Anmeldung dort.

## 20. Microsoft To Do

Deine eigenen offenen Aufgaben erscheinen in Microsoft To Do, eine Liste je Projekt. Erledigt, Fälligkeit, Stern und Erinnerung kommen in deine Notizen zurück (`☑️ To Do (Sam): erledigt`); der Titel bleibt deiner. Text, den du in To Do unter die Zeile *In Obsidian öffnen* schreibst, bleibt erhalten.

### Die Anmeldung bei Microsoft einrichten

![Der Einrichtungsassistent für Microsoft](images/settings-todo.jpg)

Microsoft verlangt einmalig eine App-Registrierung in deiner Organisation, etwa fünf Minuten. Die Seite **Einstellungen → Microsoft To Do und Outlook** beginnt mit einem Assistenten; seine Knöpfe öffnen die richtige Seite in Microsoft Entra und kopieren, was du brauchst:

1. **Neue Registrierung** öffnet die Registrierung im [Entra Admin Center](https://entra.microsoft.com); **Name kopieren** kopiert *Tasks Command Center*. Kontotyp: nur deine Organisation (Arbeitskonto) oder persönliche Microsoft-Konten; keine Umleitungs-URI.
2. Die **Anwendungs-ID (Client)** und die **Verzeichnis-ID (Mandant)** aus der Übersicht in die beiden Felder unter dem Assistenten kopieren. Ab dann öffnen **App öffnen** und die anderen Knöpfe direkt deine App.
3. **Authentifizierung öffnen** → **Öffentliche Clientflows zulassen** einschalten und speichern.
4. **API-Berechtigungen öffnen** → *Berechtigung hinzufügen* → *Microsoft Graph* → *Delegiert*. **Rechte kopieren** kopiert alle: **Tasks.ReadWrite** (To Do), **Calendars.ReadWrite** (Kalender und Outlook-Termine), **Mail.ReadWrite** (Mail zur Aufgabe, Nachfassen und Berichtsentwürfe), **Sites.ReadWrite.All** und **Sites.Manage.All** (Microsoft Lists). Die nötigen hinzufügen, dann *Administratorzustimmung erteilen*, wenn deine Organisation sie verlangt.
5. **Anmelden**: Das Plugin kopiert den Code und öffnet die Seite von Microsoft; Code einfügen und bestätigen. Mit Administratorzustimmung gelten später ergänzte Rechte ohne neue Anmeldung; zeigt **Rechte prüfen** noch ✗, **Neu anmelden**.
6. **Rechte prüfen** zeigt je Funktion, ob sie bereit ist (✓) oder welches Recht fehlt (✗).

Danach für jedes Projekt eine To-Do-Liste wählen.

### So funktioniert der Abgleich

- **Vor dem ersten echten Abgleich** bleibt **Trockenlauf** an: *To Do: jetzt abgleichen* zeigt den Plan, ohne etwas zu ändern. Vorhandene To-Do-Einträge, deren Titel mit der Aufgabennummer beginnt, werden verknüpft statt doppelt angelegt. **Aufgaben angelegt ab** beschränkt den ersten Abgleich auf neuere Aufgaben; ältere schickst du einzeln mit *Aufgabe nach To Do schicken*.
- **Was abgeglichen wird**: deine eigenen Aufgaben; mit einer verantwortlichen Person auch die, bei denen du zuarbeitest (ihre Notiz in To Do nennt die Zuarbeit). **In To Do übernehmen** im Schnellmenü nimmt jede nummerierte Aufgabe dazu, auch eine von anderen, die du verfolgen willst; sie bleibt dann im Abgleich.
- Der Abgleich läuft alle paar Minuten (Einstellung) und nach Änderungen in deinen Notizen, in beide Richtungen: Der Vault führt, und was du in To Do änderst (erledigt, Fälligkeit, Stern, Erinnerung), kommt mit einer Verlaufszeile `☑️ To Do` zurück.
- **Sicherheit**: Gehört eine Aufgabe nicht mehr dir oder verschwindet sie aus dem Vault, wird ihr To-Do-Eintrag abgeschlossen. Würden **mehr als drei** Einträge auf einmal abgeschlossen, etwa nach einer geänderten Einstellung, fragt das Plugin vorher. *Abbrechen* lässt sie in To Do offen und gleicht sie nicht mehr ab; sobald die Aufgaben wieder zu dir gehören, werden sie neu verknüpft, und To Do folgt dem Vault.

Die Anmeldung liegt im geschützten Speicher von Obsidian auf deinem Gerät, nicht im Vault, und der Abgleich läuft nur auf Geräten, auf denen du angemeldet bist.

## 21. Outlook und Google Kalender

### Outlook

![Der Dialog für einen Outlook-Termin](images/outlook.jpg)

Rechtsklick auf eine Aufgabe → **Als Outlook-Termin anlegen …**: Betreff, Datum, ganztägig oder Uhrzeit und Dauer, Erinnerung, Teams-Besprechung, Teilnehmer (die verantwortliche Person und die Zuarbeit mit der Mailadresse aus ihrer Personennotiz, dazu weitere Adressen; niemand ist vorab angehakt, weil Outlook die Einladungen sofort verschickt) und ein Text mit der Aufgabe und ihrem Verlauf. Mit Teilnehmern lässt der Text deinen Verlauf und den Link in deinen Vault weg (du kannst ihn weiter ändern), und Outlook verschickt die Einladungen sofort. Zeitblöcke im eigenen Kalender tragen den Link zurück zur Aufgabe, aber nicht deinen Verlauf. Der Verlauf bekommt eine Zeile `📆 Outlook: Termin am … angelegt, Einladung an …`. Braucht die Anmeldung bei Microsoft und die Berechtigung *Calendars.ReadWrite*, die auch deine Termine in [Mein Tag](#mein-tag) bringt. Leser der Excel-Datei können ebenfalls Termine wünschen, siehe [Excel](#outlook-termine-aus-excel).

### Google Kalender

Rechtsklick auf eine Aufgabe → **Als Google-Termin anlegen …**: derselbe Dialog, mit Google Meet statt einer Teams-Besprechung. Verlaufszeile `📆 Google: …`. Bist du angemeldet, stehen auch deine Google-Termine im Kalender, und Zeitblöcke gehen zu Google, wenn Outlook nicht verbunden ist.

**Einrichten (einmalig, etwa fünf Minuten, Desktop)**: Die Seite **Einstellungen → Google Kalender** beginnt mit einem Assistenten, dessen Knöpfe jede Seite der Google Cloud Console öffnen.

![Der Einrichtungsassistent für Google](images/settings-google.jpg)

1. **Projekt anlegen**, zum Beispiel *Tasks Command Center* (**Name kopieren**).
2. **Calendar API öffnen** und in diesem Projekt die **Google Calendar API** aktivieren.
3. **Branding öffnen** (Google Auth Platform): App-Name, Support-Mail und Entwicklerkontakt.
4. **Zielgruppe öffnen**: Nutzertyp *Intern* (Google Workspace) oder *Extern*. Solange die App auf *Test* steht, dich als Testnutzer eintragen; Google beendet die Anmeldung dann nach sieben Tagen. Zum Veröffentlichen (*In Produktion*) verlangt Google vorher Startseite und Datenschutzerklärung auf der Seite Branding; bei der Anmeldung warnt Google dann vor einer nicht überprüften App: über *Erweitert* fortfahren.
5. **Client anlegen** vom Typ **Desktop-App** und Client-ID und Clientschlüssel gleich kopieren: Google zeigt den Schlüssel nur einmal (oder die JSON-Datei herunterladen).
6. Beides in die Felder unter dem Assistenten eintragen und **Anmelden** klicken: Dein Browser öffnet sich, du bestätigst, und Google schickt die Antwort an eine kurzlebige Adresse auf deinem eigenen Rechner. Solange das Plugin wartet, sagt ein Hinweis das und bietet *Abbrechen*. Dann den Kalender wählen. Google Meet geht ohne weitere Einrichtung.

Anmeldung und Clientschlüssel liegen im geschützten Speicher von Obsidian auf deinem Gerät, nicht im Vault.

## 22. Statusbericht

![Statusbericht](images/report.jpg)

Der Knopf **Bericht** in der Ansicht oder der Befehl *Statusbericht*: ein Projekt (oder alle) und eine Woche wählen. Der Bericht listet, was **erledigt** wurde, was **neu** ist, was **überfällig** ist, was **in Bearbeitung** ist und was **nächste Woche fällig** wird, jede Aufgabe mit Nummer, verantwortlicher Person und Datum. Eine Vorschau zeigt ihn, bevor du ihn erstellst:

- **Kopieren** legt ihn als formatierten Text in die Zwischenablage, fertig für eine Mail, einen Teams-Chat oder ein Dokument.
- **Als Notiz** speichert ihn im Ordner für Statusberichte.
- **Als Outlook-Entwurf** legt einen Entwurf in deinem Outlook an (Berechtigung *Mail.ReadWrite*); verschickt wird nichts.

## 23. Einstellungen

![Die Einstellungen als Seiten](images/settings-pages.jpg)

Unter der Startseite sind die Einstellungen in Seiten gegliedert. **Personen und Projekte** enthält die Gruppen Personen und Verantwortliche sowie Projekte. **Ansicht und Karten** enthält Dashboard und Darstellung. **Verlauf** und **Planen, Erinnern und Rückblick** sind eigene Seiten. **Zeit, Erfassung und Exporte** enthält Zeiterfassung und Schnellerfassung sowie Exporte und Berichte. Unter **Integrationen** sagt die Liste **In dieser Reihenfolge einrichten**, was du zuerst verbindest und was jeder Schritt bringt; danach hat jedes Werkzeug eine Seite mit seinem Status: **Microsoft To Do und Outlook**, **Excel**, **Microsoft Lists** und **Google Kalender**. Microsoft und Google beginnen mit einem Assistenten Schritt für Schritt mit Knöpfen. Die Suche der Obsidian-Einstellungen findet weiterhin jede Einstellung in den Seiten.

Deine Einstellungen liegen in `data.json` im Ordner des Plugins. Das Plugin schreibt sie über eine temporäre Datei, die `data.json` in einem Schritt ersetzt, nie als leere Datei, und legt eine Kopie an, `data.backup.json`. Leert oder beschädigt etwas außerhalb des Plugins `data.json`, während Obsidian läuft, etwa ein Cloud-Abgleich, schreibt das Plugin seine Einstellungen sofort zurück und sagt dir Bescheid; beim nächsten Start nähme es die Kopie.

<a id="nummern"></a>
**Nummern**: Aufgaben aus der Schnellerfassung, aus Vorlagen, aus Mails oder aus Excel bekommen die nächste Nummer ihres Projekts. Das Kürzel kommt aus einer Zeile der Projektnotiz wie ``Kürzel für Nummern: `A` `` (Einstellung *Kennzeichen des Nummernkürzels*). Das Plugin sieht sich alle Nummern im Vault an und, wenn du eine festlegst, eine Zähler-Notiz mit Zeilen wie `A 12`.

| Bereich | Einstellung | Was sie tut |
| --- | --- | --- |
| — | Sprache | Sprache der Oberfläche und der Verlaufszeilen. |
| — | Verbindung zu Tasks | Zeigt, ob die Anbindung funktioniert, mit dem Ergebnis des Selbsttests; *Jetzt prüfen* testet erneut. |
| Personen und Verantwortliche | Verantwortliche | *Mehrere Verantwortliche* oder *Eine verantwortliche Person, andere arbeiten zu*, siehe [Verantwortlich und Zuarbeit](#6-verantwortlich-und-zuarbeit). |
| | Zeichen für Verantwortliche | Zeichen vor der verantwortlichen Person, Standard 👤. Leer schaltet Verantwortliche ab. |
| | Zeichen für Zuarbeit | Standard 👥. |
| | Deine Personennotiz | Deine eigene Personennotiz; solche Aufgaben zählen als deine. |
| | Wörter für alle | Wörter für das ganze Team, zum Beispiel *alle*; solche Aufgaben zählen auch als deine. |
| | Platzhalter für unbekannte Verantwortliche | Wird gesetzt, wenn die letzte Person entfernt wird. Standard `[unklar]`. |
| | Zusatz für vermutete Verantwortliche | Zum Beispiel *(vermutet)* hinter einem Namen. |
| | Zeichen für externe Links | Zeichen vor einem Link zu einem anderen Tool, Standard 🔗. Leer schaltet Links ab. |
| | Zeichen für Erinnerungen | Standard 🔔. Leer schaltet Erinnerungen ab. |
| | Ordner für Personen | Personennotizen, die ＋ anbietet. Leer: alle Notizen mit `type: person`. |
| Projekte | Präfix der Projekt-Tags | Zum Beispiel `#project/`. |
| | Ordner für Projekte | Nur Notizen in diesem Ordner sind Projekte; Unterordner werden die Bereiche. |
| | Eigenschaft und Wert für Projekte | Woran eine Projektnotiz erkannt wird, Standard `type: project`. |
| | Eigenschaft für den Status, Status für abgeschlossen | Projekte mit einem dieser Werte fallen weg. |
| | Eigenschaft mit dem Tag, Kennzeichen der Tag-Zeile | Wo eine Projektnotiz ihr Tag nennt. |
| Dashboard | Verwendung | Wie du ein Dashboard einfügst. |
| | Nach meinen und fremden Aufgaben trennen | Zwei Blöcke je Projekt. |
| | Reihenfolge der Bereiche und der Projekte | Durch Komma getrennt; der Rest folgt alphabetisch. |
| | Sortierung, Absteigend | Standardsortierung der Ansicht und von Dashboard-Blöcken ohne eigene Sortierzeile. |
| Verlauf | Änderungen protokollieren | Schreibt `✏️ Vault`-Zeilen für Änderungen per Klick oder im Dialog. |
| | Nach dem Ergebnis fragen | Das Ergebnisfenster beim Erledigen. |
| | Kennung protokollierter Änderungen | Standard `✏️ Vault`. |
| | Zusammenfassen in Minuten | Standard 2. |
| | Namen im Verlauf | Wer geändert hat, in jeder Verlaufszeile (standardmäßig an). |
| | Dein Name im Verlauf | Leer: der Vorname deiner Personennotiz. |
| | Datumsformat, kurzes Datumsformat, Uhrzeitformat | Moment.js-Formate für den Verlauf. |
| | Wort für ungefähre Fristen | Zum Beispiel *bis* in `*(bis Ende Mai)*`. |
| Darstellung | Kartenansicht | Jeder Teil einer Aufgabe auf eigener Zeile, Knöpfe oben rechts. |
| | Reiter der Ansicht | Reihenfolge der Reiter (↑ ↓), jeden anzeigen oder ausblenden, eine eigene Farbe. |
| | Knöpfe im Kopf | Reihenfolge der Knöpfe oben in der Ansicht (↑ ↓) und welche du siehst. |
| | Teile der Karte | Je Teil der Karte: anzeigen oder ausblenden, links ein Icon oder ein Wort, eine eigene Farbe (✕: die Farbe des Designs). |
| | Status-Darstellung | In Bearbeitung als halb gefülltes Kästchen, Verworfen grau und durchgestrichen. |
| | Projekt-Tags ausblenden | In angezeigten Aufgaben. |
| | Anzahl als Plakette | Die Zahl der Aufgaben oben rechts an einem Block. |
| Planen, Erinnern und Rückblick | Tag beginnt um, Tag endet um | Stunden des Kalenders in Tag und Woche; Standard 7 bis 19 Uhr. |
| | Länge eines Zeitblocks | Minuten des Termins, wenn du eine Aufgabe auf eine Uhrzeit ziehst; Standard 30. |
| | Dringend innerhalb von Tagen | Matrix; Standard 2. |
| | Mittlere Priorität gilt als wichtig | Matrix; standardmäßig aus. |
| | Kapazität pro Tag | Heatmap: ab so vielen fälligen Aufgaben ist ein Tag überlastet; Standard 5. |
| | Wochen im Reiter Personen | Standard 6. |
| | Liegengeblieben nach Tagen | Wochenrückblick; Standard 14. |
| | Morgen-Briefing | Beim ersten Start des Tages zeigen. |
| | In Obsidian benachrichtigen | Hinweis und Mitteilung des Systems für Erinnerungen. |
| | To-Do-Erinnerung am Fälligkeitstag | Eine Uhrzeit (HH:mm) für To-Do-Erinnerungen von Aufgaben ohne eigene Erinnerung. |
| | Ordner der Aufgabenvorlagen | Wo deine Vorlagen liegen. |
| | Auch Unteraufgaben nummerieren | Aus: Unteraufgaben einer Vorlage sind eine Checkliste. |
| | Übernommene Mails als erledigt kennzeichnen | Die Kennzeichnung in Outlook wird „erledigt“. |
| | Verlaufsbezeichnung für Mails | Standard `📥 Mail`. |
| Zeiterfassung und Schnellerfassung | Pomodoro-Länge, kurze Pause, lange Pause, Pomodoros bis zur langen Pause | 25, 5, 15 Minuten, lange Pause nach 4. |
| | Ton | Ein Klang am Ende einer Phase. |
| | Nummernkürzel ohne Projekt | Für Aufgaben, die in die Tagesnotiz erfasst werden. |
| Excel | Logo | Standardlogo des Blatts Übersicht. |
| | Excel-Vorlage | Legt eine leere Datei im Format des Plugins in den Ordner für Exporte. |
| | Spalte „Letzter Stand“ | Der neueste Verlaufseintrag je Aufgabe. Prüfe, ob die Leser deine Kommentare sehen dürfen. |
| | Datei automatisch aktualisieren | Die Datei nach Änderungen an Aufgaben neu schreiben. |
| | Änderungen aus Excel und Lists automatisch übernehmen | Ohne Prüfung. |
| | Spalten „Termin“ und „Outlook“ | Termine aus Excel. |
| | Verantwortliche zu diesen Terminen einladen | Outlook verschickt die Einladungen sofort. |
| | Kennung von Änderungen aus Excel | Standard `📊 Excel`. |
| | Überschrift für neue Aufgaben | Wohin neue Zeilen in der Projektnotiz kommen. |
| | Kennzeichen des Nummernkürzels, Datei mit dem Nummernzähler | Siehe *Nummern* oben. |
| | Schützen, was das Team nicht ändern soll | Blattschutz ohne Passwort; standardmäßig an. |
| | Eine Zeile je Projekt | Pfad, Logo, jetzt schreiben, jetzt übernehmen. |
| Integrationen | In dieser Reihenfolge einrichten | Welches Werkzeug du zuerst verbindest und was jedes bringt. |
| Microsoft To Do | Schritt für Schritt einrichten | Der Assistent oben: Knöpfe zu Entra, Rechte zum Kopieren, Anmeldung, Prüfung der Rechte. |
| | Anwendungs-ID (Client-ID), Mandant | Aus deiner App-Registrierung. |
| | Konto | An- oder Abmelden auf diesem Gerät. |
| | Trockenlauf | Nur den Plan zeigen. |
| | Aufgaben angelegt ab | Startdatum für den ersten Abgleich. |
| | To Do prüfen alle … Minuten | Standard 5. |
| | Kennung von Änderungen aus To Do | Standard `☑️ To Do`. |
| | Eine Zeile je Projekt | Die To-Do-Liste des Projekts. |
| Google Kalender | Schritt für Schritt einrichten, Client-ID, Clientschlüssel | Der Assistent mit Knöpfen zur Google Cloud Console; Client-ID und Schlüssel deines OAuth-Clients (Desktop-App). |
| | Konto, Kalender | An- oder Abmelden; der Kalender für neue Termine. |
| | Kennung von Google-Terminen | Standard `📆 Google`. |
| Microsoft Lists | Listen alle … Minuten abgleichen | Standard 5. |
| | Kennung von Änderungen aus Lists | Standard `📋 Lists`. |
| | Eine Zeile je Projekt | Site, Name der Liste, Liste anlegen, jetzt abgleichen. |
| Exporte und Berichte | Ordner für Exporte | Standard: Downloads. |
| | Ordner für Statusberichte | Ein Ordner im Vault für Berichte als Notiz. |

## 24. Befehle

| Befehl | |
| --- | --- |
| Tasks Command Center öffnen | die Ansicht |
| Mein Tag öffnen | der Kalender bei heute |
| Aufgabe per Nummer öffnen | Sprung zu K139 |
| Aufgabe schnell erfassen | eine neue Aufgabe in einer Zeile |
| Statusbericht | Bericht eines Projekts und einer Woche |
| Markierte Mails als Aufgaben übernehmen | Mail zur Aufgabe |
| Aufgaben aus Vorlage anlegen | Vorlagen |
| Wochenrückblick starten | der Rückblick |
| Morgen-Briefing anzeigen | das Briefing |
| Erfasste Zeit eines Monats exportieren | Excel-Datei der Stunden |
| Anbindung an Tasks prüfen | der Selbsttest |
| Dashboard / Zeitachse / Planer einfügen | ein Codeblock an der Cursorposition |
| Projekt der Aufgabe wechseln | im Editor, auf einer Aufgabenzeile |
| Kommentar zur Aufgabe hinzufügen | im Editor |
| Link der Aufgabe setzen | im Editor |
| Erinnerung für die Aufgabe setzen | im Editor |
| Aufgabe wartet auf andere Aufgabe | im Editor |
| Aufgabe als Outlook-Termin anlegen / Aufgabe als Google-Termin anlegen | im Editor |
| Pomodoro für Aufgabe starten / Zeiterfassung für Aufgabe starten | im Editor |
| Timer stoppen und Zeit speichern | während ein Timer läuft |
| Aufgabe nach To Do schicken / To Do: jetzt abgleichen | Microsoft To Do |
| Excel: Projektdatei schreiben / Änderungen aus der Projektdatei übernehmen / alle Projektdateien prüfen / leere Vorlage speichern | Excel |
| Microsoft Lists: jetzt abgleichen | Lists |

## 25. Datenschutz und Netzwerk

Keine Telemetrie, kein Konto, kein Server des Autors. Das Netz wird nur für das genutzt, was du selbst einrichtest:

- **Microsoft Graph** (graph.microsoft.com), sobald du dich bei Microsoft anmeldest: To Do, dein Kalender und Outlook-Termine, markierte Mails, Entwürfe, Microsoft Lists.
- **Google Kalender** (googleapis.com), sobald du dich bei Google anmeldest.
- **GitHub** (raw.githubusercontent.com): Die Startseite der Einstellungen lädt beim Öffnen ihre Highlight-Bilder aus dem Repository des Plugins.

Anmeldungen und der Google-Clientschlüssel liegen im geschützten Speicher von Obsidian auf deinem Gerät, nie in deinem Vault. Die Zugriffsschlüssel gehen nur an Microsoft Graph und die Google Calendar API. Excel-Dateien und Exporte entstehen nur dort, wo du es festlegst. Alles andere bleibt in deinem Vault.

**Text von anderen** (Zellen der Excel-Datei, Einträge in Microsoft Lists, Betreff und Absender von Mails, in To Do geänderte Titel, der Name dessen, der eine Datei gespeichert hat) landet als reiner Text in deinen Notizen: Markdown-Zeichen werden maskiert, Zeilenumbrüche zu Leerzeichen. So kann daraus kein Inline-Code (etwa Dataviews `$=`), keine Einbettung, kein Link, kein Tag, kein HTML und kein Templater-Befehl werden. Links aus Excel und Lists werden nur als `http` oder `https` übernommen; ein Link anderswohin kann sich nicht als DevOps- oder Jira-Eintrag ausgeben. Eine Datei von außen liest das Plugin nur in Grenzen (Größe, Zahl der Teile, geschlossene Tags), höchstens 50 neue Zeilen je Durchgang werden Aufgaben, und eine Zeile ändert nur eine Aufgabe ihres eigenen Projekts. Einladungen enthalten nie deinen Verlauf oder den Link in deinen Vault.

## 26. Fragen und Antworten

**Die Einstellungen melden, dass die Anbindung an Tasks fehlgeschlagen ist.** Tasks bietet keinen offiziellen Weg, gerenderten Aufgaben Bedienelemente hinzuzufügen; deshalb hängt sich Tasks Command Center in die Darstellung ein. Nach jedem Start von Tasks prüft das Plugin das selbst und meldet nach einem Update, ob alles weiter funktioniert (*Einstellungen → Verbindung zu Tasks → Jetzt prüfen*). Die Ansichten funktionieren in jedem Fall weiter. Bitte [melde es](https://github.com/eszeem/tasks-command-center/issues/new?template=bug.yml).

**Eine verantwortliche Person oder mehrere?** Eine verantwortliche Person macht klar, wer zuständig ist, und hält *Meine Aufgaben* kurz; wer zuarbeitet, sieht die Aufgabe trotzdem im Filter und in To Do. Mehrere Verantwortliche passen zu Teams, die Verantwortung teilen. Du kannst jederzeit umschalten; bestehende Zeilen werden erst umgeschrieben, wenn du sie änderst.

**Excel oder Microsoft Lists?** Excel passt zu Kunden und Teams außerhalb deiner Organisation: Die Datei reist mit OneDrive oder SharePoint, auf ihrer Seite braucht es keine App-Registrierung, und sie hat die Diagramme. Lists passt zu Teams in deinem eigenen Microsoft 365: Eintrag für Eintrag, Versionsverlauf, die Apps Lists und Teams, kein Warten auf offene Dateien.

**Warum zeigt eine Verlaufszeile aus Excel nur einen Namen, obwohl mehrere die Datei geändert haben?** Excel speichert nur die Person, die die Datei zuletzt gespeichert hat. Microsoft Lists kennt den Bearbeiter jedes Eintrags.

**Warum kann mein Team in manche Excel-Spalten nichts eintragen?** Sie werden berechnet oder vom Plugin verwaltet (Nr., Checkliste, Wartet auf, Blockiert, Angelegt, Zuletzt aktualisiert, Erledigt am, Quelle, ID). Schalte *Schützen, was das Team nicht ändern soll* aus, wenn sie offen sein sollen.

**Ein Hinweis sagt, die Excel-Datei ist in Excel geöffnet.** Excel auf diesem Rechner hat die Datei offen. Schließ sie dort, dann schreibt das Plugin sie. Änderungen darin werden trotzdem übernommen.

**To Do fragt, ob es mehrere Einträge abschließen soll.** Mehr als drei deiner Aufgaben haben den Abgleich auf einmal verlassen, meist nach einer geänderten Einstellung (zum Beispiel der Art der Verantwortlichen oder deiner Personennotiz). Prüf die Namen in der Frage: *Abschließen*, wenn das stimmt, *Abbrechen*, wenn nicht; verloren geht in beiden Fällen nichts.

**Die Anmeldung bei Microsoft schlägt fehl.** Prüf die App-Registrierung: *Öffentliche Clientflows zulassen* an, die Berechtigungen delegiert (nicht Anwendung), die Mandanten-ID richtig, Administratorzustimmung erteilt, falls verlangt.

**Ein Hinweis sagt, die Einstellungsdatei konnte nicht gelesen werden.** Obsidian neu starten. Bis dahin wird nichts gespeichert, damit deine Einstellungen nicht überschrieben werden.

**Funktioniert es auf dem Handy?** Die Ansicht, die Filter, Ansichten, das Auswählen, die Karten, der Verlauf, die Schnellerfassung, Erinnerungen in Obsidian, die Zeiterfassung und der Statusbericht schon. Excel und die Anmeldung bei Google brauchen den Desktop. To Do, Outlook und Lists gleichen nur auf Geräten ab, auf denen du bei Microsoft angemeldet bist.

**Wo ist die Ansicht gespeichert?** Nirgends: Sie wird beim Öffnen aus deinen Aufgaben berechnet. Der letzte Reiter und die letzte Zoomstufe werden gemerkt.

## 27. Rückmeldung und Unterstützung

Etwas klemmt, oder du hast eine Idee, was fehlt? Erzähl es mir auf GitHub; jede Meldung und jeder Wunsch macht Tasks Command Center besser:

- **[Problem melden](https://github.com/eszeem/tasks-command-center/issues/new?template=bug.yml)**
- **[Idee vorschlagen](https://github.com/eszeem/tasks-command-center/issues/new?template=idea.yml)**

Tasks Command Center ist kostenlos und bleibt es. Wenn es dir Zeit spart, freue ich mich über ein kleines Dankeschön per [PayPal](https://paypal.me/dome84). Und unterstütze gern auch [Tasks](https://github.com/sponsors/claremacrae), das Plugin von Clare Macrae, Ilyas Landikov und Martin Schenck, auf dem dieses hier aufbaut.
