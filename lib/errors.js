const WRONG_CREDENTIALS = 'The email or the password is not correct.';

const MESSAGES = {
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/user-not-found': WRONG_CREDENTIALS,
  'auth/wrong-password': WRONG_CREDENTIALS,
  'auth/user-disabled': 'This account is disabled.',
  'auth/email-already-in-use': 'There is already an account with this email.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'There is no connection. Check your network and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
  'permission-denied': 'You do not have permission to do this.',
  unavailable: 'There is no connection. Check your network and try again.',
  'storage/unauthorized': 'You do not have permission to upload this photo.',
  'storage/quota-exceeded': 'Photos cannot be uploaded right now.',
};

export const getErrorMessage = (error) => {
  // Newer Firebase projects answer with this text, which SDK 8 does not map to a code.
  if (error.message?.includes('INVALID_LOGIN_CREDENTIALS')) return WRONG_CREDENTIALS;
  return MESSAGES[error.code] || error.userMessage || 'Something went wrong. Try again.';
};

export const isCancelledPopup = (error) => [
  'auth/popup-closed-by-user', 'auth/cancelled-popup-request',
].includes(error.code);
