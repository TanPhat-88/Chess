const game = new Chess();
const moveAudio = new Audio("audio/move.mp3");
const $status = $("#status");

const STOCKFISH_CDN =
  "https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js";

let stockfish = null;
let isBotThinking = false;
let botLevel = 10;
let playerColor = "w"; // 'w' nếu người chơi cầm Trắng, 'b' nếu cầm Đen
let hintLimit = 3;
let undoLimit = 3;
let isHint = false;
const initStockfish = () => {
  try {
    const workerCode = `importScripts('${STOCKFISH_CDN}');`;
    const blob = new Blob([workerCode], { type: "application/javascript" });
    const workerUrl = URL.createObjectURL(blob);

    stockfish = new Worker(workerUrl);
    URL.revokeObjectURL(workerUrl);

    stockfish.postMessage("uci");
    stockfish.postMessage(`setoption name Skill Level value ${botLevel}`);
    stockfish.postMessage("isready");

    stockfish.onmessage = (event) => {
      const line = event.data;
      console.log(line);
      if (line === "readyok") {
        console.log("✅ Stockfish sẵn sàng!");
        updateStatus();
        checkBotTurn();
      }

      if (line.startsWith("bestmove")) {
        // Nếu Bot vừa hủy nước đi do người chơi bấm "Chơi lại", bỏ qua nước đi này
        if (!isBotThinking) return;
        isBotThinking = false;
        const parts = line.split(" ");
        const bestmove = parts[1];
        if (!bestmove || bestmove === "(none)") {
          updateStatus();
          return;
        }
        const from = bestmove.substring(0, 2);
        const to = bestmove.substring(2, 4);
        const promotion = bestmove.length > 4 ? bestmove[4] : "q";
        if (isHint) {
          isHint = false;
          if (bestmove && bestmove != "(none)") hightlightSquare(from, to);
          else updateStatus();
          isBotThinking = false;
          return;
        }
        game.move({ from, to, promotion });
        board.position(game.fen());
        updateStatus();
      }
    };
  } catch (err) {
    console.error("Lỗi khởi tạo Engine:", err);
  }
};

// To mau hinted square
const hightlightSquare = (from, to) => {
  $("#board .square-55d63").removeClass("hint-square");
  $(`#board .square-${from}`).addClass("hint-square");
  $(`#board .square-${to}`).addClass("hint-square");
};

// Kiem tra nuoc di cua bot
const checkBotTurn = () => {
  if (game.game_over() || isBotThinking) return;

  // Nếu đến lượt Bot đi (khác màu với Người chơi)
  if (game.turn() !== playerColor) {
    isBotThinking = true;
    $status.html("🤖 Stockfish đang suy nghĩ...");
    stockfish.postMessage("position fen " + game.fen());
    stockfish.postMessage("go movetime 1000");
  }
};

// ---------------------------------------------------------------
// GAMEPLAY EVENT HANDLERS
// ---------------------------------------------------------------
const onDragStart = (source, piece) => {
  $("#board .square-55d63").removeClass("hint-square");
  if (game.game_over() || isBotThinking) return false;

  // CHỈ cho phép kéo quân cờ thuộc về Màu của Người Chơi
  if (game.turn() !== playerColor) return false;
  if (playerColor === "w" && piece.startsWith("b")) return false;
  if (playerColor === "b" && piece.startsWith("w")) return false;
};

const onDrop = (source, target) => {
  const move = game.move({
    from: source,
    to: target,
    promotion: "q",
  });

  if (move === null) return "snapback";

  updateStatus();
  // Cập nhật bàn cờ UI ngay lập tức
  board.position(game.fen(), false);

  // Kích hoạt lượt đi của Bot nếu game chưa thúc
  if (!game.game_over()) {
    window.setTimeout(checkBotTurn, 250);
  }
};

const onSnapEnd = () => {
  board.position(game.fen, false);
  moveAudio.play();
};
const updateStatus = () => {
  if (isBotThinking) return;

  const turnColor = game.turn() === "w" ? "Trắng" : "Đen";
  const winnerColor = game.turn() === "w" ? "Đen" : "Trắng";

  if (game.in_checkmate()) {
    $status.html(`🏆 Game Over: ${winnerColor} won by Checkmate!`);
  } else if (game.in_draw()) {
    $status.html(`🤝 Game Over: Draw`);
  } else {
    let text = `Turn of ${turnColor}`;
    if (game.in_check()) text += " — ♔ Check!";
    $status.html(text);
  }
};

// ---------------------------------------------------------------
// KHỞI TẠO BÀN CỜ & BẮT SỰ KIỆN NÚT
// ---------------------------------------------------------------
let board = Chessboard("board", {
  draggable: true,
  position: "start",
  pieceTheme: "img/chesspieces/ocean/{piece}.png",
  onDragStart,
  onDrop,
  onSnapEnd,
});

initStockfish();

document.querySelector(".play-again").addEventListener("click", () => {
  isBotThinking = false;
  if (stockfish) stockfish.postMessage("stop");

  game.reset();
  board.start();
  updateStatus();
  checkBotTurn();
  undo.disabled = false;
  hint.disabled = false;
});

document.querySelector(".flip-board").addEventListener("click", () => {
  board.flip();
  // Đổi phe người chơi khi lật bàn
  playerColor = playerColor === "w" ? "b" : "w";
  checkBotTurn();
});

document.querySelector(".share-pgn").addEventListener("click", () => {
  const pgn = game.pgn();

  document.querySelector(".pgn-bar").innerText =
    "📋Copy the following PGN: \n" + pgn;
});
const undo = document.querySelector(".undo-btn");
undo.addEventListener("click", () => {
  game.undo();
  game.undo();
  board.position(game.fen());
  undoLimit--;
  if (undoLimit === 0) {
    undo.disabled = true;
  }
});

const hint = document.querySelector(".show-hint");
hint.addEventListener("click", () => {
  if (game.game_over() || isBotThinking || game.turn() !== "w") return;
  isHint = true;
  isBotThinking = true;
  stockfish.postMessage("position fen " + game.fen());
  stockfish.postMessage("go movetime 1000");

  hintLimit--;
  if (hintLimit === 0) hint.disabled = true;
});
