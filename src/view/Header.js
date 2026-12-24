import { signOut } from '../lib/user/userService.js';
import { createElement, showToast } from '../lib/dom.js';
import { icons, wordmark } from './icons.js';

const focusComposer = () => document.getElementById('postText')?.focus();

// One element, two shapes: a bar at the bottom on phones and a side rail on wider screens.
export default ({ hash }) => {
  const header = createElement(`
    <header class="shell-nav">
      <a class="shell-nav__logo" href="#/Home" aria-label="Funk-ook, home">
        ${wordmark}
        <img class="shell-nav__mark" src="img/logo.png" width="120" height="97" alt="">
      </a>
      <nav class="shell-nav__menu" aria-label="Main">
        <a class="shell-nav__item" href="#/Home">${icons.home}<span>Home</span></a>
        <button type="button" class="shell-nav__item shell-nav__new">${icons.add}<span>New post</span></button>
        <a class="shell-nav__item" href="#/Profile">${icons.person}<span>Profile</span></a>
      </nav>
      <button type="button" class="shell-nav__item shell-nav__logout">${icons.logout}<span>Log out</span></button>
    </header>
  `);

  header.querySelector(`.shell-nav__menu a[href="${hash}"]`)?.setAttribute('aria-current', 'page');

  header.querySelector('.shell-nav__new').addEventListener('click', () => {
    if (window.location.hash === '#/Home') {
      focusComposer();
      return;
    }
    window.addEventListener('hashchange', focusComposer, { once: true });
    window.location.hash = '#/Home';
  });
  header.querySelector('.shell-nav__logout').addEventListener('click', () => {
    signOut().catch(() => showToast('You could not be logged out. Try again.'));
  });

  return header;
};
