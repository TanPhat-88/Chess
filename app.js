// 1. Khởi tạo bộ não cờ vua (chess.js) và bàn cờ
const game = new Chess();
let board = null;

const $status = $("#status");

// 2. Hàm kiểm tra trước khi cho phép kéo quân cờ
function onDragStart(source, piece, position, orientation) {
  // Không cho phép kéo quân nếu game đã kết thúc
  if (game.game_over()) return false;

  // Không cho phép kéo quân cờ của đối phương
  if (
    (game.turn() === "w" && piece.search(/^b/) !== -1) ||
    (game.turn() === "b" && piece.search(/^w/) !== -1)
  ) {
    return false;
  }
}

// 3. Hàm xử lý khi thả quân cờ vào ô mới
function onDrop(source, target) {
  // Thử thực hiện nước đi trong logic của chess.js
  const move = game.move({
    from: source,
    to: target,
    promotion: "q", // Tự động phong cấp thành Hậu (Queen) cho đơn giản
  });

  // Nếu nước đi không hợp lệ (chess.js trả về null), trả quân cờ về vị trí cũ
  if (move === null) return "snapback";

  // Cập nhật lại giao diện trạng thái ván cờ
  updateStatus();
}

// 4. Cập nhật vị trí quân cờ trên bàn cờ sau khi hoàn tất hiệu ứng kéo thả
function onSnapEnd() {
  board.position(game.fen());
}

// 5. Hàm cập nhật trạng thái ván cờ (Kiểm tra Thắng / Hòa / Chiếu)
function updateStatus() {
  let statusText = "";
  const moveColor = game.turn() === "w" ? "Trắng" : "Đen";

  if (game.in_checkmate()) {
    statusText = `Game kết thúc! Bên ${moveColor} bị Chiếu Bí (Checkmate).`;
  } else if (game.in_draw()) {
    statusText = "Game kết thúc! Hòa cờ (Draw).";
  } else {
    statusText = `Lượt đi: Bên ${moveColor}`;
    if (game.in_check()) {
      statusText += ` — đang bị CHIẾU!`;
    }
  }

  $status.html(statusText);
}

// 6. Cấu hình Bàn cờ (chessboard.js)
const config = {
  draggable: true, // Cho phép kéo thả quân cờ
  position: "start", // Vị trí ban đầu
  onDragStart: onDragStart,
  onDrop: onDrop,
  onSnapEnd: onSnapEnd,
};

// Khởi tạo bàn cờ
board = Chessboard("board", config);

// Cập nhật trạng thái ban đầu
updateStatus();

// 7. Xử lý nút Chơi lại
$("#resetBtn").on("click", function () {
  game.reset();
  board.start();
  updateStatus();
});
