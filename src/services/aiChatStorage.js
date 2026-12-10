export function getAIChatStorageKey(user) {
  if (!user || !user.role) return null;
  const identity = user.id || user.email;
  return identity ? `pharmaflow_ai_chat_${user.role}_${identity}` : null;
}

export function clearAIChatStorage(storageKey) {
  if (!storageKey) return;
  try {
    sessionStorage.removeItem(storageKey);
  } catch (error) {
    console.warn('Unable to clear the saved PharmaFlow assistant chat.', error);
  }
}
