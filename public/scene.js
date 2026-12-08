import * as THREE from 'three'; // 匯入 Three.js 三維函式庫
export function buildScene(scene) { // 建立小鎮場景並回傳動畫更新函式
  const actors = []; // 儲存所有移動角色
  const material = color => new THREE.MeshStandardMaterial({color, roughness: 0.85}); // 建立柔和霧面材質
  function mesh(geometry,color,x,y,z,parent=scene) { // 建立可投射陰影的模型
    const m = new THREE.Mesh(geometry, typeof color === 'number' ? material(color) : color); // 建立網格與材質
    m.position.set(x,y,z); // 設定模型位置
    m.castShadow = true; // 啟用投射陰影
    m.receiveShadow = true; // 啟用接收陰影
    parent.add(m); // 加入指定群組
    return m; // 回傳模型
  } // 結束模型函式
  const box=(x,y,z,w,h,d,c,p)=>mesh(new THREE.BoxGeometry(w,h,d),c,x,y,z,p); // 建立方塊
  const cylinder=(x,y,z,r,h,c,p)=>mesh(new THREE.CylinderGeometry(r,r,h,12),c,x,y,z,p); // 建立圓柱
  const sphere=(x,y,z,r,c,p)=>mesh(new THREE.IcosahedronGeometry(r,1),c,x,y,z,p); // 建立低多邊形球體
  const canvas=document.createElement('canvas'); // 建立警示條紋畫布
  canvas.width=128; canvas.height=64; // 設定紋理解析度
  const ctx=canvas.getContext('2d'); // 取得畫布繪圖工具
  ctx.fillStyle='#e8b83e'; ctx.fillRect(0,0,128,64); // 填入黃色底色
  ctx.fillStyle='#343536'; // 設定黑色條紋
  for(let x=-64;x<192;x+=32){ // 重複繪製斜條紋
    ctx.beginPath(); ctx.moveTo(x,64); ctx.lineTo(x+15,64); ctx.lineTo(x+79,0); ctx.lineTo(x+64,0); ctx.fill(); // 繪製斜四邊形
  } // 結束條紋迴圈
  const tex=new THREE.CanvasTexture(canvas); // 將畫布轉為三維紋理
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(5,1); tex.colorSpace=THREE.SRGBColorSpace; // 設定重複與色彩空間
  const stripe=new THREE.MeshStandardMaterial({map:tex}); // 建立黃黑警示材質
  const water=box(0,-1.15,0,180,.3,180,0x91cbd4); // 建立淡藍水面
  water.castShadow=false; // 水面不投射陰影
  for(let i=0;i<85;i++){ // 建立水面細小波紋
    const x=Math.sin(i*127.1)*48,z=Math.cos(i*311.7)*48; // 產生固定分布的位置
    const wave=box(x,-.985,z,1.2+(i%4)*.4,.012,.045,0xc4e6e8); // 建立淡色波紋
    wave.castShadow=false; // 波紋不投射陰影
  } // 結束波紋迴圈
  function island(x,z,color){ // 建立方形島嶼
    box(x,-.48,z,12,.9,12,0xa5a29a); // 建立平台底座
    box(x,-.18,z,12.03,.32,12.03,[stripe,stripe,material(color),material(color),stripe,stripe]); // 建立四側警示條紋
    box(x,-.045,z,12,.09,12,color); // 建立平台表面
  } // 結束島嶼函式
  island(0,0,0xe3dac6); island(-18,0,0xa9ce83); island(0,-18,0xd9c2e4); // 建立三座方形平台
  function bridge(x,z,rotation){ // 建立連接平台的橋梁
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rotation; scene.add(g); // 設定橋梁群組位置與方向
    box(0,-.14,0,6,.28,2.6,0x50575c,g); // 建立深灰色橋面
    for(let i=-2.75;i<3;i+=.5)box(i,.008,0,.025,.02,2.55,0x798187,g); // 建立橋面分隔線
    for(const s of [-1,1]){ // 建立兩側黃色欄杆
      box(0,.78,s*1.22,6,.1,.1,0xe8b82f,g); // 建立上方扶手
      box(0,.37,s*1.22,6,.065,.065,0xe8b82f,g); // 建立下方橫桿
      for(let i=-2.9;i<=3;i+=.95)box(i,.39,s*1.22,.09,.78,.09,0xe8b82f,g); // 建立直立欄杆
    } // 結束欄杆迴圈
  } // 結束橋梁函式
  bridge(-9,0,0); bridge(0,-9,Math.PI/2); // 連接三座平台
  function tree(x,z,purple=false){ // 建立三顆多面球組成的樹木
    cylinder(x,.65,z,.19,1.3,0x80604b); // 建立圓柱樹幹
    const c=purple?[0xa77ac7,0xc49bdf,0x9367b7]:[0x83b46b,0xa6cc79,0x719d58]; // 選擇綠色或紫色樹冠
    sphere(x,1.65,z,.91,c[0]); // 建立主要樹冠
    sphere(x-.47,1.55,z+.18,.63,c[1]); // 建立左側樹冠
    sphere(x+.35,1.94,z-.16,.49,c[2]); // 建立上方小樹冠
  } // 結束樹木函式
  function bench(x,z,r=0){ // 建立木製長椅
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=r; scene.add(g); // 設定長椅位置
    for(const s of [-1,1])box(s*.65,.23,0,.12,.46,.48,0x53595b,g); // 建立椅腳
    box(0,.49,0,1.65,.13,.56,0xb78050,g); // 建立座面
    box(0,.82,-.25,1.65,.42,.1,0xb78050,g); // 建立椅背
  } // 結束長椅函式
  function lamp(x,z){ // 建立路燈
    cylinder(x,.95,z,.065,1.9,0x49585b); // 建立燈柱
    box(x,1.95,z,.34,.17,.34,0xffe6a3); // 建立暖色燈罩
    box(x,2.06,z,.39,.06,.39,0x657174); // 建立燈罩頂部
  } // 結束路燈函式
  for(const [x,z] of [[0,0],[-18,0],[0,-18]]){ // 在三座島上配置公共設施
    tree(x-4.7,z-4.5); tree(x+4.6,z+4.5,true); tree(x-4.6,z+4.5); tree(x+4.5,z-4.5,true); // 配置綠紫樹木
    bench(x+2,z+4.7); bench(x-4.7,z-2,Math.PI/2); // 配置長椅
    lamp(x+4.7,z-2); lamp(x-2,z+4.7); // 配置路燈
  } // 結束設施配置
  for(let i=-5;i<=5;i++){ // 建立中央廣場磁磚線
    box(i,.006,0,.025,.012,12,0xc9c0ad); box(0,.007,i,12,.012,.025,0xc9c0ad); // 建立橫縱格線
  } // 結束磁磚迴圈
  box(-18,.015,0,7,.03,4.5,0x608b62); // 建立公園球場
  for(const z of [-2.2,2.2])box(-18,.04,z,7,.02,.05,0xffffff); // 建立球場長邊白線
  for(const x of [-21.5,-18,-14.5])box(x,.04,0,.05,.02,4.5,0xffffff); // 建立球場短邊與中線
  const ring=mesh(new THREE.TorusGeometry(.65,.025,8,32),0xffffff,-18,.05,0); ring.rotation.x=-Math.PI/2; // 建立球場中央圓圈
  box(0,1.15,-20.5,6,2.3,3,0xf4e5cf); // 建立紫色島嶼上的小屋
  box(0,2.4,-20.5,6.4,.28,3.4,0x9977bd); // 建立紫色屋頂
  for(let i=-2;i<=2;i++)box(i,1.55,-18.98,.55,.65,.05,0x8ebacb); // 建立小屋窗戶
  box(0,.55,-18.96,.7,1.1,.06,0x8b6954); // 建立小屋門口
  function rod(a,b,r,c,p){ // 建立連接兩點的圓柱
    const v=new THREE.Vector3().subVectors(b,a); // 計算兩點方向
    const m=cylinder(0,0,0,r,v.length(),c,p); // 建立對應長度的圓柱
    m.position.copy(a).add(b).multiplyScalar(.5); // 放置於兩點中間
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()); // 旋轉至指定方向
    return m; // 回傳圓柱
  } // 結束連桿函式
  function person(route,color,bike=false,offset=0){ // 建立行人或自行車騎士
    const g=new THREE.Group(); scene.add(g); // 建立角色群組
    const body=new THREE.Group(); g.add(body); // 建立人體群組
    body.position.y=bike?.43:0; // 調整騎士坐姿高度
    sphere(0,1.12,0,.23,0xeac19b,body); // 建立頭部
    sphere(0,1.25,0,.24,0x695344,body); // 建立頭髮
    box(0,.73,0,.36,.43,.25,color,body); // 建立衣服
    const legs=[],arms=[],wheels=[]; // 儲存可動四肢及車輪
    for(const s of [-1,1]){ // 建立左右四肢
      const leg=new THREE.Group(); leg.position.set(s*.105,.52,0); body.add(leg); // 建立腿部旋轉支點
      box(0,-.23,0,.13,.46,.15,0x43576c,leg); box(0,-.44,.05,.16,.11,.24,0x42464a,leg); legs.push(leg); // 建立褲管與鞋子
      const arm=new THREE.Group(); arm.position.set(s*.24,.87,0); body.add(arm); // 建立手臂旋轉支點
      box(0,-.18,0,.12,.36,.13,color,arm); arms.push(arm); // 建立手臂
    } // 結束四肢迴圈
    if(bike){ // 若為騎士則建立自行車
      for(const z of [-.52,.52]){ // 建立前後車輪
        const wheel=new THREE.Group(); wheel.position.set(0,.32,z); g.add(wheel); // 建立車輪群組
        const tire=mesh(new THREE.TorusGeometry(.31,.045,8,24),0x343b43,0,0,0,wheel); tire.rotation.y=Math.PI/2; // 建立輪胎
        for(let i=0;i<4;i++){const a=i*Math.PI/4; rod(new THREE.Vector3(0,Math.cos(a)*.28,Math.sin(a)*.28),new THREE.Vector3(0,-Math.cos(a)*.28,-Math.sin(a)*.28),.012,0xbac4c8,wheel);} // 建立車輪輻條
        wheels.push(wheel); // 儲存車輪以便旋轉
      } // 結束車輪迴圈
      const v=(y,z)=>new THREE.Vector3(0,y,z); // 建立車架座標工具
      for(const [a,b] of [[v(.32,-.52),v(.32,.52)],[v(.32,-.52),v(.76,-.18)],[v(.76,-.18),v(.32,.52)],[v(.76,-.18),v(.76,.36)],[v(.76,.36),v(.32,.52)]])rod(a,b,.045,0x547f9b,g); // 建立三角形車架
      box(0,.79,-.18,.24,.08,.32,0x41454b,g); // 建立坐墊
      rod(v(.32,.52),v(1,.42),.035,0x64737b,g); box(0,1,.42,.55,.055,.07,0x41454b,g); // 建立前叉及把手
      arms.forEach(a=>a.rotation.x=-.85); // 設定騎士手臂姿勢
    } // 結束自行車模型
    const points=route.map(([x,z])=>new THREE.Vector3(x,0,z)); // 將路線轉為三維座標
    const lengths=points.slice(1).map((p,i)=>p.distanceTo(points[i])); // 計算每段路線長度
    actors.push({g,legs,arms,wheels,points,lengths,total:lengths.reduce((a,b)=>a+b,0),speed:bike?2.7:1.35,offset,bike}); // 儲存角色動畫資料
  } // 結束角色函式
  person([[-4,2],[4,2],[4,-2],[0,-2],[0,-14],[3,-15]],0xd88954,false,0); // 建立跨島行人
  person([[-22,3],[-18,3],[-13,0],[-5,0],[3,0]],0x659d83,false,4); // 建立公園行人
  person([[3,-15],[0,-14],[0,-4],[0,0],[-14,0],[-21,0]],0xe5b844,true,2); // 建立跨橋自行車騎士
  person([[-21,-3],[-14,0],[-4,0],[3,3]],0x9c7dc1,true,8); // 建立第二位自行車騎士
  const rabbit=new THREE.Group(); scene.add(rabbit); rabbit.position.set(1,0,3); // 建立主角兔兔與起始位置
  const torso=new THREE.Group(); rabbit.add(torso); // 建立可彈跳的兔兔身體
  function oval(x,y,z,r,sx,sy,sz,c,parent=torso){ // 建立柔和橢圓模型
    const m=mesh(new THREE.SphereGeometry(r,24,16),c,x,y,z,parent); m.scale.set(sx,sy,sz); return m; // 設定橢圓比例
  } // 結束橢圓函式
  oval(0,.48,0,.43,1,1.15,.9,0xfff7ee); // 建立奶油色身體
  oval(0,1.05,.04,.43,1.12,1,.95,0xfff9f4); // 建立圓潤頭部
  oval(0,.46,-.39,.19,1,1,1,0xffffff); // 建立兔尾巴
  const feet=[]; // 儲存兔腳動畫物件
  for(const side of [-1,1]){ // 建立左右對稱五官
    const ear=oval(side*.23,1.64,0,.18,.9,2.35,.7,0xfff7ee); ear.rotation.z=-side*.16; // 建立長耳朵
    const inner=oval(side*.23,1.65,.105,.12,.85,2.65,.4,0xf4a9bd); inner.rotation.z=-side*.16; // 建立粉紅內耳
    oval(side*.17,1.12,.414,.062,1,1.25,.6,0x382c40); // 建立黑色眼睛
    oval(side*.17-.018,1.145,.45,.019,1,1,1,0xffffff); // 建立眼睛高光
    oval(side*.29,.99,.365,.075,1,.55,.3,0xf5a9b9); // 建立粉紅腮紅
    oval(side*.39,.52,.03,.14,.8,1.4,1,0xfff7ee); // 建立小手
    feet.push(oval(side*.22,.13,.16,.18,1,.65,1.5,0xfff7ee)); // 建立可動腳掌
    const bow=oval(side*.13,.73,.38,.13,1.3,.65,.45,0xa98ad7); bow.rotation.z=side*.25; // 建立紫色蝴蝶結
  } // 結束五官配置
  oval(0,1.015,.465,.05,1.2,.75,.6,0xe68da8); // 建立兔鼻子
  oval(0,.73,.43,.065,1,1,1,0xe8c4f4); // 建立蝴蝶結中心
  const marker=mesh(new THREE.TorusGeometry(.43,.045,12,40),0xf28bb7,0,.06,0); marker.rotation.x=-Math.PI/2; marker.visible=false; // 建立目的地標記
  const ground=new THREE.Plane(new THREE.Vector3(0,1,0),0); // 建立點擊投影平面
  const rects=[[-6,6,-6,6],[-24,-12,-6,6],[-6,6,-24,-12],[-12,-6,-1.1,1.1],[-1.1,1.1,-12,-6]]; // 定義可行走平台與橋面
  const obstacles=[]; // 儲存固定設施避障範圍
  for(const [x,z] of [[0,0],[-18,0],[0,-18]]){ // 設定三座島的障礙位置
    for(const [dx,dz] of [[-4.7,-4.5],[4.6,4.5],[-4.6,4.5],[4.5,-4.5]])obstacles.push([x+dx,z+dz,.7,.7]); // 避開樹幹
    obstacles.push([x+2,z+4.7,1,.5],[x-4.7,z-2,.5,1],[x+4.7,z-2,.3,.3],[x-2,z+4.7,.3,.3]); // 避開長椅與路燈
  } // 結束障礙設定
  obstacles.push([0,-20.5,3.35,1.85]); // 避開小屋
  const valid=(x,z)=>rects.some(r=>x>=r[0]+.22&&x<=r[1]-.22&&z>=r[2]+.22&&z<=r[3]-.22)||((x>=-12.3&&x<=-5.7&&Math.abs(z)<.85)||(z>=-12.3&&z<=-5.7&&Math.abs(x)<.85)); // 判斷安全行走區域
  const safe=(x,z)=>valid(x,z)&&!obstacles.some(o=>Math.abs(x-o[0])<o[2]+.25&&Math.abs(z-o[1])<o[3]+.25); // 判斷是否避開固定設施
  let path=[]; // 儲存兔兔移動路線
  function goTo(point){ // 使用網格搜尋安全路線
    const step=.5; const key=(x,z)=>`${x},${z}`; // 設定搜尋格距與索引
    const sx=Math.round(rabbit.position.x/step),sz=Math.round(rabbit.position.z/step); // 計算起點網格
    const tx=Math.round(point.x/step),tz=Math.round(point.z/step); // 計算目的地網格
    if(!safe(tx*step,tz*step))return false; // 拒絕水面與障礙物上的點擊
    const queue=[[sx,sz]],prev=new Map([[key(sx,sz),null]]); // 建立廣度優先搜尋佇列
    for(let i=0;i<queue.length;i++){ // 逐一搜尋相鄰格子
      const [x,z]=queue[i]; if(x===tx&&z===tz)break; // 找到目的地即停止
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){ // 搜尋四個移動方向
        const nx=x+dx,nz=z+dz,k=key(nx,nz); // 計算相鄰位置
        if(!prev.has(k)&&safe(nx*step,nz*step)){prev.set(k,[x,z]);queue.push([nx,nz]);} // 記錄可通行格子
      } // 結束相鄰搜尋
    } // 結束路線搜尋
    if(!prev.has(key(tx,tz)))return false; // 無法抵達時維持原路線
    const result=[]; let node=[tx,tz]; // 建立反向路線
    while(node){result.push(new THREE.Vector3(node[0]*step,0,node[1]*step));node=prev.get(key(...node));} // 回溯完整路線
    path=result.reverse(); marker.position.set(tx*step,.065,tz*step); marker.visible=true; return true; // 啟用路線與目的地標記
  } // 結束尋路函式
  for(const [x,z] of [[0,0],[-18,0],[0,-18]]){ // 增加每座島的細節裝飾
    for(let i=0;i<7;i++){ // 建立小型花叢
      const fx=x-3.7+i*.48,fz=z+5.35; // 設定花叢位置
      sphere(fx,.12,fz,.15,0x83ad70); sphere(fx,.25,fz,.11,i%2?0xe9a4c9:0xffd98a); // 建立葉片及花朵
    } // 結束花叢配置
    box(x+3.7,.19,z+4.8,.65,.38,.65,0xc4a78e); // 建立小花盆
    sphere(x+3.7,.48,z+4.8,.32,0x9cbb82); // 建立盆栽葉片
  } // 結束島嶼裝飾
  for(let i=0;i<5;i++){ // 增加漂浮小船
    const x=8+i*4,z=-16+i*5; // 設定小船位置
    box(x,-.76,z,1.8,.35,.85,0xfff4df); box(x,-.45,z,.7,.45,.65,0x83b9c8); // 建立船身與船艙
  } // 結束小船配置
  let lastTime=0; // 儲存上一幀時間
  function update(time){ // 回傳每幀角色動畫函式
    const dt=Math.min(.05,Math.max(0,time-lastTime)); lastTime=time; // 計算動畫時間差
    let budget=dt*3.4; // 設定兔兔每幀可移動距離
    while(path.length&&budget>0){ // 沿安全路線逐段前進
      const delta=path[0].clone().sub(rabbit.position); const distance=delta.length(); // 計算下一個路點距離
      if(distance<.001){path.shift();continue;} // 略過已抵達路點
      rabbit.rotation.y=Math.atan2(delta.x,delta.z); // 讓兔兔面向前進方向
      const amount=Math.min(distance,budget); rabbit.position.addScaledVector(delta,amount/distance); budget-=amount; // 平滑移動兔兔
      if(amount>=distance-.0001)path.shift(); // 移除已完成路點
    } // 結束兔兔移動
    torso.position.y=path.length?Math.abs(Math.sin(time*12))*.13:Math.sin(time*2)*.018; // 建立彈跳與待機動畫
    feet.forEach((f,i)=>f.rotation.x=path.length?Math.sin(time*12+i*Math.PI)*.35:0); // 建立腳掌擺動
    marker.visible=path.length>0; marker.scale.setScalar(1+Math.sin(time*5)*.12); // 更新目的地提示動畫
    for(const a of actors){ // 更新所有角色
      let d=(time*a.speed+a.offset)%(a.total*2); const reverse=d>a.total; if(reverse)d=a.total*2-d; // 計算往返路線距離
      let i=0; while(i<a.lengths.length-1&&d>a.lengths[i]){d-=a.lengths[i];i++;} // 找出目前路線區段
      a.g.position.lerpVectors(a.points[i],a.points[i+1],d/a.lengths[i]); // 在兩個路點之間平滑移動
      const v=a.points[i+1].clone().sub(a.points[i]); a.g.rotation.y=Math.atan2(v.x,v.z)+(reverse?Math.PI:0); // 讓角色面向移動方向
      a.legs.forEach((leg,j)=>leg.rotation.x=Math.sin(time*(a.bike?9:6)+j*Math.PI)*(a.bike?.65:.48)); // 建立走路或踩踏動畫
      if(!a.bike)a.arms.forEach((arm,j)=>arm.rotation.x=-Math.sin(time*6+j*Math.PI)*.4); // 建立行人擺手動畫
      a.wheels.forEach(w=>w.rotation.x=time*a.speed/.31); // 依速度旋轉自行車輪
    } // 結束角色更新
  } // 結束動畫函式
  return {update,goTo,ground,rabbit,torso,isMoving:()=>path.length>0}; // 回傳動畫及主角控制介面
} // 結束場景建構
