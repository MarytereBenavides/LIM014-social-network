import { createElement, runBusy } from '../lib/dom.js';
import { getErrorMessage } from '../lib/errors.js';
import { icons } from './icons.js';
import PhotoField from './PhotoField.js';

// The native <dialog> already keeps the focus inside, closes with Escape and gives the focus back.
const open = (dialog) => {
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });
  dialog.showModal();
};

// Runs the action, and closes the dialog only if it worked.
const runAndClose = async (dialog, button, busyLabel, action) => {
  const message = dialog.querySelector('.form__message');
  message.textContent = '';
  try {
    await runBusy(button, busyLabel, action);
    dialog.close();
  } catch (error) {
    message.textContent = getErrorMessage(error);
  }
};

export const openDeleteDialog = (onDelete) => {
  const dialog = createElement(`
    <dialog class="dialog" aria-labelledby="deleteTitle">
      <div class="dialog__body">
        <h2 id="deleteTitle">Delete this post?</h2>
        <p>The post and its comments will be deleted. You cannot undo it.</p>
        <p class="form__message" role="alert"></p>
        <div class="dialog__actions">
          <button type="button" class="button button--secondary" data-close>Keep it</button>
          <button type="button" class="button button--danger">Delete</button>
        </div>
      </div>
    </dialog>
  `);
  const button = dialog.querySelector('.button--danger');
  button.addEventListener('click', () => runAndClose(dialog, button, 'Deleting…', onDelete));
  open(dialog);
};

export const openEditDialog = (post, onSave) => {
  const dialog = createElement(`
    <dialog class="dialog" aria-labelledby="editTitle">
      <form class="form" novalidate>
        <div class="dialog__title">
          <h2 id="editTitle">Edit post</h2>
          <button type="button" class="icon-button" aria-label="Close" data-close>${icons.close}</button>
        </div>
        <div class="dialog__body">
          <label for="editText">Text</label>
          <textarea id="editText" name="text" rows="4" maxlength="500" autofocus></textarea>
          <p class="form__message" role="alert"></p>
          <div class="dialog__actions">
            <button type="button" class="button button--secondary" data-close>Cancel</button>
            <button type="submit" class="button">Save</button>
          </div>
        </div>
      </form>
    </dialog>
  `);
  const form = dialog.querySelector('form');
  form.elements.text.value = post.text;
  form.querySelector('.form__message').before(PhotoField({
    id: 'editPhoto',
    label: post.image ? 'Replace the photo' : 'Add a photo',
  }).element);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = form.elements.text.value.trim();
    const photo = form.elements.photo.files[0];
    if (!text && !photo && !post.image) {
      dialog.querySelector('.form__message').textContent = 'Write something or choose a photo.';
      return;
    }
    runAndClose(dialog, form.querySelector('[type="submit"]'), 'Saving…', () => onSave({ text, photo }));
  });
  open(dialog);
};
