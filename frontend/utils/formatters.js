export function formatTimestamp(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function getCategoryLabel(categoryId, categories) {
  const found = categories.find((c) => c.id === categoryId);
  return found ? found.label : categoryId;
}
