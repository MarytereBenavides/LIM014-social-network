import assert from 'node:assert/strict';
import { test } from 'node:test';
import { features } from '../src/config/features.js';
import { parseLegacyDate } from '../src/lib/format.js';
import { openApp, waitFor } from './support/app.js';

const ana = { email: 'ana@example.com', displayName: 'Ana Ruiz' };

const addPost = (backend, id, data) => backend.addDocument(`posts/${id}`, {
  id: 'someone-else',
  user: 'Luis Paz',
  userImg: '',
  posting: id,
  image: '',
  likes: [],
  privacy: 'public',
  createdAt: backend.timestamp(1000),
  ...data,
});

const openHome = async (prepare, posts) => {
  const app = await openApp({ hash: '#/Home', user: ana, prepare });
  await waitFor(() => app.findAll('.post').length === posts, `${posts} posts`);
  return app;
};

const card = (app, text) => app.findAll('.post').find((post) => post.textContent.includes(text));

test('a new post appears first, and the form is empty again', async () => {
  const app = await openHome((backend) => addPost(backend, 'older'), 1);
  assert.ok(app.find('.composer .button').disabled);
  app.type('#postText', 'Baby Yoda is here');
  app.submit('.composer');
  await waitFor(() => app.findAll('.post').length === 2);

  assert.match(app.find('.post').textContent, /Ana Ruiz.*Baby Yoda is here/s);
  assert.equal(app.find('#postText').value, '');
  assert.ok(app.find('.composer .button').disabled);
});

test('two photos with the same name are kept as two files', async () => {
  const app = await openHome(undefined, 0);
  for (const total of [1, 2]) {
    app.choosePhoto('#postPhoto', 'photo.jpg');
    app.submit('.composer');
    await waitFor(() => app.findAll('.post').length === total);
    await waitFor(() => app.find('.composer .button').disabled);
  }
  assert.equal(app.backend.files.size, 2);
  assert.ok(app.find('.post__image').src.includes('imgPost/'));
});

test('the private option appears only when the server can protect it', async () => {
  const closed = await openHome(undefined, 0);
  assert.equal(closed.find('#postPrivacy'), null);
  closed.type('#postText', 'Public by default');
  closed.submit('.composer');
  await waitFor(() => closed.findAll('.post').length === 1);
  assert.equal([...closed.backend.documents.values()][0].privacy, 'public');

  features.privatePosts = true;
  const open = await openHome(undefined, 0);
  features.privatePosts = false;
  open.type('#postText', 'Only for me');
  open.find('#postPrivacy').value = 'private';
  open.submit('.composer');
  await waitFor(() => open.findAll('.post').length === 1);
  assert.equal([...open.backend.documents.values()][0].privacy, 'private');
});

test('a failed upload keeps what you wrote and shows why', async () => {
  const app = await openHome((backend) => backend.failNext('upload'), 0);
  app.type('#postText', 'Do not lose me');
  app.choosePhoto('#postPhoto');
  app.submit('.composer');
  await waitFor(() => app.text().includes('You do not have permission to upload this photo.'));
  assert.equal(app.find('#postText').value, 'Do not lose me');
  assert.equal(app.findAll('.post').length, 0);
});

test('a private post is only for its author', async () => {
  const app = await openHome((backend, member) => {
    addPost(backend, 'secret of Luis', { privacy: 'private' });
    addPost(backend, 'my secret', { privacy: 'private', id: member.uid });
    addPost(backend, 'for everybody');
  }, 2);
  assert.ok(!app.text().includes('secret of Luis'));
  assert.equal(card(app, 'my secret').querySelector('.post__private').hidden, false);
  assert.equal(card(app, 'for everybody').querySelector('.post__private').hidden, true);
});

test('posts go from newest to oldest, including the ones from 2021', async () => {
  const app = await openHome((backend, member) => {
    const legacy = { id: member.uid, privacy: undefined, createdAt: undefined };
    addPost(backend, 'May', { ...legacy, date: '31 de mayo de 2021 3:31 p. m.' });
    addPost(backend, 'June', { ...legacy, date: '1 de junio de 2021 9:00 a. m.' });
    addPost(backend, 'Now', { createdAt: backend.timestamp(Date.UTC(2026, 11, 24)) });
  }, 3);
  assert.deepEqual(app.findAll('.post__text').map((text) => text.textContent), ['Now', 'June', 'May']);
});

test('the old date text is read correctly', () => {
  assert.equal(parseLegacyDate('31 de mayo de 2021 3:31 p. m.'), new Date(2021, 4, 31, 15, 31).getTime());
  assert.equal(parseLegacyDate('1 de junio de 2021, 12:05 a. m.'), new Date(2021, 5, 1, 0, 5).getTime());
  assert.equal(parseLegacyDate('not a date'), 0);
});

test('only the account that wrote a post can edit it, even with the same name', async () => {
  const app = await openHome((backend, member) => {
    addPost(backend, 'mine', { id: member.uid, user: 'Ana Ruiz' });
    addPost(backend, 'same name', { user: 'Ana Ruiz' });
  }, 2);
  assert.ok(card(app, 'mine').querySelector('.post__tools'));
  assert.equal(card(app, 'same name').querySelector('.post__tools'), null);
});

