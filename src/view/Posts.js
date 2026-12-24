import { watchPosts } from '../lib/user/postsService.js';
import { createElement } from '../lib/dom.js';
import { getErrorMessage } from '../lib/errors.js';
import PostCard from './PostCard.js';

export default ({ user, onLeave }) => {
  const element = createElement(`
    <section class="feed" aria-label="Posts" aria-busy="true">
      <p class="feed__status visually-hidden" role="status">Loading posts…</p>
      <div class="skeleton card" aria-hidden="true"></div>
      <div class="skeleton card" aria-hidden="true"></div>
    </section>
  `);
  const status = element.querySelector('.feed__status');
  const cards = new Map();

  const showStatus = (text) => {
    element.querySelectorAll('.skeleton').forEach((skeleton) => skeleton.remove());
    status.className = 'feed__status card';
    status.textContent = text;
    status.hidden = !text;
    element.setAttribute('aria-busy', 'false');
  };

  // Each post keeps its card between updates. A like from somebody else
  // does not erase the comment you are writing.
  const render = (posts) => {
    showStatus(posts.length ? '' : 'The shelf is empty. Post your first Funko.');
    const ids = new Set(posts.map((post) => post.id));
    cards.forEach((card, id) => {
      if (ids.has(id)) return;
      card.stop();
      card.element.remove();
      cards.delete(id);
    });
    let previous = status;
    posts.forEach((post) => {
      const card = cards.get(post.id);
      if (card) card.update(post);
      else cards.set(post.id, PostCard(post, user));
      const { element: current } = cards.get(post.id);
      if (previous.nextElementSibling !== current) previous.after(current);
      previous = current;
    });
  };

  const stop = watchPosts(user.uid, render, (error) => {
    showStatus(`The posts could not be loaded. ${getErrorMessage(error)}`);
  });
  onLeave(() => {
    stop();
    cards.forEach((card) => card.stop());
  });

  return element;
};
