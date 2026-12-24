const MAX_SIZE = 5 * 1024 * 1024;

const photoError = (userMessage) => Object.assign(new Error(userMessage), { userMessage });

export const checkPhoto = (file) => {
  if (!file.type.startsWith('image/')) throw photoError('Choose an image file.');
  if (file.size > MAX_SIZE) throw photoError('Choose an image smaller than 5 MB.');
};

// One folder per person and a unique name, so two files called "photo.jpg" never overwrite each other.
export const uploadPhoto = async (folder, uid, file) => {
  checkPhoto(file);
  const extension = file.name.includes('.') ? `.${file.name.split('.').pop().toLowerCase()}` : '';
  const snapshot = await firebase.storage().ref()
    .child(`${folder}/${uid}/${Date.now()}${extension}`)
    .put(file, { contentType: file.type });
  return snapshot.ref.getDownloadURL();
};

// The file is secondary: if it cannot be removed, the post is still deleted.
export const deletePhoto = async (url) => {
  if (!url) return;
  try {
    await firebase.storage().refFromURL(url).delete();
  } catch (error) {
    console.warn('The photo file could not be removed', error);
  }
};
