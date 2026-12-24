import { createComment, deleteComment, watchComments } from '../lib/user/commentService.js';
import { createElement, runBusy, showToast } from '../lib/dom.js';
import { getErrorMessage } from '../lib/errors.js';
import { icons } from './icons.js';

const createItem = (comment, canDelete, onDelete) => {
  const item = createElement('<li class="comment"><p><strong></strong> <span></span></p></li>');
  item.querySelector('strong').textContent = comment.authorName;
  item.querySelector('span').textContent = comment.text;
  if (canDelete) {
    const button = createElement(`<button type="button" class="icon-button" aria-label="Delete comment">${icons.remove}</button>`);
    button.addEventListener('click', onDelete);
    item.append(button);
  }
  return item;
};

export default ({ post, user, onCount }) => {
  const inputId = `comment-${post.id}`;
  const element = createElement(`
    <section class="comments" aria-label="Comments" hidden>
      <ul class="comments__list"></ul>
      <form class="comments__form" novalidate>
        <label class="visually-hidden">Write a comment</label>
        <input type="text" name="comment" maxlength="300" placeholder="Write a comment" autocomplete="off">
        <button type="submit" class="button button--small">Send</button>
      </form>
    </section>
  `);
  const list = element.querySelector('ul');
  const form = element.querySelector('form');
  const input = form.elements.comment;
  input.id = inputId;
  element.querySelector('label').htmlFor = inputId;

  const stop = watchComments(post.id, (comments) => {
    onCount(comments.length);
    list.replaceChildren(...comments.map((comment) => createItem(
      comment,
      comment.authorId === user.uid || post.authorId === user.uid,
      () => deleteComment(post.id, comment.id).catch((error) => showToast(getErrorMessage(error))),
    )));
  }, () => onCount(null));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    try {
      await runBusy(form.querySelector('button'), 'Sending…', () => createComment(post.id, user, text));
      input.value = '';
      input.focus();
    } catch (error) {
      showToast(getErrorMessage(error));
    }
  });

  return { element, input, stop };
};
