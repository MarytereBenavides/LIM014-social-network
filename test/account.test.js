import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openApp, waitFor } from './support/app.js';

const ana = { email: 'ana@example.com', displayName: 'Ana Ruiz' };

test('sign up saves the name and the photo, sends the email and waits for the confirmation', async () => {
  const app = await openApp({ hash: '#/Register' });
  app.type('#signUpName', 'Ana Ruiz');
  app.type('#signUpEmail', 'ana@example.com');
  app.type('#signUpPassword', 'secret1');
  app.choosePhoto('#signUpPhoto');
  app.submit('form');
  await waitFor(() => app.text().includes('Check your inbox'));

  assert.deepEqual(app.backend.sentEmails, [{ type: 'verify', email: 'ana@example.com' }]);
  assert.equal(app.backend.files.size, 1);
  assert.equal(app.backend.currentUser, null);
});

test('sign up tells you when a field is missing and does not create the account', async () => {
  const app = await openApp({ hash: '#/Register' });
  app.type('#signUpName', 'Ana Ruiz');
  app.submit('form');
  assert.match(app.find('.form__message').textContent, /Enter your name, your email and a password/);
  assert.equal(app.document.activeElement.id, 'signUpEmail');
  assert.equal(app.backend.sentEmails.length, 0);
});

test('sign up still finishes, and says so, when the photo cannot be uploaded', async () => {
  const app = await openApp({ hash: '#/Register', prepare: (backend) => backend.failNext('upload') });
  app.type('#signUpName', 'Ana Ruiz');
  app.type('#signUpEmail', 'ana@example.com');
  app.type('#signUpPassword', 'secret1');
  app.choosePhoto('#signUpPhoto');
  app.submit('form');
  await waitFor(() => app.text().includes('Your photo could not be saved'));
});

test('sign up rejects a file that is not an image', async () => {
  const app = await openApp({ hash: '#/Register' });
  app.type('#signUpName', 'Ana Ruiz');
  app.type('#signUpEmail', 'ana@example.com');
  app.type('#signUpPassword', 'secret1');
  app.choosePhoto('#signUpPhoto', 'notes.pdf', 'application/pdf');
  app.submit('form');
  await waitFor(() => app.text().includes('Choose an image file.'));
  assert.equal(app.backend.sentEmails.length, 0);
});

test('log in opens Home, and log out goes back to the sign in screen', async () => {
  const app = await openApp({
    prepare: (backend) => backend.createAccount({ ...ana, password: 'secret1', emailVerified: true }),
  });
  app.type('#signInEmail', 'ana@example.com');
  app.type('#signInPassword', 'secret1');
  app.submit('form');
  await waitFor(() => app.find('.home'));
  assert.equal(app.window.location.hash, '#/Home');

  app.click('.shell-nav__logout');
  await waitFor(() => app.find('#signInEmail'));
  assert.equal(app.window.location.hash, '');
});

test('log in shows the same message for an unknown email and for a wrong password', async () => {
  const app = await openApp({
    prepare: (backend) => backend.createAccount({ ...ana, password: 'secret1', emailVerified: true }),
  });
  for (const email of ['ana@example.com', 'nobody@example.com']) {
    app.type('#signInEmail', email);
    app.type('#signInPassword', 'wrong-one');
    app.submit('form');
    await waitFor(() => app.text().includes('The email or the password is not correct.'));
  }
});

test('log in with an unconfirmed email sends a new link and does not open Home', async () => {
  const app = await openApp({
    prepare: (backend) => backend.createAccount({ ...ana, password: 'secret1' }),
  });
  app.type('#signInEmail', 'ana@example.com');
  app.type('#signInPassword', 'secret1');
  app.submit('form');
  await waitFor(() => app.text().includes('We sent a new link to ana@example.com'));
  assert.equal(app.backend.currentUser, null);
  assert.ok(app.find('#signInEmail'));
});

test('Google sign in opens Home, and closing its window is not an error', async () => {
  const app = await openApp({ prepare: (backend) => backend.failNext('popup') });
  app.click('.button--google');
  await waitFor(() => !app.find('.button--google').disabled);
  assert.equal(app.find('.form__message').textContent, '');
  app.click('.button--google');
  await waitFor(() => app.find('.home'));
});

test('recover password sends the email and does not reveal who has an account', async () => {
  const app = await openApp({
    hash: '#/RecoverPassword',
    prepare: (backend) => backend.createAccount({ ...ana, password: 'secret1' }),
  });
  for (const email of ['ana@example.com', 'nobody@example.com']) {
    app.type('#recoverEmail', email);
    app.submit('form');
    await waitFor(() => app.text().includes(`If ${email} has an account`));
  }
  assert.deepEqual(app.backend.sentEmails, [{ type: 'reset', email: 'ana@example.com' }]);
});

test('Home needs a session, and an unknown address shows the not found page', async () => {
  const app = await openApp({ hash: '#/Home' });
  await waitFor(() => app.find('#signInEmail'));
  await app.goTo('#/Nowhere');
  await waitFor(() => app.text().includes('Page not found'));
  assert.equal(app.find('.shell-nav'), null);
});

test('the profile updates the name and the photo, also in your old posts', async () => {
  const app = await openApp({
    hash: '#/Profile',
    user: ana,
    prepare: (backend, member) => backend.addDocument('posts/one', {
      id: member.uid, user: 'Ana Ruiz', posting: 'Hi', likes: [], privacy: 'public', createdAt: backend.timestamp(1),
    }),
  });
  app.click('.profile__summary button');
  assert.equal(app.find('#profileName').value, 'Ana Ruiz');
  app.type('#profileName', 'Ana R.');
  app.choosePhoto('#profilePhoto');
  app.submit('.profile form');
  await waitFor(() => app.find('.profile-card__name').textContent === 'Ana R.');

  const post = app.backend.documents.get('posts/one');
  assert.equal(post.user, 'Ana R.');
  assert.match(post.userImg, new RegExp(`imgUser/${app.member.uid}/`));
});

test('cancelling the profile edit keeps the name', async () => {
  const app = await openApp({ hash: '#/Profile', user: ana });
  app.click('.profile__summary button');
  app.type('#profileName', 'Somebody else');
  app.click('.profile form .button--secondary');
  assert.equal(app.find('.profile-card__name').textContent, 'Ana Ruiz');
  assert.equal(app.member.displayName, 'Ana Ruiz');
  assert.ok(app.find('.profile form').hidden);
});
