// A synthetic turn in a browser that maps @openvez/talk to the local ES module.
import init, { Talk } from '@openvez/talk';

await init();

/** @param {string} locale */
export function example(locale) {
  const talk = new Talk();
  const session = talk.startSession();
  try {
    const board = talk.board(locale);
    session.dispatch({ event: 'select', id: 'water' });
    const { state } = session.dispatch({ event: 'confirm' });
    if (state.phase === 'showing') {
      return board.cards.find((card) => card.id === state.id)?.text;
    }
  } finally {
    session.free();
    talk.free();
  }
}
