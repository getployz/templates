# LanguageTool

LanguageTool is an open-source grammar, style and spell checker for more than 30 languages, a self-hosted alternative to Grammarly. This template runs the LanguageTool HTTP server, so the LanguageTool browser extension, the Word and LibreOffice add-ins and editor plugins check your writing on your own server instead of LanguageTool's cloud.

## What gets deployed

- **languagetool** (`meyay/languagetool`) on port `8081`, public over https. The image is built from LanguageTool's own release tags, since upstream stopped publishing release archives after 6.6, and is rebuilt for security fixes on the same `6.8` track. It includes fastText and its language model for detecting which language a text is in. Its health check is LanguageTool's own `/v2/healthcheck`.

There's no database and no volume: LanguageTool keeps nothing between checks, so the service can move between servers or run more than one replica.

## First run

1. Find your LanguageTool address, shown on the languagetool service in the Ployz dashboard. Opening `/v2/languages` on it lists the languages your server checks.
2. Install the LanguageTool extension for Chrome, Edge or Firefox. Open its settings, expand **Advanced settings (only for professional users)**, choose **Other server**, enter your address followed by `/v2`, and choose **Save**.
3. Type a sentence with a mistake, such as `This are a test.`, into a text box on any page. The first time, the extension asks you to confirm that it sends your text to your server; choose **Okay, got it**. LanguageTool then underlines the mistakes, and clicking one shows the fix.

## Login

LanguageTool has no accounts, login or API keys, and its clients can't sign in to a Ployz login, so the API is open to anyone who knows the address, as LanguageTool's own public server is. A Ployz login with the API paths left open would guard nothing, because the API is all LanguageTool serves.

LanguageTool doesn't store the texts it checks. Its log records each check's length and language, plus the sender's address and browser when a request fails, so an open server shows nobody what you wrote. To cap use by strangers, add these variables to the service in the dashboard and deploy:

- `langtool_requestLimit`: the most requests one address may send per period, such as `120`.
- `langtool_requestLimitPeriodInSeconds`: the period, such as `60`.
- `langtool_trustXForwardForHeader`: `true`, so the limit counts each visitor's address rather than the Ployz proxy's.

Any other [server setting](https://dev.languagetool.org/http-server) works the same way, as `langtool_<setting>`.

## N-gram data

LanguageTool can use large n-gram datasets to catch easily confused words such as their and there. The template doesn't include them: the English set alone is a 9 GB download that unpacks to about 15 GB. The standard grammar, style and spelling checks work without them; only the rules that need n-gram data are skipped.

## Links

- [LanguageTool HTTP server documentation](https://dev.languagetool.org/http-server)
- [LanguageTool on GitHub](https://github.com/languagetool-org/languagetool)
- [meyay/languagetool image](https://github.com/meyayl/docker-languagetool)
