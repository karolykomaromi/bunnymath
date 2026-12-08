// Color the active progress dot as soon as an answer is selected. The game
// advances its internal question index after the feedback delay, so this also
// preserves the final question's result while the completion view is shown.
document.querySelector('#answers').addEventListener('click', (event) => {
  const button = event.target.closest('.answer');
  if (!button || button.disabled) return;

  const equation = document.querySelector('#equation').textContent;
  const numbers = equation.match(/\d+/g);
  const currentDot = document.querySelector('#dots .dot.current');
  if (!numbers || numbers.length < 2 || !currentDot) return;

  const correctAnswer = Number(numbers[0]) * Number(numbers[1]);
  currentDot.classList.remove('current');
  currentDot.classList.add(Number(button.textContent) === correctAnswer ? 'done' : 'incorrect');
}, true);
