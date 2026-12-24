const icon = (path) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${path}</svg>`;

export const icons = {
  home: icon('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'),
  add: icon('<path d="M12 5v14M5 12h14"/>'),
  person: icon('<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-5 8-5s6.5 1 8 5"/>'),
  logout: icon('<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'),
  photo: icon('<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="9" cy="10" r="1.5"/><path d="M5 17l5-4 3 2 3-3 4 4"/>'),
  edit: icon('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'),
  remove: icon('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  lock: icon('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  like: icon('<path d="M12 20S4 15 4 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15 12 20 12 20z"/>'),
  comment: icon('<path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-7l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>'),
};

export const wordmark = `
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="img/wordmark-light.png">
    <img class="wordmark" src="img/wordmark-dark.png" width="480" height="161" alt="Funk-ook">
  </picture>
`;
