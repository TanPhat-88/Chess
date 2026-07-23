const game = new Chess();
const $status = $("#status");

// 1. CẤU HÌNH STOCKFISH ENGINE
const stockfish = new Worker("stockfish.js");
let botLevel = 10;

stockfish.postMessage("uci");
stockfish.postMessage(`setoption name Skill Level value ${botLevel}`);

// Lắng nghe câu trả lời từ Stockfish
stockfish.onmessage = (event) => {
  const line = event.data;

  if (line.startsWith("bestmove")) {
    const bestmove = line.split(" ")[1];
    if (!bestmove || bestmove === "(none)") return; // Tránh lỗi nếu game kết thúc

    const from = bestmove.substring(0, 2);
    const to = bestmove.substring(2, 4);
    const promotion = bestmove.length > 4 ? bestmove.substring(4, 5) : "q";

    game.move({
      from: from,
      to: to,
      promotion: promotion,
    });

    board.position(game.fen());
    updateStatus();
  }
};

// Hàm yêu cầu Bot tính toán nước đi
const makeBotMove = () => {
  stockfish.postMessage("position fen " + game.fen());
  stockfish.postMessage("go movetime 1000");
};

// 2. CÁC HÀM XỬ LÝ GAME
const onDragStart = (source, piece, position, orientation) => {
  if (game.game_over()) return false;

  // Chỉ cho nhấc quân cờ tương ứng với lượt đi (Đã sửa lỗi -1)
  if (
    (game.turn() === "w" && piece.search(/^b/) !== -1) ||
    (game.turn() === "b" && piece.search(/^w/) !== -1)
  ) {
    return false;
  }
};

const onDrop = (source, target) => {
  const move = game.move({
    from: source,
    to: target,
    promotion: "q",
  });

  if (move === null) return "snapback";

  updateStatus();

  // Nếu người chơi đi xong và chưa kết thúc game -> Gọi Bot
  if (!game.game_over() && game.turn() === "b") {
    window.setTimeout(makeBotMove, 250);
  }
};

const onSnapEnd = () => {
  board.position(game.fen());
};

const updateStatus = () => {
  const turnColor = game.turn() === "w" ? "White" : "Black";
  const winnerColor = game.turn() === "w" ? "Black" : "White";

  if (game.in_checkmate()) {
    $status.html(`Game Over: ${winnerColor} won by Checkmate!`);
  } else if (game.in_draw()) {
    $status.html(`Game Over: Draw!`);
  } else {
    let statusText = `${turnColor}'s turn`;
    if (game.in_check()) {
      statusText += ` (Check!)`;
    }
    $status.html(statusText);
  }
};

// 3. KHỞI TẠO BÀN CỜ
const config = {
  draggable: true,
  position: "start",
  pieceTheme: "https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png",
  onDragStart: onDragStart,
  onDrop: onDrop,
  onSnapEnd: onSnapEnd,
};

let board = Chessboard("board", config);
updateStatus();

// 4. BẮT SỰ KIỆN NÚT BẤM
document.querySelector(".play-again").addEventListener("click", () => {
  stockfish.postMessage("stop"); // Dừng bot nếu đang suy nghĩ
  game.reset();
  board.start();
  updateStatus();

  const myPGN = document.querySelector(".pgn-bar");
  if (myPGN) myPGN.innerText = "";
});

document
  .querySelector(".flip-board")
  .addEventListener("click", () => board.flip());

document.querySelector(".share-pgn").addEventListener("click", () => {
  const pgn = game.pgn();
  const myPGN = document.querySelector(".pgn-bar");
  myPGN.innerText =
    "Please copy the following PGN: \n" + (pgn || "No moves yet!");
});
