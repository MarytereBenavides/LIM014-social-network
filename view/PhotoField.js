import { createElement } from '../lib/dom.js';
import { icons } from './icons.js';

// A file input with a preview. The native input stays in the form, so reset() and the
// keyboard keep working.
export default ({ id, label, compact = false }) => {
  const element = createElement(`
    <div class="photo-field">
      <input type="file" class="visually-hidden" name="photo" accept="image/*">
      <label class="photo-field__button">${icons.photo}<span></span></label>
      <div class="photo-field__preview" hidden>
        <img alt="Photo you chose">
        <button type="button" class="icon-button" aria-label="Remove photo">${icons.close}</button>
      </div>
    </div>
  `);
  const input = element.querySelector('input');
  const preview = element.querySelector('.photo-field__preview');
  const image = preview.querySelector('img');
  input.id = id;
  element.querySelector('label').htmlFor = id;
  element.querySelector('label span').textContent = label;
  element.classList.toggle('photo-field--compact', compact);

  const refresh = () => {
    if (image.src) URL.revokeObjectURL(image.src);
    image.removeAttribute('src');
    const [file] = input.files;
    preview.hidden = !file;
    if (file) image.src = URL.createObjectURL(file);
  };

  input.addEventListener('change', refresh);
  element.querySelector('button').addEventListener('click', () => {
    input.value = '';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.focus();
  });

  return { element, refresh };
};
