import { signUp } from '../lib/user/userService.js';
import { checkPhoto, uploadPhoto } from '../lib/user/photoService.js';
import { createElement, runBusy } from '../lib/dom.js';
import { getErrorMessage } from '../lib/errors.js';
import PhotoField from './PhotoField.js';

export default () => {
  const view = createElement(`
    <main class="auth">
      <div class="auth__cover"><img src="img/funkoLogoSignIn.jpg" width="1080" height="1080" alt=""></div>
      <section class="auth__card">
        <h1>Create your account</h1>
        <form class="form" novalidate>
          <label for="signUpName">Full name</label>
          <input type="text" id="signUpName" name="name" maxlength="50" autocomplete="name" required aria-describedby="signUpMessage">
          <label for="signUpEmail">Email</label>
          <input type="email" id="signUpEmail" name="email" placeholder="name@example.com" autocomplete="email" required aria-describedby="signUpMessage">
          <label for="signUpPassword">Password</label>
          <input type="password" id="signUpPassword" name="password" minlength="6" autocomplete="new-password" required aria-describedby="signUpHint signUpMessage">
          <p class="form__hint" id="signUpHint">At least 6 characters</p>
          <p class="form__message" id="signUpMessage" role="alert"></p>
          <button type="submit" class="button">Create account</button>
        </form>
        <p class="auth__switch">Have an account? <a href="#">Sign in</a></p>
      </section>
    </main>
  `);
  const card = view.querySelector('.auth__card');
  const form = view.querySelector('form');
  const message = view.querySelector('.form__message');
  message.before(PhotoField({ id: 'signUpPhoto', label: 'Add a profile photo (optional)' }).element);

  const showSuccess = (email, photoSaved) => {
    const success = createElement(`
      <div class="auth__success" tabindex="-1">
        <h1>Check your inbox</h1>
        <p></p>
        <a class="button" href="#">Go to sign in</a>
      </div>
    `);
    success.querySelector('p').textContent = `We sent a link to ${email}. Open it to confirm your account.${
      photoSaved ? '' : ' Your photo could not be saved. You can add it later in your profile.'}`;
    card.replaceChildren(success);
    success.focus();
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const photo = form.elements.photo.files[0];
    if (!name || !email || !password) {
      message.textContent = 'Enter your name, your email and a password.';
      const missing = ['name', 'email', 'password'].find((field) => !form.elements[field].value.trim());
      form.elements[missing || 'password'].focus();
      return;
    }
    message.textContent = '';
    try {
      if (photo) checkPhoto(photo);
      const { photoSaved } = await runBusy(form.querySelector('.button'), 'Creating account…', () => signUp({
        name,
        email,
        password,
        uploadAvatar: async (uid) => (photo ? uploadPhoto('imgUser', uid, photo) : ''),
      }));
      showSuccess(email, photoSaved);
    } catch (error) {
      message.textContent = getErrorMessage(error);
    }
  });

  return view;
};
