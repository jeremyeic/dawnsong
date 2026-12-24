// ===== CARDS: birds, season goals and aims, as data. Ids are frozen once live: add at the end, never reorder. =====
// id, name, latin, w: wingspan in cm, beds (c canopy, m meadow, s shore), cost (letters s seed b berry g grub f fish n nectar, * any),
// pts, sh nest (cup hollow scrape ledge any), eggs it can hold, pow {on, do:[effects], opt, see}, x: the expansion it needs
// Effects: food f n | tray fs | egg where n (me, bed, any, or a nest) | draw n | store f | swarm hand/deck | hunt cm |
//          trade a b | all effect | again | move | invite (another bird here) | pay f (then the rest)
const CARDS = [
  ['01','Goldfinch','Carduelis carduelis',23,'cm','s',3,'cup',3,{on:'visit',do:[['food','s',1]]}],
  ['02','Wren','Troglodytes troglodytes',15,'cm','g',2,'hollow',5,{on:'visit',do:[['egg','me',1]]}],
  ['03','Nightingale','Luscinia megarhynchos',24,'cm','gb',5,'cup',3,{on:'arrive',do:[['egg','cup',1]]}],
  ['04','Peregrine','Falco peregrinus',105,'ms','g**',7,'ledge',2,{on:'visit',do:[['hunt',70]]}],
  ['05','Kingfisher','Alcedo atthis',25,'s','ff',5,'hollow',4,{on:'visit',do:[['tray','f']]}],
  ['06','Robin','Erithacus rubecula',21,'cm','g',2,'cup',4,{on:'visit',do:[['tray','g']]}],
  ['07','Jay','Garrulus glandarius',55,'c','sb',4,'cup',3,{on:'visit',do:[['store','s']]}],
  ['08','Blue Tit','Cyanistes caeruleus',18,'cm','g',2,'hollow',5,{on:'visit',do:[['egg','hollow',1]]}],
  ['09','Hoopoe','Upupa epops',46,'m','gg',6,'hollow',3,null],
  ['0a','House Sparrow','Passer domesticus',23,'cms','s',1,'any',3,{on:'visit',do:[['swarm','hand'],['draw',1]],opt:1}],
  ['0b','Barnacle Goose','Branta leucopsis',138,'ms','sss',5,'scrape',3,{on:'visit',do:[['pay','s'],['swarm','deck'],['swarm','deck']],opt:1}],
  ['0c','Barn Owl','Tyto alba',90,'cm','g*',5,'hollow',3,{on:'visit',do:[['hunt',45]]}],
  ['0d','Lapwing','Vanellus vanellus',85,'ms','gs',4,'scrape',4,{on:'arrive',do:[['draw',2]]}],
  ['0e','Avocet','Recurvirostra avosetta',78,'s','g',3,'scrape',3,{on:'visit',do:[['draw',1]]}],
  ['0f','Magpie','Pica pica',56,'cm','*',1,'cup',3,{on:'visit',do:[['trade','*','*']],opt:1}],
  ['0g','Rainbow Lorikeet','Trichoglossus moluccanus',46,'c','nn',4,'hollow',2,{on:'arrive',do:[['invite']]}],
  ['0h','Waxwing','Bombycilla garrulus',33,'cm','bb',4,'cup',3,{on:'arrive',do:[['food','b',2]]}],
  ['0i','Nuthatch','Sitta europaea',25,'c','sg',4,'hollow',4,{on:'visit',do:[['store','s']]}],
  ['0j','Woodpigeon','Columba palumbus',78,'cm','s',2,'ledge',2,{on:'watch',when:'canopy',do:[['food','s',1]]}],
  ['0k','Cuckoo','Cuculus canorus',58,'cms','g',3,'any',1,{on:'watch',when:'meadow',do:[['egg','cup',1]]}],
  ['0l','Raven','Corvus corax',130,'cm','g*',4,'ledge',2,{on:'watch',when:'hunt',do:[['store','g']]}],
  ['0m','Swallow','Hirundo rustica',33,'ms','g',2,'ledge',4,{on:'visit',do:[['all',['draw',1]]]}],
  ['0n','Blackbird','Turdus merula',36,'cm','gb',4,'cup',4,{on:'visit',do:[['all',['food','b',1]],['egg','me',1]]}],
  ['0o','Resplendent Quetzal','Pharomachrus mocinno',70,'c','bbb',8,'hollow',2,null],
  ['0p','Arctic Tern','Sterna paradisaea',80,'ms','ff',5,'scrape',2,{on:'visit',do:[['move']],opt:1}],
  ['0q','Mallard','Anas platyrhynchos',90,'s','s',1,'scrape',5,{on:'arrive',do:[['egg','bed',1]]}],
  ['0r','White Stork','Ciconia ciconia',200,'ms','gf',5,'ledge',4,{on:'visit',do:[['egg','any',1]]}],
  ['0s','Osprey','Pandion haliaetus',160,'s','fff',7,'ledge',2,{on:'season',do:[['store','f'],['store','f']]}],
  ['0t','Starling','Sturnus vulgaris',40,'cm','gs',4,'hollow',4,{on:'visit',do:[['again']],opt:1}],
  ['0u','Common Crane','Grus grus',230,'ms','ssg',7,'scrape',2,{on:'last',do:[['egg','any',2]]}],
  ['0v','Tawny Owl','Strix aluco',99,'c','gg',6,'hollow',3,{on:'visit',do:[['hunt',35]]},1],
  ['0w','Nightjar','Caprimulgus europaeus',60,'m','g',3,'scrape',2,{on:'season',do:[['egg','bed',1]]},1],
  ['0x','Greater Honeyguide','Indicator indicator',34,'cm','g',3,'any',2,{on:'visit',do:[['store','n']]},2],
];
const C = {}; CARDS.forEach(a => { const [id,name,latin,w,beds,cost,pts,sh,eggs,pow,x] = a; C[id] = {id,name,latin,w,beds,cost,pts,sh,eggs,pow,x:x||0}; });
// Season goals and aims count something in one player's garden: `n(all birds there, player)`
const inBed = b => (L,p) => p.beds[b].length, inSh = s => L => L.filter(q => C[q.c].sh === s || C[q.c].sh === 'any').length, eggsIn = f => L => L.reduce((t,q) => t + (f(q) ? q.e : 0), 0);
const GOALS = [
  {id:'0',t:'Birds in the canopy',n:inBed(0)}, {id:'1',t:'Birds in the meadow',n:inBed(1)}, {id:'2',t:'Birds on the shore',n:inBed(2)},
  {id:'3',t:'Birds that nest in hollows',n:inSh('hollow')}, {id:'4',t:'Birds that weave cups',n:inSh('cup')}, {id:'5',t:'Birds that nest on the ground',n:inSh('scrape')},
  {id:'6',t:'Eggs in the canopy',n:(L,p) => eggsIn(() => 1)(p.beds[0])}, {id:'7',t:'Eggs on the shore',n:(L,p) => eggsIn(() => 1)(p.beds[2])},
  {id:'8',t:'Birds with stored food or a flock',n:L => L.filter(q => q.s || q.u).length}, {id:'9',t:'Birds with no eggs',n:L => L.filter(q => !q.e).length},
  {id:'a',t:'Full rows of three, one in each habitat',n:(L,p) => Math.min(...p.beds.map(b => b.length))}, {id:'b',t:'Birds with wingspans over 75 cm',n:L => L.filter(q => C[q.c].w > 75).length},
];
const AIMS = [
  {id:'0',name:'Wide skies',t:'3 points for every two birds with wingspans over 75 cm',s:L => 3*Math.floor(L.filter(q => C[q.c].w > 75).length/2)},
  {id:'1',name:'Small wonders',t:'2 points for each bird with a wingspan of 30 cm or less',s:L => 2*L.filter(q => C[q.c].w <= 30).length},
  {id:'2',name:'Nursery',t:'2 points for each bird holding three eggs or more',s:L => 2*L.filter(q => q.e >= 3).length},
  {id:'3',name:'Larder',t:'2 points for each bird with stored food',s:L => 2*L.filter(q => q.s).length},
  {id:'4',name:'Even hand',t:'4 points for each bird in your emptiest habitat',s:(L,p) => 4*Math.min(...p.beds.map(b => b.length))},
  {id:'5',name:'Weavers',t:'2 points for each bird that weaves a cup',s:L => 2*inSh('cup')(L)},
  {id:'6',name:'Old trees',t:'2 points for each bird that nests in a hollow',s:L => 2*inSh('hollow')(L)},
  {id:'7',name:'Specialist',t:'2 points for each bird in your fullest habitat',s:(L,p) => 2*Math.max(...p.beds.map(b => b.length))},
  {id:'8',name:'Collector',t:'1 point for each card left in your hand, up to 7',s:(L,p) => Math.min(7,p.hand.length)},
  {id:'9',name:'Seed merchant',t:'2 points for each bird that eats seeds',s:L => 2*L.filter(q => C[q.c].cost.includes('s')).length},
  {id:'a',name:'Great crowd',t:'5 points if you have eleven birds, 9 if you have thirteen',s:L => L.length > 12 ? 9 : L.length > 10 ? 5 : 0},
  {id:'b',name:'Hunters’ moon',t:'2 points for each bird with a flock beneath it',s:L => 2*L.filter(q => q.u).length},
  {id:'c',name:'Quiet life',t:'3 points for each bird with no power',s:L => 3*L.filter(q => !C[q.c].pow).length},
  {id:'d',name:'Grub and gravel',t:'2 points for each bird that eats grubs',s:L => 2*L.filter(q => C[q.c].cost.includes('g')).length},
];
