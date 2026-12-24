import { features } from '../config/features.js';
import { createPost } from '../lib/user/postsService.js';
import { uploadPhoto } from '../lib/user/photoService.js';
import { createElement, runBusy, setAvatar } from '../lib/dom.js';
import { getErrorMessage } from '../lib/errors.js';
import PhotoField from './PhotoField.js';
import Posts from './Posts.js';

const ProfileCard = (user) => {
  const card = createElement(`
    <aside class="profile-card card" aria-label="Your profile">
      <img class="profile-card__banner" src="img/FunkoHome.jpg" alt="">
      <img class="profile-card__photo" width="96" height="96" alt="">
      <p class="profile-card__name"></p>
      <p class="profile-card__email"></p>
      <a class="button button--secondary" href="#/Profile">View profile</a>
    </aside>
  `);
  setAvatar(card.querySelector('.profile-card__photo'), user.photoURL, user.displayName);
  card.querySelector('.profile-card__name').textContent = user.displayName || 'Collector';
  card.querySelector('.profile-card__email').textContent = user.email;
  return card;
};

const Composer = (user) => {
  const form = createElement(`
    <form class="composer card" novalidate>
      <div class="composer__row">
        <img class="avatar" width="44" height="44" alt="">
        <label class="visually-hidden" for="postText">New post</label>
        <textarea id="postText" name="text" rows="2" maxlength="500" placeholder="What's new on your shelf?"></textarea>
      </div>
      <p class="form__message" role="alert"></p>
      <div class="composer__actions">
        ${features.privatePosts ? `
          <label class="visually-hidden" for="postPrivacy">Who can see it</label>
          <select id="postPrivacy" name="privacy">
            <option value="public">Public</option>
            <option value="private">Only me</option>
          </select>
        ` : '<input type="hidden" name="privacy" value="public">'}
        <button type="submit" class="button" disabled>Post</button>
      </div>
    </form>
  `);
  const photoField = PhotoField({ id: 'postPhoto', label: 'Photo', compact: true });
  form.querySelector('.composer__actions').prepend(photoField.element);
  setAvatar(form.querySelector('.avatar'), user.photoURL, user.displayName);
  const { text, photo, privacy } = form.elements;
  const button = form.querySelector('[type="submit"]');
  const message = form.querySelector('.form__message');
  const isEmpty = () => !text.value.trim() && !photo.files[0];
  const refresh = () => {
    button.disabled = isEmpty();
  };
  form.addEventListener('input', refresh);
  form.addEventListener('change', refresh);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isEmpty() || button.disabled) return;
    message.textContent = '';
    try {
      await runBusy(button, 'Posting…', async () => {
        const file = photo.files[0];
        const image = file ? await uploadPhoto('imgPost', user.uid, file) : '';
        await createPost(user, { text: text.value.trim(), privacy: privacy.value, image });
      });
      form.reset();
      photoField.refresh();
    } catch (error) {
      message.textContent = getErrorMessage(error);
    }
    refresh();
  });

  return form;
};

export default ({ user, onLeave }) => {
  const view = createElement(`
    <main class="home">
      <h1 class="visually-hidden">Home</h1>
      <div class="home__main"></div>
    </main>
  `);
  view.querySelector('h1').after(ProfileCard(user));
  view.querySelector('.home__main').append(Composer(user), Posts({ user, onLeave }));
  return view;
};
