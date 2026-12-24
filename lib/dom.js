// Turns static markup into an element. Anything a person wrote (names, posts, comments)
// must be added afterwards with textContent, never inside this string.
export const createElement = (markup) => {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  return template.content.firstElementChild;
};

// People without a photo get their initial on the brand blue.
const createInitialAvatar = (name) => {
  const [initial = 'F'] = (name || '').match(/[\p{L}\p{N}]/u) || [];
  return `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" fill="#2b2bf3"/>
      <text x="48" y="65" fill="#fff" font-family="sans-serif" font-size="48" font-weight="700" text-anchor="middle">${initial.toUpperCase()}</text>
    </svg>`)}`;
};

export const setAvatar = (image, url, name) => {
  const fallback = createInitialAvatar(name);
  image.onerror = () => {
    image.onerror = null;
    image.src = fallback;
  };
  image.src = url || fallback;
};

let toastTimer;
export const showToast = (message) => {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 4000);
};

// Disables the button while the action runs, so a double click cannot send it twice.
export const runBusy = async (button, busyLabel, action) => {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = busyLabel;
  try {
    return await action();
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
};
