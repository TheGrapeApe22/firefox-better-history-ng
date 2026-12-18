# Better History NG

## Recent changes

- **All** is the default view, showing history across all dates in one list with a date range in the toolbar.
- Day, week, and month views have cleaner navigation, aligned icons, linked titles, and simpler calendar headings.
- `Ctrl+F` focuses history search; `Alt+Left` and `Alt+Right` navigate dates. History rows load in batches to keep large lists responsive.

A fork of the archived original Better History extension. Earlier updates fixed search and re-enabled icons.

## Build

With Node.js 22 and npm installed, run `npm ci`, then `npm run build`. Package the add-on with `web-ext build -s extension`; the ZIP appears in `web-ext-artifacts/`. The original source is in `src/`, and the generated scripts are in `extension/dist/`.

## Roadmap

* ~~Use Internationalization API for dates and time and start of week~~
* ~~Fix style regression from de-duplicating some code~~

### Maybe

* Allow search over longer periods than just months
* Add extended settings for date / time formats
* Performance
* Display more information in the months view.


### Original description

# Better history

A history interface inspired by Vivaldi.

This extension brings a new page to browse your history.
It contains 3 views: a daily, weekly and monthly view.
If Dark mode is enabled in your OS settings, the dark theme is automatically enabled.
Addon page: https://addons.mozilla.org/en-US/firefox/addon/firefox-better-history/
