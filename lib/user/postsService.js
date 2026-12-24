import { parseLegacyDate } from '../format.js';
import { deletePhoto } from './photoService.js';

const posts = () => firebase.firestore().collection('posts');

const toPost = (doc) => {
  // "estimate" gives a new post a date before the server confirms it.
  const data = doc.data({ serverTimestamps: 'estimate' });
  return {
    id: doc.id,
    authorId: data.id,
    authorName: data.user,
    authorPhoto: data.userImg,
    text: data.posting,
    image: data.image,
    likes: data.likes || [],
    privacy: data.privacy || 'public',
    time: data.createdAt ? data.createdAt.toMillis() : parseLegacyDate(data.date),
  };
};

export const createPost = (user, { text, privacy, image }) => posts().add({
  id: user.uid,
  user: user.displayName || 'Collector',
  userImg: user.photoURL || '',
  posting: text,
  image: image || '',
  privacy,
  likes: [],
  createdAt: firebase.firestore.FieldValue.serverTimestamp(),
});

// Reads public posts plus the person's own ones. They are two queries because the security
// rules reject any query that could return somebody else's private post.
export const watchPosts = (uid, onPosts, onError) => {
  const results = { public: null, own: null };

  const listen = (key, query) => query.onSnapshot((snapshot) => {
    results[key] = snapshot.docs.map(toPost);
    if (!results.public || !results.own) return;
    const unique = new Map([...results.public, ...results.own].map((post) => [post.id, post]));
    onPosts([...unique.values()].sort((a, b) => b.time - a.time));
  }, onError);

  const stops = [
    listen('public', posts().where('privacy', '==', 'public')),
    listen('own', posts().where('id', '==', uid)),
  ];
  return () => stops.forEach((stop) => stop());
};

export const updatePost = (id, changes) => posts().doc(id).update(changes);

export const deletePost = async (post) => {
  const reference = posts().doc(post.id);
  const comments = await reference.collection('comments').get();
  const batch = firebase.firestore().batch();
  comments.docs.forEach((comment) => batch.delete(comment.ref));
  batch.delete(reference);
  await batch.commit();
  await deletePhoto(post.image);
};

// arrayUnion and arrayRemove run on the server, so likes given at the same time are all kept.
export const toggleLike = (post, uid) => {
  const { arrayUnion, arrayRemove } = firebase.firestore.FieldValue;
  const change = post.likes.includes(uid) ? arrayRemove(uid) : arrayUnion(uid);
  return updatePost(post.id, { likes: change });
};

export const updateAuthorInPosts = async (user) => {
  const ownPosts = await posts().where('id', '==', user.uid).get();
  const batch = firebase.firestore().batch();
  ownPosts.docs.forEach((doc) => batch.update(doc.ref, {
    user: user.displayName,
    userImg: user.photoURL || '',
  }));
  await batch.commit();
};
