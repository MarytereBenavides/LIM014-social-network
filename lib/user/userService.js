const auth = () => firebase.auth();

// Only people with a verified email count as signed in. The callback runs when that person
// changes, not on every token refresh, so a screen is never redrawn while someone is typing.
export const watchSession = (callback) => {
  let currentUid;
  return auth().onAuthStateChanged((user) => {
    const member = user && user.emailVerified ? user : null;
    const uid = member ? member.uid : null;
    if (uid === currentUid) return;
    currentUid = uid;
    callback(member);
  });
};

export const updateUser = (displayName, photoURL) => auth().currentUser
  .updateProfile({ displayName, photoURL });

export const signUp = async ({ name, email, password, uploadAvatar }) => {
  const { user } = await auth().createUserWithEmailAndPassword(email, password);
  let photoSaved = true;
  let photoURL = '';
  try {
    photoURL = await uploadAvatar(user.uid);
  } catch {
    // The account already exists at this point, so finish without the photo and say so.
    photoSaved = false;
  }
  await updateUser(name, photoURL);
  await user.sendEmailVerification();
  await auth().signOut();
  return { photoSaved };
};

export const signIn = async (email, password) => {
  const { user } = await auth().signInWithEmailAndPassword(email, password);
  if (user.emailVerified) return { verified: true };

  let emailSent = true;
  try {
    await user.sendEmailVerification();
  } catch {
    emailSent = false;
  }
  await auth().signOut();
  return { verified: false, emailSent };
};

export const signInGoogle = () => auth()
  .signInWithPopup(new firebase.auth.GoogleAuthProvider());

export const recoverPassword = async (email) => {
  try {
    await auth().sendPasswordResetEmail(email);
  } catch (error) {
    // Do not reveal which emails have an account.
    if (error.code !== 'auth/user-not-found') throw error;
  }
};

export const signOut = () => auth().signOut();
