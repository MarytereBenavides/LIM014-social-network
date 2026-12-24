import { watchSession } from './lib/user/userService.js';
import { changeView, showStartupError } from './viewController/index.js';

const start = () => {
  if (typeof firebase === 'undefined') {
    showStartupError();
    return;
  }

  let user = null;
  let ready = false;
  const render = () => {
    if (ready) changeView(window.location.hash, user);
  };

  watchSession((sessionUser) => {
    ready = true;
    user = sessionUser;
    render();
  });
  window.addEventListener('hashchange', render);
};

start();