test('edit changes the text of every post, including the oldest one', async () => {
  const app = await openHome((backend, member) => {
    addPost(backend, 'newest', { id: member.uid, createdAt: backend.timestamp(3000) });
    addPost(backend, 'oldest', { id: member.uid, createdAt: backend.timestamp(1000) });
  }, 2);
  app.click(card(app, 'oldest').querySelector('[aria-label="Edit post"]'));
  assert.equal(app.findAll('dialog').length, 1);
  assert.equal(app.find('#editText').value, 'oldest');
  app.type('#editText', 'oldest, now edited');
  app.submit('dialog form');
  await waitFor(() => card(app, 'oldest, now edited'));
  await waitFor(() => !app.find('dialog'));
  assert.equal(app.backend.documents.get('posts/newest').posting, 'newest');
});

test('delete asks first, then removes the post, its comments and its photo', async () => {
  const url = 'https://files.example.com/imgPost/a.jpg';
  const app = await openHome((backend, member) => {
    addPost(backend, 'one', { id: member.uid, image: url });
    backend.files.set(url, {});
    backend.addDocument('posts/one/comments/c1', {
      userId: 'x', userName: 'Luis', comment: 'Nice', createdAt: backend.timestamp(1),
    });
  }, 1);
  app.click('[aria-label="Delete post"]');
  app.click('dialog [data-close]');
  assert.ok(app.backend.documents.has('posts/one'));

  app.click('[aria-label="Delete post"]');
  app.click('dialog .button--danger');
  await waitFor(() => app.text().includes('The shelf is empty'));
  await waitFor(() => app.backend.files.size === 0);
  assert.equal(app.backend.documents.size, 0);
});

test('a delete that fails keeps the dialog open and says why', async () => {
  const app = await openHome((backend, member) => addPost(backend, 'one', { id: member.uid }), 1);
  app.backend.failNext('write');
  app.click('[aria-label="Delete post"]');
  app.click('dialog .button--danger');
  await waitFor(() => app.text().includes('You do not have permission to do this.'));
  assert.equal(app.findAll('.post').length, 1);
});

test('like adds your like and a second click takes it back', async () => {
  const app = await openHome((backend) => addPost(backend, 'one', { likes: ['x'] }), 1);
  const button = app.find('.post__like');
  app.click(button);
  await waitFor(() => button.textContent === '2 likes');
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  await waitFor(() => !button.disabled);
  app.click(button);
  await waitFor(() => button.textContent === '1 like');
  assert.equal(button.getAttribute('aria-pressed'), 'false');
});

test('comments are counted, added and deleted, and a like does not erase a draft', async () => {
  const app = await openHome((backend) => {
    addPost(backend, 'one');
    backend.addDocument('posts/one/comments/c1', {
      userId: 'x', userName: 'Luis', comment: 'First!', createdAt: backend.timestamp(1),
    });
  }, 1);
  const button = app.find('.post__comment');
  await waitFor(() => button.textContent === '1 comment');
  app.click(button);
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.equal(app.find('.comment button'), null);

  app.find('.comments__form input').value = 'I want one';
  app.click('.post__like');
  await waitFor(() => app.find('.post__like').textContent === '1 like');
  assert.equal(app.find('.comments__form input').value, 'I want one');

  app.submit('.comments__form');
  await waitFor(() => button.textContent === '2 comments');
  app.click('.comment button');
  await waitFor(() => button.textContent === '1 comment');
});

test('text with HTML is shown as text', async () => {
  const attack = '<img src=x onerror="window.hacked = true">';
  const app = await openHome((backend) => {
    addPost(backend, 'one', { posting: attack, user: attack });
    backend.addDocument('posts/one/comments/c1', {
      userId: 'x', userName: attack, comment: attack, createdAt: backend.timestamp(1),
    });
  }, 1);
  await waitFor(() => app.find('.comment'));
  assert.equal(app.find('.post__text').textContent, attack);
  assert.equal(app.find('.post__text img, .post__author img, .comment img'), null);
});

test('when the posts cannot be loaded, the screen says so', async () => {
  const app = await openApp({ hash: '#/Home', user: ana, prepare: (backend) => backend.failNext('read') });
  await waitFor(() => app.text().includes('The posts could not be loaded.'));
  assert.equal(app.find('.skeleton'), null);
});

test('leaving Home stops every listener', async () => {
  const app = await openHome((backend) => addPost(backend, 'one'), 1);
  assert.equal(app.backend.listeners.size, 3);
  await app.goTo('#/Profile');
  await waitFor(() => app.find('.profile'));
  assert.equal(app.backend.listeners.size, 0);
});

test('New post opens the composer from the profile', async () => {
  const app = await openApp({ hash: '#/Profile', user: ana });
  app.click('.shell-nav__new');
  await waitFor(() => app.document.activeElement.id === 'postText');
});

test('the demo starts with a session and its sample posts', async () => {
  const app = await openApp();
  await import('../src/demo/demo.js');
  const session = [];
  globalThis.firebase = app.window.firebase;
  globalThis.firebase.auth().onAuthStateChanged((user) => session.push(user));
  await waitFor(() => session.length > 0);
  assert.equal(session[0].displayName, 'Demo Collector');
  const feed = await globalThis.firebase.firestore().collection('posts').where('privacy', '==', 'public').get();
  assert.equal(feed.docs.length, 3);
});
