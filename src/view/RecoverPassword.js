import { recoverPassword } from '../lib/user/userService.js';
import { createElement, runBusy } from '../lib/dom.js';
import { getErrorMessage } from '../lib/errors.js';

export default () => {
  const view = createElement(`
    <main class="auth">
      <div class="auth__cover"><img src="img/funkoLogoSignIn.jpg" width="1080" height="1080" alt=""></div>
      <section class="auth__card">
        <h1>Recover your password</h1>
        <p class="auth__intro">Enter the email of your account and we will send you a link.</p>
        <form class="form" novalidate>
          <label for="recoverEmail">Email</label>
          <input type="email" id="recoverEmail" name="email" placeholder="name@example.com" autocomplete="email" required aria-describedby="recoverMessage">
          <p class="form__message" id="recoverMessage" role="alert"></p>
          <button type="submit" class="button">Send link</button>
        </form>
        <p class="auth__switch"><a href="#">Back to sign in</a></p>
      </section>
    </main>
  `);
  const form = view.querySelector('form');
  const message = view.querySelector('.form__message');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = form.elements.email.value.trim();
    message.classList.remove('is-success');
    message.textContent = '';
    if (!email) {
      message.textContent = 'Enter your email.';
      form.elements.email.focus();
      return;
    }
    try {
      await runBusy(form.querySelector('.button'), 'Sending…', () => recoverPassword(email));
      message.classList.add('is-success');
      message.textContent = `If ${email} has an account, the link is on its way.`;
    } catch (error) {
      message.textContent = getErrorMessage(error);
    }
  });

  return view;
};
