# Ideas

Things to maybe do later, one line each.

- Deploy only when a push changes what the site is built from (on-air's
  `scripts/deploy-is-current.sh`), once each deploy costs something, such as emptying a cache.
- ~~Go through the code for reuse and repetition: components, style components and helpers that
  do the same job in several places (or nearly), and could be one shared piece, without
  merging things that only look alike.~~ Done: the address helper, the account menu's steps and
  the e2e translator are shared; look-alike style components stay apart.
