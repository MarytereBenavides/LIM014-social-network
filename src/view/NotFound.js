import { createElement } from '../lib/dom.js';

export default ({ user }) => {
  const view = createElement(`
    <main class="message-page">
      <h1>Page not found</h1>
      <p>This one is missing from the collection.</p>
      <a class="button"></a>
    </main>
  `);
  const link = view.querySelector('a');
  link.href = user ? '#/Home' : '#';
  link.textContent = user ? 'Go to Home' : 'Go to sign in';
  return view;
};
