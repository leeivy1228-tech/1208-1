import * as THREE from 'three'; // 匯入 Three.js 函式庫
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'; // 匯入滑鼠旋轉與平移控制器
import { buildScene } from './scene.js'; // 匯入小鎮場景建構函式
const scene=new THREE.Scene(); // 建立三維場景
scene.background=new THREE.Color(0x91cbd4); // 設定淡藍背景
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,300); // 建立透視攝影機
const target=new THREE.Vector3(-6,0,-6); // 設定三座島的視覺中心
let viewSize=58; // 設定初始攝影機距離作為縮放變數
camera.position.copy(target).add(new THREE.Vector3(1,.92,1).normalize().multiplyScalar(viewSize)); // 從右上方斜俯視場景
const renderer=new THREE.WebGLRenderer({antialias:true}); // 建立抗鋸齒渲染器
renderer.setSize(innerWidth,innerHeight); // 設定畫面尺寸
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); // 設定清晰度並限制效能負擔
renderer.shadowMap.enabled=true; // 啟用陰影
renderer.shadowMap.type=THREE.PCFSoftShadowMap; // 使用柔和陰影
renderer.toneMapping=THREE.ACESFilmicToneMapping; // 設定柔和色調映射
renderer.toneMappingExposure=1.2; // 設定曝光亮度
document.body.appendChild(renderer.domElement); // 將三維畫布加入網頁
const controls=new OrbitControls(camera,renderer.domElement); // 建立滑鼠控制器
controls.target.copy(target); // 設定旋轉中心
controls.enableDamping=true; // 啟用平滑旋轉
controls.enableZoom=false; // 停用內建縮放以使用自訂 viewSize
controls.maxPolarAngle=Math.PI*.48; // 限制攝影機不穿入水面
controls.update(); // 更新初始攝影機方向
renderer.domElement.addEventListener('wheel',event=>{ // 監聽滑鼠滾輪
  event.preventDefault(); // 避免網頁預設捲動
  viewSize=THREE.MathUtils.clamp(viewSize*Math.exp(event.deltaY*.001),15,105); // 改變 viewSize 並限制縮放範圍
  const direction=camera.position.clone().sub(controls.target).normalize(); // 保留目前攝影機方向
  camera.position.copy(controls.target).addScaledVector(direction,viewSize); // 依 viewSize 改變攝影機距離
  controls.update(); // 更新攝影機控制器
},{passive:false}); // 允許阻止預設滾動行為
scene.add(new THREE.HemisphereLight(0xfff8e9,0x9aafbd,2.1)); // 加入柔和天空與地面環境光
const sun=new THREE.DirectionalLight(0xfff1d6,2.4); // 建立暖色方向光
sun.position.set(-15,32,18); // 設定光源位置
sun.target.position.copy(target); // 讓光源照向小鎮中心
sun.castShadow=true; // 啟用方向光陰影
sun.shadow.mapSize.set(4096,4096); // 設定陰影貼圖解析度
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.5,far:100}); // 設定陰影覆蓋範圍
sun.shadow.normalBias=.035; // 降低模型表面的陰影瑕疵
sun.shadow.radius=4; // 設定陰影柔化半徑
scene.add(sun,sun.target); // 將光源與照射目標加入場景
const town=buildScene(scene); // 建立三座島嶼及移動角色
const raycaster=new THREE.Raycaster(); // 建立滑鼠射線
const pointer=new THREE.Vector2(); // 儲存滑鼠標準化座標
let down=null; // 儲存按下滑鼠的位置
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===0)down=[e.clientX,e.clientY];}); // 記錄左鍵起點
renderer.domElement.addEventListener('pointerup',e=>{ // 判斷點擊或拖曳
  if(e.button!==0||!down)return; // 忽略其他按鍵
  const distance=Math.hypot(e.clientX-down[0],e.clientY-down[1]); down=null; // 計算滑鼠移動距離
  if(distance>5)return; // 拖曳時只旋轉攝影機
  pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2); // 轉換滑鼠座標
  raycaster.setFromCamera(pointer,camera); // 從攝影機投射射線
  const point=new THREE.Vector3(); // 建立地面交點
  if(raycaster.ray.intersectPlane(town.ground,point))document.querySelector('#status').textContent=town.goTo(point)?'兔兔正在前往目的地！':'請點擊可行走的平台或橋面'; // 尋路並顯示操作結果
}); // 結束點擊事件
const clock=new THREE.Clock(); // 建立動畫計時器
function animate(){ // 建立動畫主迴圈
  requestAnimationFrame(animate); // 要求瀏覽器繪製下一幀
  town.update(clock.getElapsedTime()); // 更新行人與自行車位置
  updateOnline(); // 更新其他玩家與網路同步
  controls.update(); // 更新滑鼠控制器
  renderer.render(scene,camera); // 渲染三維場景
} // 結束動畫主迴圈

