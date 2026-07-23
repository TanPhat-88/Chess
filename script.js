const game = new Chess();
const $status = $("#status");

const onDragStart = (source, piece, position, orientation) => {
  if (game.game_over()) return false;
  if (
    (game.turn() === "w" && piece.search(/^b/) === "-1") ||
    (game.turn() == "b" && piece.search(/^w/) === "-1")
  )
    return false;
};

const onDrop = (source, target) => {
  const move = game.move({
    from: source,
    to: target,
    promotion: "q",
  });
  if (move === null) return "snapback";

  updateStatus();
};

const onSnapEnd = () => {
  board.position(game.fen());
};

const updateStatus = () => {
  const color = game.turn() === "w" ? "White" : "Black";
  if (game.in_checkmate()) $status.html(`Game Over: ${color} won!`);
  else if (game.in_draw()) $status.html(`Game Over: Draw!`);
  else $status.html(`${color} turn`);
};

const config = {
  draggable: true,
  position: "start",
  onDragStart: onDragStart,
  onDrop: onDrop,
  onSnapEnd: onSnapEnd,
};

let board = Chessboard("board", config);
updateStatus();

document.querySelector(".play-again").addEventListener("click", () => {
  game.reset();
  board.start();
  updateStatus();
});

document
  .querySelector(".flip-board")
  .addEventListener("click", () => board.flip());

document.querySelector(".share-pgn").addEventListener("click", () => {
  const pgn = game.pgn();
  const myPGN = document.querySelector(".pgn-bar");
  myPGN.innerText = "Please copy the following PGN: \n" + pgn;
});
