export function handleCardPointerMove(event) {
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const tiltX = ((y / rect.height) - 0.5) * -7;
  const tiltY = ((x / rect.width) - 0.5) * 7;
  card.style.setProperty('--mx', `${x}px`);
  card.style.setProperty('--my', `${y}px`);
  card.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
  card.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
}

export function handleCardPointerLeave(event) {
  const card = event.currentTarget;
  card.style.setProperty('--tilt-x', '0deg');
  card.style.setProperty('--tilt-y', '0deg');
}
