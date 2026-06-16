# German Flashcards

A browser-based flashcard app for learning German vocabulary, verbs, adjective declensions, and two-way prepositions.

## Features

- **Memory Game** — Match German words/verbs with their translations (Portuguese, English, Russian, Italian)
- **Adjective Declension** — Practice adjective endings for definite, indefinite, and no-article contexts
- **Wechselpräpositionen** — Practice accusative vs dative article choice with two-way prepositions
- **Multi-language UI** — Interface available in Portuguese, English, Russian, and Italian
- **Dark Mode** — Toggle between light and dark themes (persisted in localStorage)
- **Error Training** — Review and retrain words you got wrong

## Getting Started

This is a static HTML/CSS/JS project with no build step. Serve it with any static file server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

> **Note:** Opening `index.html` directly via `file://` won't work because the app uses ES modules.

## Project Structure

```
├── index.html              # Main entry point
├── css/style.css           # Styles (with CSS custom properties for theming)
├── js/
│   ├── app.js              # App initialization and event wiring
│   ├── memory-game.js      # Memory game logic
│   ├── adjective-game.js   # Adjective declension exercise
│   ├── preposition-game.js # Wechselpräpositionen exercise
│   ├── i18n.js             # Translations and language switching
│   └── storage.js          # localStorage helpers for error tracking
└── data/                   # CSV files with vocabulary and verb lists
```
