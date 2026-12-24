import { signIn, signInGoogle } from '../lib/user/userService.js';
import { createElement, runBusy } from '../lib/dom.js';
import { getErrorMessage, isCancelledPopup } from '../lib/errors.js';
import { wordmark } from './icons.js';

export default () => {
  const view = createElement(`
    <main class="auth">
      <div class="auth__cover"><img src="img/funkoLogoSignIn.jpg" width="1080" height="1080" alt=""></div>
      <section class="auth__card">
        ${wordmark}
        <h1>Your shelf has company.</h1>
        <p class="auth__intro">The social network for Funko Pop collectors.</p>
        <form class="form" novalidate>
          <label for="signInEmail">Email</label>
          <input type="email" id="signInEmail" name="email" placeholder="name@example.com" autocomplete="email" required aria-describedby="signInMessage">
          <label for="signInPassword">Password</label>
          <input type="password" id="signInPassword" name="password" autocomplete="current-password" required aria-describedby="signInMessage">
          <a class="form__link" href="#/RecoverPassword">Forgot your password?</a>
          <p class="form__message" id="signInMessage" role="alert"></p>
          <button type="submit" class="button">Log in</button>
        </form>
        <p class="auth__divider">or</p>
        <button type="button" class="button button--google">
          <img src="img/googleIcon.png" width="20" height="20" alt="">
          <span>Continue with Google</span>
        </button>
        <p class="auth__switch">Don't have an account? <a href="#/Register">Sign up</a></p>
      </section>
    </main>
  `);
  const form = view.querySelector('form');
  const message = view.querySelector('.form__message');
  const googleButton = view.querySelector('.button--google');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    if (!email || !password) {
      message.textContent = 'Enter your email and your password.';
      form.elements[email ? 'password' : 'email'].focus();
      return;
    }
    message.textContent = '';
    try {
      // When the login works, the session listener in main.js opens Home.
      const result = await runBusy(form.querySelector('.button'), 'Logging in…', () => signIn(email, password));
      if (!result.verified) {
        message.textContent = result.emailSent
          ? `Confirm your email first. We sent a new link to ${email}.`
          : `Confirm your email first. Look for the link we sent to ${email}.`;
      }
    } catch (error) {
      message.textContent = getErrorMessage(error);
    }
  });

  googleButton.addEventListener('click', async () => {
    message.textContent = '';
    googleButton.disabled = true;
    try {
      await signInGoogle();
    } catch (error) {
      if (!isCancelledPopup(error)) message.textContent = getErrorMessage(error);
    } finally {
      googleButton.disabled = false;
    }
  });

  return view;
};
