const express = require('express'); // 載入 Express 網頁伺服器套件
const http = require('node:http'); // 載入 Node.js HTTP 模組
const path = require('node:path'); // 載入路徑處理模組
const { Server } = require('socket.io'); // 載入即時雙向連線套件
const app = express(); // 建立網頁應用程式
const server = http.createServer(app); // 建立 HTTP 伺服器
const io = new Server(server, { maxHttpBufferSize: 8192 }); // 建立即時連線服務並限制封包大小
const rooms = new Map(); // 儲存所有房間及玩家資料
const colors = ['#fff5eb', '#ffb7cf', '#c5a5ed', '#a5d8ef', '#d6b28e']; // 設定兔子顏色
const MAX_PLAYERS = 10; // 設定每個房間的人數上限
app.use(express.static(path.join(__dirname, 'public'))); // 提供 public 資料夾內的遊戲網頁
io.on('connection', socket => { // 當玩家建立連線時執行
  let room = null; // 記錄玩家目前所在房間
  let lastMove = 0; // 記錄上一次移動時間
  let lastChat = 0; // 記錄上一次聊天時間
  function leave() { // 定義離開房間的處理函式
    if (!room) return; // 尚未加入房間時不處理
    const players = rooms.get(room); // 取得房間玩家清單
    players.delete(socket.id); // 移除離開的玩家
    socket.to(room).emit('playerLeft', socket.id); // 通知其他玩家移除角色
    socket.leave(room); // 離開 Socket.IO 房間
    if (!players.size) rooms.delete(room); // 清除沒有玩家的房間
    room = null; // 清除目前房間紀錄
  } // 結束離開房間函式
  socket.on('joinGame', (data, ack) => { // 接收玩家加入遊戲的請求
    const reply = typeof ack === 'function' ? ack : () => {}; // 確保回覆函式可以安全使用
    if (!data || typeof data !== 'object') return reply({ ok: false }); // 拒絕無效資料
    const code = String(data.room || '').trim().toUpperCase(); // 整理房間代碼
    if (!/^[A-Z0-9]{4,16}$/.test(code)) return reply({ ok: false, error: '房間代碼須為4至16位英數字' }); // 驗證房間代碼
    if (room === code) return reply({ ok: true, id: socket.id, players: [...rooms.get(room).values()] }); // 回覆已加入的房間
    if ((rooms.get(code)?.size || 0) >= MAX_PLAYERS) return reply({ ok: false, error: '房間已滿' }); // 檢查房間人數
    leave(); // 先離開原本的房間
    room = code; // 設定新的房間代碼
    if (!rooms.has(room)) rooms.set(room, new Map()); // 建立尚不存在的房間
    const player = { id: socket.id, name: String(data.name || '兔兔').trim().slice(0, 16) || '兔兔', color: colors.includes(data.color) ? data.color : colors[0], x: 1, y: 0, z: 3, rotation: 0, moving: false }; // 建立玩家初始資料
    rooms.get(room).set(socket.id, player); // 將玩家加入房間清單
    socket.join(room); // 加入即時通訊房間
    reply({ ok: true, id: socket.id, players: [...rooms.get(room).values()] }); // 回傳目前所有玩家資料
    socket.to(room).emit('playerJoined', player); // 通知其他玩家建立新兔子
  }); // 結束加入遊戲事件
  socket.on('playerMove', data => { // 接收玩家移動資料
    if (!room || !data || typeof data !== 'object') return; // 忽略尚未加入或無效的資料
    const now = Date.now(); // 取得目前時間
    if (now - lastMove < 40) return; // 限制移動同步頻率約每秒25次
    const { x, y, z, rotation } = data; // 讀取座標及方向
    if (![x, y, z, rotation].every(Number.isFinite)) return; // 拒絕非有效數字
    if (Math.abs(x) > 200 || Math.abs(z) > 200 || Math.abs(y) > 20) return; // 限制座標在基本世界範圍內
    lastMove = now; // 更新移動時間
    const player = rooms.get(room).get(socket.id); // 取得目前玩家資料
    Object.assign(player, { x, y, z, rotation: Math.atan2(Math.sin(rotation), Math.cos(rotation)), moving: data.moving === true }); // 更新位置及移動狀態
    socket.to(room).emit('playerMoved', player); // 將移動資料傳給同房間的其他玩家
  }); // 結束移動事件
  socket.on('chatMessage', message => { // 接收聊天訊息
    if (!room || typeof message !== 'string' || Date.now() - lastChat < 700) return; // 驗證訊息並限制發送頻率
    const text = message.trim().slice(0, 200); // 限制訊息長度
    if (!text) return; // 忽略空白訊息
    lastChat = Date.now(); // 更新聊天時間
    const player = rooms.get(room).get(socket.id); // 取得發送者資料
    io.to(room).emit('chatMessage', { id: socket.id, name: player.name, text }); // 廣播聊天訊息至同房間
  }); // 結束聊天事件
  socket.on('leaveGame', leave); // 接收主動離開房間事件
  socket.on('disconnect', leave); // 斷線時自動移除玩家
}); // 結束連線事件
const PORT = process.env.PORT || 3000; // 設定伺服器連接埠
server.listen(PORT, '0.0.0.0', () => console.log(`遊戲伺服器已啟動：http://localhost:${PORT}`)); // 啟動伺服器
