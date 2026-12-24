<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/img/wordmark-light.png">
    <img src="src/img/wordmark-dark.png" width="240" alt="Funk-ook">
  </picture>
</p>

<p align="center">
  A social network for Funko Pop collectors, built with plain JavaScript and Firebase.<br>
  <a href="https://maryterebenavides.github.io/LIM014-social-network/demo.html"><strong>Try the demo, no account needed</strong></a>
  &nbsp;·&nbsp;
  <a href="https://maryterebenavides.github.io/LIM014-social-network/">Open the app</a>
</p>

![Home on a computer: menu on the left, posts in the middle and the profile card on the right](docs/images/home-desktop.png)

| Sign in | Home on a phone | Dark mode |
| --- | --- | --- |
| ![Sign in screen on a phone](docs/images/sign-in-phone.png) | ![Home on a phone, with the menu at the bottom](docs/images/home-phone.png) | ![Home on a phone in dark mode](docs/images/home-phone-dark.png) |

## What you can do

- Create an account with your email, or sign in with Google
- Recover your password
- Post text and photos, for everybody or only for yourself (private posts are in the demo for now, the public app turns them on in `src/config/features.js` once the security rules are published)
- Edit and delete your own posts
- Like posts and comment on them, with updates in real time
- Change your name and your photo, also in the posts you already published

## Stack

| Part | Tool |
| --- | --- |
| Interface | HTML, CSS and JavaScript modules, with no framework and no build step |
| Accounts | Firebase Authentication |
| Posts and comments | Cloud Firestore |
| Photos | Cloud Storage for Firebase |
| Tests | Node.js test runner and jsdom |

## Run it

You need Node.js 20 or later.

```bash
git clone https://github.com/MarytereBenavides/LIM014-social-network.git
cd LIM014-social-network
npm install
npm start
```

The app opens at `http://localhost:3000`, and the demo with sample posts at `http://localhost:3000/demo`.

To use your own Firebase project:

1. Turn on Authentication (email and Google), Firestore and Storage in the Firebase console.
2. Replace the values in `src/config/configFirebase.js`.
3. Publish the rules in this repository with `npx firebase-tools deploy --only firestore:rules,storage`.

## Tests

```bash
npm test
npm run lint
```

The tests open the real screens and use them like a person would: they fill in the forms, press the buttons and read the result. They run against an in-memory copy of Firebase, so they need no account and no network.

## How it is organized

```
src/
  main.js            starts the app and follows the session
  viewController/    decides which screen to show, and who can open it
  view/              one file per screen or component
  lib/user/          everything that talks to Firebase
  demo/              in-memory Firebase and the sample posts of the demo
  css/               colors, base styles and one file per screen
firestore.rules      who can read and write each post and comment
storage.rules        who can upload and open each photo
test/                tests
```

Three decisions worth a look:

- **Private posts are private on the server.** The feed runs two queries, public posts and your own, because the rules reject any query that could return a private post of somebody else.
- **Likes do not get lost.** The app sends "add me" or "remove me" instead of the full list, so two people can like a post at the same time.
- **What people write is never treated as HTML.** Names, posts and comments go in as text, so nobody can run code in your browser through a post.

## From 2021 to 2026

Funk-ook started in 2021 as a team project at the [Laboratoria](https://www.laboratoria.la/) bootcamp. In 2026 I went back to it, working with Claude Code, and fixed what I would not accept today.

| 2021 | 2026 |
| --- | --- |
| Fixed width of about 300 px | Adapts from phones to desktop, with dark mode |
| Anybody with your same name could edit your posts | Only the account that wrote the post |
| "Private" posts were saved as public | Private on screen and in the security rules |
| "5 comments" was fixed text | Real comments |
| Password recovery had a screen but did nothing | Sends the email |
| Posts were sorted by the text of the date | Sorted by the server time |
| Two photos with the same file name replaced each other | Each photo has its own path |

The original screens are in [`docs/2021`](docs/2021).

## Team

Funk-ook was created in 2021 by:

- [Brigitte Nikoll](https://github.com/BrigitteNikoll)
- [Denisse Montalvo](https://github.com/dmarinel)
- [Marytere Benavides](https://github.com/MarytereBenavides)

The 2026 version is by Marytere Benavides. This repository is a fork of the [Laboratoria project template](https://github.com/Laboratoria/LIM014-social-network).

Funko and Pop! are trademarks of Funko. This is a learning project with no relation to the company.
