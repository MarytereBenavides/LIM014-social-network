import Header from '../view/Header.js';
import Home from '../view/Home.js';
import NotFound from '../view/NotFound.js';
import Profile from '../view/Profile.js';
import RecoverPassword from '../view/RecoverPassword.js';
import SignIn from '../view/SignIn.js';
import SignUp from '../view/SignUp.js';
import { createElement } from '../lib/dom.js';

const guestRoutes = {
  '': { title: 'Sign in', view: SignIn },
  '#/Register': { title: 'Sign up', view: SignUp },
  '#/RecoverPassword': { title: 'Recover password', view: RecoverPassword },
};

const memberRoutes = {
  '#/Home': { title: 'Home', view: Home },
  '#/Profile': { title: 'Profile', view: Profile },
};

const notFound = { title: 'Page not found', view: NotFound };

// Every view may register functions to run when the person leaves it,
// so no Firestore listener outlives the screen that opened it.
let cleanups = [];

const redirect = (hash) => {
  window.location.hash = hash;
};

export const changeView = (hash, user) => {
  if (user && hash in guestRoutes) {
    redirect('#/Home');
    return;
  }
  if (!user && hash in memberRoutes) {
    redirect('');
    return;
  }

  cleanups.forEach((cleanup) => cleanup());
  cleanups = [];

  const route = memberRoutes[hash] || guestRoutes[hash] || notFound;
  const root = document.getElementById('root');
  root.replaceChildren();
  if (user) root.append(Header({ user, hash }));
  root.append(route.view({ user, onLeave: (cleanup) => cleanups.push(cleanup) }));

  document.title = `${route.title} | Funk-ook`;
  window.scrollTo(0, 0);
};

export const showStartupError = () => {
  document.getElementById('root').replaceChildren(createElement(`
    <main class="message-page">
      <h1>Funk-ook could not start</h1>
      <p>Check your connection and reload the page.</p>
    </main>
  `));
};
