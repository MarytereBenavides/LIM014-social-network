// The same app with sample posts and no server. Everything resets when the page reloads.
import { features } from '../config/features.js';
import { showToast } from '../lib/dom.js';
import { createFakeFirebase } from './fakeFirebase.js';

features.privatePosts = true;

const HOUR = 60 * 60 * 1000;
const backend = createFakeFirebase({ createUrl: (path, file) => URL.createObjectURL(file) });
const hoursAgo = (hours) => backend.timestamp(Date.now() - hours * HOUR);
const me = backend.createAccount({
  email: 'demo@example.com', password: 'demo123', displayName: 'Demo Collector', emailVerified: true,
});

const addPost = (id, hours, data) => backend.addDocument(`posts/${id}`, {
  id: me.uid,
  user: me.displayName,
  userImg: '',
  image: '',
  likes: [],
  privacy: 'public',
  createdAt: hoursAgo(hours),
  ...data,
});

addPost('garden', 2, {
  posting: 'She survived the garden photo shoot. Next stop, the top shelf.',
  image: 'img/funkoLogoSignIn.jpg',
  likes: ['luis', 'rosa'],
});
addPost('trade', 9, {
  id: 'luis',
  user: 'Luis Paz',
  posting: 'Looking for Baby Yoda. Does anyone have one to trade?',
  likes: ['rosa'],
});
addPost('moving', 30, {
  id: 'rosa',
  user: 'Rosa Vega',
  posting: 'Moving day. All of them fit in one box, somehow.',
  image: 'img/FunkoHome.jpg',
  likes: ['luis', me.uid],
});
addPost('wishlist', 52, {
  posting: 'Wishlist: Captain America, Hopper, Ariel.',
  privacy: 'private',
});
backend.addDocument('posts/trade/comments/first', {
  userId: 'rosa', userName: 'Rosa Vega', comment: 'I have two. Write to me!', createdAt: hoursAgo(8),
});

backend.setCurrentUser(me);
window.firebase = backend.sdk;
showToast('Demo with sample posts. Nothing you do here is saved.');
