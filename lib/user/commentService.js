const comments = (postId) => firebase.firestore()
  .collection('posts').doc(postId).collection('comments');

export const createComment = (postId, user, text) => comments(postId).add({
  userId: user.uid,
  userName: user.displayName || 'Collector',
  comment: text,
  createdAt: firebase.firestore.FieldValue.serverTimestamp(),
});

export const deleteComment = (postId, commentId) => comments(postId).doc(commentId).delete();

export const watchComments = (postId, onComments, onError) => comments(postId)
  .orderBy('createdAt', 'asc')
  .onSnapshot((snapshot) => {
    onComments(snapshot.docs.map((doc) => ({
      id: doc.id,
      authorId: doc.data().userId,
      authorName: doc.data().userName,
      text: doc.data().comment,
    })));
  }, onError);
