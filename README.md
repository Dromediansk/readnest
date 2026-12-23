<img src="assets/icon.png" alt="" width="80" />

# Readnest

**Remember what you read.** Readnest is a mobile app for Android and iOS that saves ideas from your books and brings a few of them back each day.

## What it does

- **Save ideas quickly.** Write down a quote or a thought, with an optional page number and tags.
- **Review a few each day.** Up to five ideas come back daily, at growing intervals. Keep an idea, put it in your own words, try it in real life, or let it go.
- **Add books easily.** Search by title, scan the barcode, or type the details yourself.
- **Get a daily reminder**, if you want one.
- **Back up your library** to a file and restore it at any time.

## Your data

- There is no account, and there are no ads. The app works offline, except for finding books online.
- Books, ideas and notes are stored on your device. Export a backup before you change phones or delete the app.
- When you look up a book, its title, author or ISBN is sent to [Open Library](https://openlibrary.org). Your ideas and notes are never sent.
- On Android, the barcode scanner (Google ML Kit) sends Google technical data about its use, but not your images or scan results.

The full [privacy policy](app/privacy-policy.tsx) is also in the app.

## Development

Built with Expo, React Native, TypeScript, Zustand and NativeWind.

You need Node.js 22.13 or a newer LTS version, plus Android Studio or Xcode. Expo Go is not supported, so the first run creates a development build.

```bash
npm ci
npm run android   # or: npm run ios
```

After that, `npm start` is enough unless native dependencies change.

| Command        | What it does                                                         |
| -------------- | -------------------------------------------------------------------- |
| `npm run lint` | Check linting and formatting                                         |
| `npm test`     | Run unit and component tests                                         |
| `npm run e2e`  | Run [Maestro](e2e/TESTING_STRATEGY.md) tests on a device or emulator |

Screens are in `app/`; everything else is in `src/`. The interface says "idea", but the code calls it `Insight`.

## Contributing

1. Read the [development plan](docs/development-plan.md) first. It explains what is being built now and what is waiting.
2. Follow the conventions in [CLAUDE.md](CLAUDE.md), and add tests for your change.
3. Open a pull request against `master`. Linting and tests must pass.

## Contact

Questions or feedback: [info@bitloom.sk](mailto:info@bitloom.sk)

## License

The code is licensed under the [GNU GPL v3.0](LICENSE). The Readnest name and logo are not covered by this license.
