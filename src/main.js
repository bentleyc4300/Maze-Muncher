import './style.css';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const TILE = 28, COLS = 20, ROWS = 22;
const raw = [
'####################',
'#........##........#',
'#.##.###.##.###.##..#',
'#o##.###.##.###.##o.#',
'#..................#',
'#.##.##.####.##.##..#',
'#....##..##..##.....#',
'####.###.##.###.#####',
'####.##......##.#####',
'####.##.####.##.#####',
'#......#....#.......#',
'#.##.#.#....#.#.##..#',
'#o...#...##...#...o.#',
'###..##.####.##..####',
'###..##......##..####',
'#......##..##........#',
'#.####.##..##.####...#',
'#..................#',
'#.##.###.##.###.##..#',
'#o...#....P...#....o#',
'#..................#',
'####################'
];
// Normalize rows to the same width; the maze is deliberately grid-based for crisp movement.
const maze = raw.map(row => row.padEnd(COLS,'#').slice(0,COLS).split(''));
const playerStart = {x:10,y:19};
let player, ghosts, score=0, lives=3, level=1, dots=0, power=0, running=false, paused=false, last=0, accumulator=0;
let best = Number(localStorage.getItem('mazeMuncherBest') || 0);
const directions = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
const ghostColors = ['#ff6b9b','#50d9ef','#ffad5c','#a58bff'];
const $ = s => document.querySelector(s);
function resetMap(){dots=0;for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(maze[y][x]==='.'||maze[y][x]==='o')dots++;}
function freshActors(){player={x:playerStart.x,y:playerStart.y,dir:{x:0,y:0},next:{x:0,y:0},mouth:0};ghosts=[{x:9,y:10,dir:{x:1,y:0},home:9},{x:10,y:10,dir:{x:-1,y:0},home:10},{x:11,y:10,dir:{x:0,y:1},home:11},{x:10,y:11,dir:{x:0,y:-1},home:10}];power=0;}
function wall(x,y){return x<0||x>=COLS||y<0||y>=ROWS||maze[y][x]==='#';}
function canMove(x,y,d){return !wall(x+d.x,y+d.y);}
function updateHud(){$('#score').textContent=String(score).padStart(6,'0');$('#best').textContent=String(best).padStart(6,'0');$('#lives').textContent='♥ '.repeat(lives).trim()||'—';$('#dots-left').textContent=dots;$('#level').textContent=String(level).padStart(2,'0');}
function startGame(){if(!running){score=0;lives=3;level=1;resetMap();freshActors();running=true;}paused=false;$('#overlay').classList.add('hidden');$('#pause').disabled=false;$('#pause').innerHTML='Ⅱ <span>PAUSE</span>';$('#status').textContent='PLAYING';updateHud();}
function endGame(won){running=false;paused=false;$('#pause').disabled=true;$('#status').textContent=won?'MAZE CLEARED':'GAME OVER';$('#overlay').classList.remove('hidden');$('.overlay-icon').textContent=won?'★':'◔';$('.overlay-card .eyebrow').textContent=won?'LEVEL COMPLETE':'GAME OVER';$('.overlay-card h2').innerHTML=won?'YOU DID <em>IT!</em>':'TRY AGAIN, <em>CHAMP.</em>';$('.overlay-card>p:not(.eyebrow)').textContent=won?'Every dot collected. The next maze is waiting.':'The ghosts got you this time. Ready for another run?';$('#overlay-start').innerHTML='▶ <span>PLAY AGAIN</span>';}
function setDirection(name){if(directions[name])player.next={...directions[name]};}
function movePlayer(){if(canMove(player.x,player.y,player.next))player.dir={...player.next};if(canMove(player.x,player.y,player.dir)){player.x+=player.dir.x;player.y+=player.dir.y;}const cell=maze[player.y][player.x];if(cell==='.'||cell==='o'){maze[player.y][player.x]=' ';dots--;score+=cell==='o'?50:10;if(cell==='o')power=7;if(score>best){best=score;localStorage.setItem('mazeMuncherBest',best);}updateHud();if(dots<=0){level++;resetMap();freshActors();updateHud();}}player.mouth=(player.mouth+1)%12;}
function moveGhost(g,i){let choices=Object.values(directions).filter(d=>canMove(g.x,g.y,d)&&!(d.x===-g.dir.x&&d.y===-g.dir.y));if(!choices.length)choices=[{x:-g.dir.x,y:-g.dir.y}];if(Math.random()<.28||!canMove(g.x,g.y,g.dir)){if(power>0){g.dir=choices[Math.floor(Math.random()*choices.length)];}else{choices.sort((a,b)=>{const da=Math.abs(g.x+a.x-player.x)+Math.abs(g.y+a.y-player.y);const db=Math.abs(g.x+b.x-player.x)+Math.abs(g.y+b.y-player.y);return (i%2===0?da-db:db-da);});g.dir=choices[0];}}if(canMove(g.x,g.y,g.dir)){g.x+=g.dir.x;g.y+=g.dir.y;}}
function checkHits(){for(const g of ghosts){if(g.x===player.x&&g.y===player.y){if(power>0){score+=200;g.x=10;g.y=10;updateHud();}else{lives--;updateHud();if(lives<=0){endGame(false);return;}freshActors();return;}}}}
function update(dt){if(!running||paused)return;accumulator+=dt;const pace=power>0?135:155;while(accumulator>=pace){movePlayer();ghosts.forEach(moveGhost);checkHits();accumulator-=pace;if(power>0)power=Math.max(0,power-pace/1000);if(!running)break;}}
function draw(){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#080f22';ctx.fillRect(0,0,canvas.width,canvas.height);for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const px=x*TILE,py=y*TILE,c=maze[y][x];if(c==='#'){ctx.fillStyle='#172e62';ctx.fillRect(px+1,py+1,TILE-2,TILE-2);ctx.strokeStyle='#315ca8';ctx.lineWidth=1.4;ctx.strokeRect(px+3,py+3,TILE-6,TILE-6);}else if(c==='.'||c==='o'){ctx.beginPath();ctx.fillStyle=c==='o'?'#ffe58a':'#d9e7ff';ctx.shadowColor=c==='o'?'#ffd84d':'#9dbfff';ctx.shadowBlur=c==='o'?13:4;ctx.arc(px+TILE/2,py+TILE/2,c==='o'?5:2.3,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}}drawPlayer();ghosts.forEach((g,i)=>drawGhost(g,i));if(paused){ctx.fillStyle='#071022b8';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#fff';ctx.font='bold 30px Space Grotesk';ctx.textAlign='center';ctx.fillText('PAUSED',canvas.width/2,canvas.height/2);}}
function drawPlayer(){const x=player.x*TILE+TILE/2,y=player.y*TILE+TILE/2;ctx.fillStyle='#ffd84d';ctx.shadowColor='#ffd84d';ctx.shadowBlur=16;const angle=Math.atan2(player.dir.y,player.dir.x);const bite=player.dir.x||player.dir.y?Math.abs(Math.sin(player.mouth/12*Math.PI))*.38:0;ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,11,angle+bite,angle+Math.PI*2-bite);ctx.closePath();ctx.fill();ctx.shadowBlur=0;}
function drawGhost(g,i){const x=g.x*TILE+TILE/2,y=g.y*TILE+TILE/2,r=10;ctx.fillStyle=power>0?'#5475d8':ghostColors[i];ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=10;ctx.beginPath();ctx.arc(x,y-1,r,Math.PI,0);ctx.lineTo(x+r,y+9);ctx.lineTo(x+4,y+6);ctx.lineTo(x,y+9);ctx.lineTo(x-4,y+6);ctx.lineTo(x-r,y+9);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-4,y-2,3.2,0,Math.PI*2);ctx.arc(x+4,y-2,3.2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#17264a';ctx.beginPath();ctx.arc(x-4,y-2,1.5,0,Math.PI*2);ctx.arc(x+4,y-2,1.5,0,Math.PI*2);ctx.fill();}
function loop(t){const dt=Math.min(t-last,50);last=t;update(dt);draw();requestAnimationFrame(loop);}
function togglePause(){if(!running)return;paused=!paused;$('#pause').innerHTML=paused?'▶ <span>RESUME</span>':'Ⅱ <span>PAUSE</span>';$('#status').textContent=paused?'PAUSED':'PLAYING';}
window.addEventListener('keydown',e=>{const map={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};if(map[e.key]){e.preventDefault();setDirection(map[e.key]);}if(e.key.toLowerCase()==='p'||e.key==='Escape')togglePause();if(e.key==='Enter'&&!running)startGame();});
document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>setDirection(b.dataset.dir)));
$('#start').addEventListener('click',startGame);$('#overlay-start').addEventListener('click',startGame);$('#pause').addEventListener('click',togglePause);
resetMap();freshActors();updateHud();requestAnimationFrame(loop);