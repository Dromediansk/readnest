# Privacy policy update for 1.2.0

The public policy lives in the `bitloom_portfolio` repository. Publish this before 1.2.0 reaches anyone outside testing. The in-app text (`app/privacy-policy.tsx`) and `docs/privacy.html` already match the English version below.

> **Page scan isn't built yet.** When it is, replace the first line of _Camera / Fotoaparát_ with the version at the end of this document, in all four places.

## English: changed sections

**Data Collection.** The developer does not collect any personal data.

Your books, ideas, notes, tags, and review history are stored locally on your device. Ideas, notes, and tags are never sent anywhere by the app.

**Data Storage.** Your data remains on your device and is not accessible to the developer. If you delete the app, all data it stored on the device is removed. If your phone's own backup is turned on, for example to your Google account, it may include the app's data. You control this in your phone's settings.

**Third-Party Services.** The app does not use advertising, tracking, or analytics services to follow what you do. One component, Google's ML Kit, sends Google technical data about its own use. See Camera below.

**Finding Books (new).** When you search for a book or scan its barcode, the app sends the title or author you type, or the ISBN, to Open Library (openlibrary.org), a service of the Internet Archive, to find the author, cover and description. Searching starts while you type. When you choose "Find cover" or "Find online" for a book you already have, the app sends its title and author. Book covers are loaded from its servers and then kept on your device. As with any internet request, the service can see your IP address. The app sends nothing else about you, and requests go directly from your device, not through the developer. You can also add books without searching, by typing the details yourself.

**Camera (new).** The camera is used only when you scan a book's barcode. The app does not save or send these images. On Android, Google's ML Kit reads the barcode on your device and does not send the images or results to Google. ML Kit does send Google technical data for diagnostics and usage analytics, such as device and app information, an identifier, performance, and error codes. Google's privacy policy applies to it (policies.google.com/privacy).

**Reminders (new).** If you turn on the daily reminder, it is created on your device. It shows only how many ideas are ready, never their text.

**App Updates.** Replace "books, insights" with "books, ideas" in the last sentence.

## Slovensky: zmenené časti

**Zhromažďovanie údajov.** Vývojár nezhromažďuje žiadne osobné údaje.

Vaše knihy, myšlienky, poznámky, štítky a história opakovania sú uložené lokálne vo vašom zariadení. Myšlienky, poznámky a štítky aplikácia nikam neposiela.

**Ukladanie údajov.** Vaše údaje zostávajú vo vašom zariadení a vývojár k nim nemá prístup. Ak aplikáciu odstránite, odstránia sa aj všetky údaje, ktoré v zariadení uložila. Ak máte zapnuté zálohovanie telefónu, napríklad do účtu Google, záloha môže obsahovať aj údaje aplikácie. Zálohovanie ovládate v nastaveniach telefónu.

**Služby tretích strán.** Aplikácia nepoužíva reklamné, sledovacie ani analytické služby na sledovanie vašej činnosti. Jedna súčasť, Google ML Kit, posiela spoločnosti Google technické údaje o vlastnom používaní. Pozrite si časť Fotoaparát.

**Vyhľadávanie kníh (nové).** Keď vyhľadávate knihu alebo naskenujete jej čiarový kód, aplikácia pošle zadaný názov, autora alebo ISBN službe Open Library (openlibrary.org), ktorú prevádzkuje Internet Archive, aby našla autora, obálku a popis. Vyhľadáva sa už počas písania. Keď pri knihe, ktorú už máte, zvolíte „Find cover“ alebo „Find online“, aplikácia pošle jej názov a autora. Obálky kníh sa načítajú z jej serverov a potom zostanú uložené vo vašom zariadení. Ako pri každej internetovej požiadavke, služba vidí vašu IP adresu. Aplikácia o vás neposiela nič ďalšie a požiadavky idú priamo z vášho zariadenia, nie cez vývojára. Knihy môžete pridať aj bez vyhľadávania, ručným zadaním údajov.

**Fotoaparát (nové).** Fotoaparát sa používa iba pri skenovaní čiarového kódu knihy. Aplikácia tieto snímky neukladá ani neposiela. V systéme Android číta čiarový kód priamo vo vašom zariadení súčasť Google ML Kit, ktorá snímky ani výsledky spoločnosti Google neposiela. ML Kit však posiela spoločnosti Google technické údaje na diagnostiku a analýzu používania, napríklad informácie o zariadení a aplikácii, identifikátor, údaje o výkone a kódy chýb. Vzťahujú sa na ne pravidlá ochrany súkromia spoločnosti Google (policies.google.com/privacy).

**Pripomienky (nové).** Ak si zapnete dennú pripomienku, vytvorí sa vo vašom zariadení. Zobrazuje iba počet pripravených myšlienok, nikdy nie ich text.

**Aktualizácie aplikácie.** V poslednej vete nahraďte „knihy, poznatky“ slovami „knihy, myšlienky“.

## Google Play: Data safety form

Changes from "no data collected". Google leaves the final answers to the developer, so check them against its [ML Kit disclosure page](https://developers.google.com/ml-kit/android-data-disclosure) when filling in the form.

| Data                                              | Collected                 | Why                                                                                                   |
| ------------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------- |
| Device or other IDs                               | Yes, by ML Kit            | Analytics (diagnostics). Encrypted in transit. Can't be turned off                                    |
| App info and performance: diagnostics             | Yes, by ML Kit            | Same                                                                                                  |
| App activity: in-app search history               | Decide with Google's help | Book titles and ISBNs go to Open Library to answer the search. The app itself keeps no search history |
| Photos, books, ideas, notes, tags, review history | No                        | Processed and stored on the device only                                                               |

## When page scan is added

**English.** The camera is used only when you scan a book's barcode or a page. Photos of pages are read on your device and deleted when you save or close. The app does not send these images. On Android, Google's ML Kit reads the barcode and the text on your device and does not send the images or results to Google.

**Slovensky.** Fotoaparát sa používa iba pri skenovaní čiarového kódu knihy alebo strany. Fotografie strán sa spracujú vo vašom zariadení a po uložení alebo zatvorení sa vymažú. Aplikácia tieto snímky neposiela. V systéme Android číta čiarový kód aj text priamo vo vašom zariadení súčasť Google ML Kit, ktorá snímky ani výsledky spoločnosti Google neposiela.
