import { deletePost, toggleLike, updatePost } from '../lib/user/postsService.js';
import { deletePhoto, uploadPhoto } from '../lib/user/photoService.js';
import { createElement, setAvatar, showToast } from '../lib/dom.js';
import { getErrorMessage } from '../lib/errors.js';
import { formatDate, pluralize } from '../lib/format.js';
import { openDeleteDialog, openEditDialog } from './Dialogs.js';
import Comments from './Comments.js';
import { icons } from './icons.js';

export default (initialPost, user) => {
  let post = initialPost;
  const element = createElement(`
    <article class="post card">
      <header class="post__header">
        <img class="avatar" width="44" height="44" alt="">
        <div class="post__byline">
          <h2 class="post__author"></h2>
          <p class="post__meta"><time></time><span class="post__private" hidden>${icons.lock}Only you</span></p>
        </div>
      </header>
      <p class="post__text"></p>
      <img class="post__image" loading="lazy" hidden>
      <div class="post__actions">
        <button type="button" class="chip post__like" aria-pressed="false">${icons.like}<span></span></button>
        <button type="button" class="chip post__comment" aria-expanded="false">${icons.comment}<span>Comment</span></button>
      </div>
    </article>
  `);
  const find = (selector) => element.querySelector(selector);
  const likeButton = find('.post__like');
  const commentButton = find('.post__comment');
  const avatar = find('.avatar');
  const image = find('.post__image');

  const comments = Comments({
    post,
    user,
    onCount: (count) => {
      find('.post__comment span').textContent = count ? pluralize(count, 'comment') : 'Comment';
    },
  });
  element.append(comments.element);

  const saveEdit = async ({ text, photo }) => {
    const previousImage = post.image;
    const changes = { posting: text };
    if (photo) changes.image = await uploadPhoto('imgPost', user.uid, photo);
    await updatePost(post.id, changes);
    if (photo) await deletePhoto(previousImage);
  };

  // Ownership goes by account id. Two people can have the same name.
  if (post.authorId === user.uid) {
    const tools = createElement(`
      <div class="post__tools">
        <button type="button" class="icon-button" aria-label="Edit post">${icons.edit}</button>
        <button type="button" class="icon-button" aria-label="Delete post">${icons.remove}</button>
      </div>
    `);
    const [editButton, deleteButton] = tools.children;
    editButton.addEventListener('click', () => openEditDialog(post, saveEdit));
    deleteButton.addEventListener('click', () => openDeleteDialog(() => deletePost(post)));
    find('.post__header').append(tools);
  }

  likeButton.addEventListener('click', async () => {
    likeButton.disabled = true;
    try {
      await toggleLike(post, user.uid);
    } catch (error) {
      showToast(getErrorMessage(error));
    } finally {
      likeButton.disabled = false;
    }
  });

  commentButton.addEventListener('click', () => {
    const isOpen = comments.element.hidden;
    comments.element.hidden = !isOpen;
    commentButton.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) comments.input.focus();
  });

  const update = (newPost) => {
    post = newPost;
    find('.post__author').textContent = post.authorName;
    const avatarKey = `${post.authorPhoto} ${post.authorName}`;
    if (avatar.dataset.key !== avatarKey) {
      avatar.dataset.key = avatarKey;
      setAvatar(avatar, post.authorPhoto, post.authorName);
    }
    find('time').textContent = formatDate(post.time);
    if (post.time) find('time').dateTime = new Date(post.time).toISOString();
    find('.post__private').hidden = post.privacy !== 'private';
    find('.post__text').textContent = post.text;
    find('.post__text').hidden = !post.text;
    image.hidden = !post.image;
    if (post.image && image.getAttribute('src') !== post.image) image.src = post.image;
    image.alt = `Photo shared by ${post.authorName}`;
    find('.post__like span').textContent = post.likes.length ? pluralize(post.likes.length, 'like') : 'Like';
    const isLiked = post.likes.includes(user.uid);
    likeButton.setAttribute('aria-pressed', String(isLiked));
  };
  update(post);

  return { element, update, stop: comments.stop };
};