window.addEventListener('resize',()=>{ // 監聽視窗尺寸變化
  camera.aspect=innerWidth/innerHeight; // 更新攝影機長寬比
  camera.updateProjectionMatrix(); // 更新透視投影矩陣
  renderer.setSize(innerWidth,innerHeight); // 更新畫布尺寸
}); // 結束視窗事件

const socket=window.io(); // 連接同一台遊戲伺服器
const peers=new Map(); // 儲存其他玩家的模型
let joined=false,lastSent=0,joinData=null; // 記錄連線狀態與同步時間
const $=id=>document.getElementById(id); // 快速取得網頁元素
function tint(model,color){ // 設定兔兔毛色
  model.traverse(m=>{if(m.isMesh&&[0xfff7ee,0xfff9f4].includes(m.material.color.getHex())){m.material=m.material.clone();m.material.color.set(color);}}); // 只替換毛色並保留五官
} // 結束毛色設定
const template=town.rabbit.clone(true); // 保存原始兔子模型
function remove(id){ // 移除離線玩家
  const p=peers.get(id);if(p){scene.remove(p.model);p.label.material.map.dispose();p.label.material.dispose();peers.delete(id);} // 清除模型及名稱材質
} // 結束移除函式
function upsert(data){ // 新增或更新其他玩家
  if(data.id===socket.id)return; // 不重複建立自己的角色
  if(!peers.has(data.id)){ // 判斷是否需要建立新模型
    const model=template.clone(true);tint(model,data.color);scene.add(model);model.position.set(data.x,data.y,data.z); // 建立彩色兔子
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const ctx=canvas.getContext('2d'); // 建立名稱貼圖
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,512,96);ctx.fillStyle='#49394e';ctx.font='bold 40px sans-serif';ctx.textAlign='center';ctx.fillText(data.name,256,62,490); // 繪製玩家暱稱
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),depthTest:false}));label.position.y=2.5;label.scale.set(2.5,.47,1);model.add(label); // 加入浮動名稱
    peers.set(data.id,{model,label,data}); // 儲存玩家模型
  } // 結束新模型建立
  peers.get(data.id).data=data; // 更新目標座標
  $('connection').textContent='房間 '+joinData.room+'｜'+(peers.size+1)+' 人'; // 更新人數
} // 結束玩家更新
function join(){ // 發送加入房間請求
  socket.emit('joinGame',joinData,res=>{ // 等待伺服器回覆
    if(!res.ok){$('connection').textContent=res.error||'加入失敗';return;} // 顯示錯誤
    for(const id of peers.keys())remove(id);joined=true; // 清除舊房間角色
    town.rabbit.traverse(m=>{if(m.isMesh&&m.userData.originalColor!==undefined){m.material=m.material.clone();m.material.color.setHex(m.userData.originalColor);}}); // 還原原始毛色
    tint(town.rabbit,joinData.color);res.players.forEach(upsert);$('connection').textContent='房間 '+joinData.room+'｜'+(peers.size+1)+' 人'; // 更新房間資訊
  }); // 結束伺服器回覆
} // 結束加入函式
town.rabbit.traverse(m=>{if(m.isMesh)m.userData.originalColor=m.material.color.getHex();}); // 保存原始材質顏色
$('join').onsubmit=e=>{e.preventDefault();joinData={name:$('nick').value,room:$('room').value.trim().toUpperCase(),color:$('color').value};join();}; // 提交房間表單
socket.on('connect',()=>{if(joinData)join();}); // 重新連線後自動加入
socket.on('disconnect',()=>{joined=false;for(const id of peers.keys())remove(id);$('connection').textContent='連線中斷';}); // 處理斷線
socket.on('playerJoined',upsert);socket.on('playerMoved',upsert); // 接收其他玩家資訊
socket.on('playerLeft',id=>{remove(id);$('connection').textContent='房間 '+joinData.room+'｜'+(peers.size+1)+' 人';}); // 更新離線玩家與人數
$('chat').onsubmit=e=>{e.preventDefault();if(joined){socket.emit('chatMessage',$('message').value);$('message').value='';}}; // 傳送聊天訊息
socket.on('chatMessage',data=>{const line=document.createElement('div');line.textContent=data.name+'：'+data.text;$('messages').append(line);while($('messages').children.length>50)$('messages').firstChild.remove();$('messages').scrollTop=$('messages').scrollHeight;}); // 安全顯示聊天文字
function updateOnline(){ // 每幀更新多人連線
  const now=performance.now(); // 取得目前時間
  if(joined&&now-lastSent>60){const p=town.rabbit.position;socket.emit('playerMove',{x:p.x,y:p.y,z:p.z,rotation:town.rabbit.rotation.y,moving:town.isMoving()});lastSent=now;} // 定期傳送本機位置
  for(const {model,data} of peers.values()){model.position.lerp(new THREE.Vector3(data.x,data.y,data.z),.2);model.rotation.y=data.rotation;model.children[0].position.y=data.moving?Math.abs(Math.sin(now*.012))*.13:0;} // 平滑呈現遠端兔子移動
} // 結束多人更新
animate(); // 所有連線設定完成後啟動動畫
