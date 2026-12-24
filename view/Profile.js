import { updateUser } from '../lib/user/userService.js';
import { updateAuthorInPosts } from '../lib/user/postsService.js';
import { uploadPhoto } from '../lib/user/photoService.js';
import {
  createElement, runBusy, setAvatar, showToast,
} from '../lib/dom.js';
import { getErrorMessage } from '../lib/errors.js';
import PhotoField from './PhotoField.js';

export default ({ user }) => {
  const view = createElement(`
    <main class="profile">
      <section class="profile-card card">
        <img class="profile-card__banner" src="img/FunkoHome.jpg" alt="">
        <img class="profile-card__photo" width="120" height="120" alt="Your profile photo">
        <div class="profile__summary">
          <h1 class="profile-card__name"></h1>
          <p class="profile-card__email"></p>
          <button type="button" class="button">Edit profile</button>
        </div>
        <form class="form" novalidate hidden>
          <label for="profileName">Name</label>
          <input type="text" id="profileName" name="name" maxlength="50" autocomplete="name" aria-describedby="profileMessage">
          <p class="form__message" id="profileMessage" role="alert"></p>
          <div class="dialog__actions">
            <button type="button" class="button button--secondary">Cancel</button>
            <button type="submit" class="button">Save</button>
          </div>
        </form>
      </section>
    </main>
  `);
  const summary = view.querySelector('.profile__summary');
  const editButton = summary.querySelector('button');
  const form = view.querySelector('form');
  const message = view.querySelector('.form__message');
  const photoField = PhotoField({ id: 'profilePhoto', label: 'Choose a new photo' });
  message.before(photoField.element);

  const showUser = () => {
    setAvatar(view.querySelector('.profile-card__photo'), user.photoURL, user.displayName);
    summary.querySelector('.profile-card__name').textContent = user.displayName || 'Collector';
    summary.querySelector('.profile-card__email').textContent = user.email;
  };

  const setEditing = (isEditing) => {
    summary.hidden = isEditing;
    form.hidden = !isEditing;
    if (isEditing) {
      form.reset();
      photoField.refresh();
      message.textContent = '';
      form.elements.name.value = user.displayName || '';
      form.elements.name.focus();
    } else {
      editButton.focus();
    }
  };

  editButton.addEventListener('click', () => setEditing(true));
  form.querySelector('.button--secondary').addEventListener('click', () => setEditing(false));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = form.elements.name.value.trim();
    const photo = form.elements.photo.files[0];
    if (!name) {
      message.textContent = 'Enter your name.';
      form.elements.name.focus();
      return;
    }
    message.textContent = '';
    try {
      await runBusy(form.querySelector('[type="submit"]'), 'Saving…', async () => {
        const photoURL = photo ? await uploadPhoto('imgUser', user.uid, photo) : user.photoURL;
        await updateUser(name, photoURL);
        await updateAuthorInPosts(user);
      });
      showUser();
      setEditing(false);
      showToast('Your profile is up to date.');
    } catch (error) {
      message.textContent = getErrorMessage(error);
    }
  });

  showUser();
  return view;
};
