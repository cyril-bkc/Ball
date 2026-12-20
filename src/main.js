import Phaser from 'phaser';
import './style.css';

const PLAYER_RADIUS = 20;
const PLAYER_ACCELERATION = 1200;
const PLAYER_DRAG = 950;
const PLAYER_MAX_SPEED = 290;
const PLAYER_MAX_HEALTH = 5;
const WALL_THICKNESS = 24;
const WALL_BOUNCE = 0.78;
const MAP_WIDTH = 2600;
const MAP_HEIGHT = 1600;
const PISTOL_CLICK_INTERVAL = 150;
const PISTOL_MOBILE_FIRE_INTERVAL = 500;
const ENEMY_RELOAD_TIME = 1700;
const BULLET_RADIUS = 5;
const BULLET_SPEED = 720;
const BULLET_LIFETIME = 1800;
const BULLET_BOUNCE = 0.82;
const AIM_GUIDE_MAX_BOUNCES = 1;
const AIM_GUIDE_FLASH_DURATION = 150;
const AIM_GUIDE_COLOR = 0x9aa5b1;
const AIM_GUIDE_FLASH_COLOR = 0xff4f5f;
const PISTOL_MUZZLE_DISTANCE = 42;
const HIT_STOP_MAX_DURATION = 56;
const HIT_STOP_NORMAL_DURATION = 34;
const HIT_STOP_HEAVY_DURATION = 52;
const DAMAGE_NUMBER_LIFETIME = 520;
const WEAPON_RECOIL_LIFETIME = 105;
const ENEMY_RADIUS = 16;
const ENEMY_SPEED = 150;
const ROUND_DURATION = 60 * 1000;
const ENEMY_SPAWN_INTERVAL = 5000;
const ENEMIES_PER_WAVE = 2;
const MAX_ENEMIES_TOTAL = 18;
const MAX_ACTIVE_ENEMIES = 8;
const COIN_RADIUS = 10;
const SHOP_INTERACTION_RANGE = 170;
const SHOP_CLICK_RANGE = 150;
const RADAR_EDGE_MARGIN = 30;
const RADAR_TOP_MARGIN = 100;
const JOYSTICK_BASE_RADIUS = 74;
const JOYSTICK_MAX_DISTANCE = 48;
const KILL_MILESTONE_INTERVAL = 5;
const KILL_MILESTONE_REWARD = 2;
const KILL_MILESTONE_DURATION = 300;
const CHECKPOINT_ROUND_INTERVAL = 3;
const CHECKPOINT_BANNER_DURATION = 3000;
const STORY_BOSS_ROUND = 5;
const NIANNIAN_BOSS_HEALTH = 200;
// 故事模式 Boss 追击更积极一些，但仍然明显慢于玩家的最高速度。
const NIANNIAN_BOSS_SPEED = ENEMY_SPEED * 0.8;
const NIANNIAN_BOSS_SPIT_SPEED_MULTIPLIER = 1.5;
const NIANNIAN_MINION_HEALTH = 6;
const NIANNIAN_MINION_SPEED_MULTIPLIER = 2;
const NIANNIAN_MINION_DAMAGE = 5;
const NIANNIAN_BOSS_SPIT_INTERVAL = 15 * 1000;
const FLESH_BOSS_RADIUS = 66;
const FLESH_MINION_RADIUS = 25;
const FLESH_MOUTH_DAMAGE = 10;
const FLESH_MOUTH_LIFETIME = 5000;
const FLESH_MOUTH_SPAWN_INTERVAL = 1700;
const FLESH_MOUTH_MAX_ACTIVE = 4;
const FLESH_PROXIMITY_ALERT_DISTANCE = 360;
// 隧道只比怪物体型略宽，并按玩家前进方向持续生成新的段落。
const TUNNEL_SEGMENT_LENGTH = 1600;
const TUNNEL_WIDTH = 300;
const TUNNEL_EXTENSION_TRIGGER_DISTANCE = 850;
const TUNNEL_ENTRY_TRIGGER_DISTANCE = 220;
const TUNNEL_OBSTACLE_SPAWN_AHEAD = 900;
const TUNNEL_MONSTER_ENTRY_SPEED_MULTIPLIER = 2.5;
const MEAT_CHUNK_MIN = 4;
const MEAT_CHUNK_MAX = 8;
const controls = { up: false, left: false, down: false, right: false };
const gameElement = document.querySelector('#game');
const isTouchDevice = navigator.maxTouchPoints > 0 ||
  window.matchMedia?.('(pointer: coarse)').matches === true;
const mobileHardware = {
  cores: navigator.hardwareConcurrency || 4,
  memory: navigator.deviceMemory,
  pixelLoad: window.innerWidth * window.innerHeight * Math.min(window.devicePixelRatio || 1, 3) ** 2,
};
const isMobileHardware = isTouchDevice &&
  Math.min(window.screen.width || window.innerWidth, window.screen.height || window.innerHeight) <= 1200;
const MOBILE_QUALITY_PROFILES = [
  { sparkRays: 4, shake: 0.35, antialias: false },
  { sparkRays: 7, shake: 0.7, antialias: false },
  { sparkRays: 10, shake: 1, antialias: true },
];
const QUALITY_MODE_ORDER = ['auto', 'low', 'balanced', 'high'];
const QUALITY_MODE_LABELS = {
  auto: '自动',
  low: '低',
  balanced: '均衡',
  high: '高',
};

function getSavedQualityMode() {
  try {
    const savedMode = window.localStorage.getItem('ball-story-quality-mode');
    return QUALITY_MODE_ORDER.includes(savedMode) ? savedMode : 'auto';
  } catch (error) {
    return 'auto';
  }
}

function detectMobileQualityTier() {
  if (!isMobileHardware) return MOBILE_QUALITY_PROFILES.length - 1;

  const { cores, memory, pixelLoad } = mobileHardware;
  let tier = cores <= 4 || (memory && memory <= 2)
    ? 0
    : cores >= 8 && (!memory || memory >= 6) ? 2 : 1;

  // 高像素密度屏幕会加重绘制负担，在估算渲染量较大时优先降低一档。
  if (pixelLoad > 5_500_000 && tier > 0) tier -= 1;
  return tier;
}

let selectedQualityMode = getSavedQualityMode();
let mobileQualityTier = selectedQualityMode === 'auto'
  ? detectMobileQualityTier()
  : QUALITY_MODE_ORDER.indexOf(selectedQualityMode) - 1;

const GAME_MODES = {
  endless: {
    name: '无尽模式',
    description: '回合数没有尽头，玩家可以一直玩下去。',
  },
  cheat: {
    name: '开挂模式',
    description: '无限金钱，无需换弹或冷却时间，尽情射击。',
  },
  story: {
    name: '故事模式',
    description: '前几关正常游玩，第5回合将触发特殊剧情。',
  },
};

const keyDirections = {
  w: 'up',
  a: 'left',
  s: 'down',
  d: 'right',
};

const weapons = {
  pistol: {
    name: 'Glock 17',
    damage: 1,
    enemyHealth: 1,
    dropCoins: 1,
    capacity: 9,
    // 半自动：电脑端每次点击射击一次，按住不连发。
    semiAuto: true,
    fireInterval: PISTOL_CLICK_INTERVAL,
    // 手机端每次射击冷却 0.5 秒。
    mobileFireInterval: PISTOL_MOBILE_FIRE_INTERVAL,
    reloadTime: 1600,
    enemyUnlockRound: 1,
    enemyWeight: 6,
  },
  shotgun: {
    pelletCount: 5,
    name: '双管猎枪',
    damage: 1,
    enemyHealth: 2,
    dropCoins: 1,
    capacity: 2,
    fireInterval: 220,
    reloadTime: 1700,
    enemyUnlockRound: 3,
    enemyWeight: 3,
  },
  rifle: {
    name: 'AK-103',
    damage: 2,
    enemyHealth: 2,
    dropCoins: 1,
    capacity: 30,
    fireInterval: 95,
    reloadTime: 2100,
    enemyUnlockRound: 4,
    enemyWeight: 2,
  },
  sniper357: {
    name: 'AS50',
    damage: 20,
    enemyHealth: 2,
    dropCoins: 2,
    capacity: 1,
    fireInterval: 1000,
    reloadTime: 1000,
    bulletSpeed: 980,
    maxHits: 3,
    explosionRadius: 90,
    explosionDamage: 1,
    enemyUnlockRound: 5,
    enemyWeight: 1,
  },
  aa12: {
    name: 'AA-12',
    damage: 1,
    pelletCount: 5,
    capacity: 12,
    fireInterval: 150,
    reloadTime: 2200,
    enemyWeapon: false,
  },
  m249: {
    name: 'M249',
    damage: 2,
    capacity: 120,
    fireInterval: 70,
    reloadTime: 2600,
    enemyWeapon: false,
  },
  m134: {
    name: 'M134',
    damage: 2,
    capacity: 400,
    fireInterval: 35,
    reloadTime: 3500,
    enemyWeapon: false,
  },
};

const shopProducts = [
  {
    id: 'shotgun',
    name: '双管猎枪',
    price: 10,
    description: '双管连续射击两发，每发分裂成5颗散射弹丸。两发打完后装弹1.7秒。',
  },
  {
    id: 'rifle',
    name: 'AK-103',
    price: 22,
    description: '可连续射击30发，每发伤害2点。打完后装弹2.1秒。',
  },
  {
    id: 'sniper357',
    name: 'AS50',
    price: 30,
    description: '每次射击消耗一发，伤害20点，装弹1秒；子弹最多穿透3名敌人，命中敌人时产生小范围爆炸，对范围内其他敌人造成1点伤害。',
  },
  {
    id: 'medkit',
    name: '医疗包',
    price: 2,
    description: '购买后立即将主角生命值回满，一次购买消耗一个医疗包。',
  },
  {
    id: 'healthGem',
    name: '血量宝',
    price: 6,
    description: '高级医疗装备。购买后生命值上限增加1点，并立即回满生命值。',
  },
  {
    id: 'radar',
    name: '雷达',
    price: 6,
    description: '永久装备。用屏幕边缘的红色箭头实时指向地图中的剩余敌人。',
  },
  {
    id: 'magnet',
    name: '吸铁石',
    price: 7,
    description: '永久装备。击败敌人后自动获得1枚金币，不再需要拾取掉落金币。',
  },
];

shopProducts.splice(3, 0,
  {
    id: 'aa12',
    name: 'AA-12',
    price: 30,
    description: '全自动霰弹枪，12发弹药，每发分裂成5颗弹丸，每颗伤害1，打完后换弹2.2秒。',
  },
  {
    id: 'm249',
    name: 'M249',
    price: 48,
    description: '全自动机枪，120发弹药，每发子弹伤害2，打完后换弹2.6秒。',
  },
  {
    id: 'm134',
    name: 'M134',
    price: 55,
    description: '重型全自动机枪，400发弹药，每发子弹伤害2，打完后换弹3.5秒。',
  },
);

const WEAPON_ORDER = ['pistol', 'shotgun', 'rifle', 'sniper357', 'aa12', 'm249', 'm134'];
const WEAPON_KEY_PATTERN = new RegExp(`^[1-${WEAPON_ORDER.length}]$`);
const WEAPON_VISUALS = {
  pistol: { textureKey: 'weapon-glock17', flipSourceX: true, displayWidth: 46, previewWidth: 150, label: '1' },
  shotgun: { textureKey: 'weapon-double-barrel', flipSourceX: true, displayWidth: 82, previewWidth: 230, label: '2' },
  rifle: { textureKey: 'weapon-ak103', flipSourceX: false, displayWidth: 112, previewWidth: 250, label: '3' },
  sniper357: { textureKey: 'weapon-as50', flipSourceX: false, displayWidth: 128, previewWidth: 270, label: '4' },
  aa12: { textureKey: 'weapon-aa12', flipSourceX: true, displayWidth: 104, previewWidth: 240, label: '5' },
  m249: { textureKey: 'weapon-m249', flipSourceX: true, displayWidth: 132, previewWidth: 270, label: '6' },
  m134: { textureKey: 'weapon-m134', flipSourceX: true, displayWidth: 142, previewWidth: 290, label: '7' },
};

// 五档武器反馈：后坐力、镜头震动和枪口闪光强度分别调节，连发武器不会把镜头震得失控。
const WEAPON_FEEDBACK = {
  pistol: { recoil: 5, shake: 0.0014, flashScale: 0.78 },
  shotgun: { recoil: 12, shake: 0.0052, flashScale: 1.25 },
  rifle: { recoil: 4.5, shake: 0.0018, flashScale: 0.9 },
  sniper357: { recoil: 15, shake: 0.007, flashScale: 1.42 },
  aa12: { recoil: 7, shake: 0.0025, flashScale: 1.08 },
  m249: { recoil: 3.5, shake: 0.0012, flashScale: 0.82 },
  m134: { recoil: 3, shake: 0.001, flashScale: 0.76 },
};

function setKeyState(event, pressed) {
  const direction = keyDirections[event.key?.toLowerCase()];
  if (!direction) return;
  controls[direction] = pressed;
  event.preventDefault();
}

function clearKeys() {
  Object.keys(controls).forEach((direction) => {
    controls[direction] = false;
  });
}

window.addEventListener('keydown', (event) => setKeyState(event, true), { passive: false });
window.addEventListener('keyup', (event) => setKeyState(event, false), { passive: false });
window.addEventListener('blur', clearKeys);
gameElement.addEventListener('pointerdown', () => gameElement.focus());
gameElement.addEventListener('contextmenu', (event) => event.preventDefault());

class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
  }

  preload() {
    this.load.image('weapon-glock17', 'assets/weapons/glock17.png');
    this.load.image('weapon-double-barrel', 'assets/weapons/double-barrel.png');
    this.load.image('weapon-ak103', 'assets/weapons/ak103.png');
    this.load.image('weapon-as50', 'assets/weapons/as50.png');
    this.load.image('weapon-aa12', 'assets/weapons/aa-12.webp');
    this.load.image('weapon-m249', 'assets/weapons/m249.png');
    this.load.image('weapon-m134', 'assets/weapons/m134.png');
    this.load.image('menu-background', 'assets/menu-background.png');
    this.load.image('niannian-frame-1', 'assets/niannian/niannian-frame-1.png');
    this.load.image('niannian-frame-2', 'assets/niannian/niannian-frame-2.png');
    [
      ['kill-milestone-1', 'kill-01.jpg'],
      ['kill-milestone-2', 'kill-02.png'],
      ['kill-milestone-3', 'kill-03.webp'],
      ['kill-milestone-4', 'kill-04.jpg'],
      ['kill-milestone-5', 'kill-05.png'],
      ['kill-milestone-6', 'kill-06.jpg'],
      ['kill-milestone-7', 'kill-07.png'],
    ].forEach(([key, fileName]) => {
      this.load.image(key, `assets/kill-milestones/${fileName}`);
    });
  }

  create() {
    this.viewWidth = this.scale.width;
    this.viewHeight = this.scale.height;
    this.mapWidth = Math.max(MAP_WIDTH, this.viewWidth * 2);
    this.mapHeight = Math.max(MAP_HEIGHT, this.viewHeight * 2);
    this.arenaMapWidth = this.mapWidth;
    this.physics.world.setBounds(0, 0, this.mapWidth, this.mapHeight);

    this.playerMaxHealth = PLAYER_MAX_HEALTH;
    this.playerHealth = this.playerMaxHealth;
    this.money = 0;
    this.playerAlive = true;
    this.roundNumber = 1;
    this.roundState = 'menu';
    this.roundStartedAt = 0;
    this.nextEnemySpawnAt = Infinity;
    this.spawnedEnemyTotal = 0;
    this.roundEnemyLimits = new Map([[1, MAX_ENEMIES_TOTAL]]);
    this.checkpoint = null;
    this.enemyKillCount = 0;
    this.fireInputHeld = false;
    this.shopOpen = false;
    this.radarOwned = false;
    this.magnetOwned = false;
    this.menuMode = 'main';
    this.deviceMode = 'computer';
    this.pauseOpen = false;
    this.freezeStartedAt = 0;
    this.healthWarningActive = false;
    this.nextHeartbeatAt = 0;
    // 故事模式状态
    this.gameMode = 'endless';
    this.cheatMode = false;
    this.storyMode = false;
    this.storyPhase = 'normal';
    this.storyRound5Triggered = false;
    this.storyRound5Enemy = false;
    this.storyPlayerFrozen = false;
    this.storyCutsceneEndsAt = 0;
    this.tunnelStartX = 0;
    this.tunnelEndX = 0;
    this.tunnelEntranceY = 0;
    this.tunnelDeathX = 0;
    this.tunnelDeathY = 0;
    this.tunnelActive = false;
    this.tunnelDecor = null;
    this.tunnelMonster = null;
    this.tunnelCorpse = null;
    this.tunnelObstacleGroup = null;
    this.tunnelBoundaryGroup = null;
    this.tunnelBoundarySegments = [];
    this.tunnelEntranceWalls = [];
    this.nextTunnelObstacleX = 0;
    this.tunnelObstacleIndex = 0;
    this.tunnelIntroEvents = [];
    this.tunnelTweens = [];
    this.tunnelDeathFocusEvent = null;
    this.nextTunnelRoarAt = 0;
    this.niannianBoss = null;
    this.niannianBossHealth = 0;
    this.niannianBossMaxHealth = 0;
    this.niannianBossInvincible = false;
    this.niannianBossHealthBar = null;
    this.niannianBossHealthText = null;
    this.niannianMinions = [];
    this.nextNiannianBossSpitAt = 0;
    this.niannianBossSpitActive = false;
    this.niannianBossSpitEvents = [];
    this.niannianBossSpitTweens = [];
    this.fleshMouths = [];
    this.nextFleshMouthAt = 0;
    this.fleshProximityWarning = 0;
    this.nextFleshProximityShakeAt = 0;
    this.nextMobilePerformanceCheckAt = 0;
    this.mobileLowFpsSamples = 0;
    this.meatChunks = [];
    this.meatChunksDestroyed = 0;
    this.storyOverlay = null;
    this.storyMessageText = null;
    this.storyJumpscareActive = false;
    this.storyJumpscareMonster = null;
    this.storyJumpscareMouth = null;
    this.storyJumpscarePlayer = null;
    this.storyJumpscareOverlay = null;
    this.storyJumpscareFlash = null;
    this.storyJumpscareTweens = [];
    this.storyJumpscareFinishEvent = null;
    this.storyRespawnEvent = null;
    this.storyDeathLoadout = null;
    this.storyAudioSource = null;
    this.storyAudioGain = null;
    this.storyStaticNoiseSource = null;
    this.joystickPointerId = null;
    this.joystickVector = { x: 0, y: 0 };
    this.aimJoystickPointerId = null;
    this.aimJoystickVector = { x: 0, y: 0 };
    this.aimDirection = { x: 1, y: 0 };
    this.firePointerId = null;
    this.aimGuideRedUntil = 0;
    this.aimGuideFlashAngles = null;
    this.hitStopUntil = 0;
    this.hitStopActive = false;
    this.weaponRecoilStartedAt = 0;
    this.weaponRecoilUntil = 0;
    this.weaponRecoilDistance = 0;
    this.nextWeaponShakeAt = 0;
    this.nextCombatShakeAt = 0;
    this.ownedWeapons = new Set(['pistol']);
    this.weaponAmmo = new Map([['pistol', weapons.pistol.capacity]]);
    this.weaponReloadUntil = new Map([['pistol', 0]]);
    this.inventoryWeaponIds = [];
    this.selectedProduct = shopProducts[0];
    this.merchantX = this.mapWidth / 2;
    this.merchantY = this.mapHeight / 2;

    this.createPlayer();
    this.bullets = this.physics.add.group();
    this.enemies = this.physics.add.group();
    this.coins = this.physics.add.group();
    this.tunnelObstacleGroup = this.physics.add.staticGroup();
    this.tunnelBoundaryGroup = this.physics.add.staticGroup();
    this.createWalls();
    this.createAimGuide();
    this.createMerchantShop();
    this.createHud();
    this.createWeaponInventory();
    this.updateWeaponInventory();
    this.createKillMilestoneUi();
    this.createCheckpointUi();
    this.createShopUi();
    this.createRadarUi();
    this.createJoystickUi();
    this.createStartMenu();
    this.createPauseUi();

    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.tunnelObstacleGroup);
    this.physics.add.collider(this.player, this.tunnelBoundaryGroup);
    this.physics.add.collider(this.enemies, this.walls);

    this.input.mouse?.disableContextMenu();
    this.input.on('pointermove', this.updateAim, this);
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerUp, this);
    this.input.on('wheel', this.handleWheel, this);
    this.input.keyboard?.on('keydown', this.handleCheatKey, this);
    this.scale.on('resize', this.resizeWorld, this);

    this.cameras.main.setBounds(0, 0, this.mapWidth, this.mapHeight);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.roundPixels = true;
    this.updatePlayerGun();
    this.updateHudLayout();
    gameElement.focus();
  }

  createPlayer() {
    const spawn = this.getRandomPlayerSpawn();
    this.player = this.add.circle(spawn.x, spawn.y, PLAYER_RADIUS, 0xffd447);
    this.player.setStrokeStyle(3, 0xfff3b0);
    this.player.setDepth(3);
    this.physics.add.existing(this.player);
    this.player.body.setCircle(PLAYER_RADIUS);
    this.player.body.setMaxVelocity(PLAYER_MAX_SPEED, PLAYER_MAX_SPEED);
    this.player.body.setDrag(PLAYER_DRAG, PLAYER_DRAG);
    this.player.body.setBounce(WALL_BOUNCE, WALL_BOUNCE);
    this.player.body.setCollideWorldBounds(true, WALL_BOUNCE, WALL_BOUNCE);
    this.player.weaponId = 'pistol';
    this.player.ammo = weapons.pistol.capacity;
    this.player.nextShotAt = 0;
    this.player.reloadUntil = 0;

    this.aimDirection = { x: 1, y: 0 };
    this.updateAimFromDirection();
    this.playerGun = this.createWeaponModel(this.player.weaponId);
    this.playerReloadText = this.createReloadLabel(this.player.x, this.player.y);
  }

  getRandomPlayerSpawn() {
    const margin = WALL_THICKNESS + PLAYER_RADIUS + 120;
    let spawn = { x: this.mapWidth / 2, y: this.mapHeight / 2 };
    for (let attempt = 0; attempt < 20; attempt += 1) {
      spawn = {
        x: Phaser.Math.Between(margin, this.mapWidth - margin),
        y: Phaser.Math.Between(margin, this.mapHeight - margin),
      };
      if (Phaser.Math.Distance.Between(spawn.x, spawn.y, this.merchantX, this.merchantY) > 260) break;
    }
    return spawn;
  }

  createWeaponModel(weaponId) {
    const visual = WEAPON_VISUALS[weaponId] ?? WEAPON_VISUALS.pistol;
    const weapon = this.add.image(0, 0, visual.textureKey)
      .setOrigin(0.05, 0.5)
      .setFlipX(visual.flipSourceX)
      .setDepth(4);
    weapon.setDisplaySize(visual.displayWidth, visual.displayWidth * weapon.height / weapon.width);
    return weapon;
  }

  createReloadLabel(x, y) {
    return this.add.text(x, y - 38, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '14px',
      color: '#ffe18a',
      stroke: '#081122',
      strokeThickness: 4,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(8).setVisible(false);
  }

  setPlayerWeaponModel(weaponId) {
    this.playerGun?.destroy();
    this.playerGun = this.createWeaponModel(weaponId);
    this.updatePlayerGun();
  }

  createWalls() {
    this.walls = this.physics.add.staticGroup();
    this.wallParts = [
      this.add.rectangle(0, 0, 1, WALL_THICKNESS, 0x24466b),
      this.add.rectangle(0, 0, 1, WALL_THICKNESS, 0x24466b),
      this.add.rectangle(0, 0, WALL_THICKNESS, 1, 0x24466b),
      this.add.rectangle(0, 0, WALL_THICKNESS, 1, 0x24466b),
    ];
    const sides = ['top', 'bottom', 'left', 'right'];

    this.wallParts.forEach((wall, index) => {
      wall.side = sides[index];
      wall.setDepth(1);
      this.physics.add.existing(wall, true);
      this.walls.add(wall);
    });
    this.updateWallPositions();
  }

  updateWallPositions() {
    const [top, bottom, left, right] = this.wallParts;
    top
      .setPosition(this.mapWidth / 2, WALL_THICKNESS / 2)
      .setDisplaySize(this.mapWidth, WALL_THICKNESS);
    bottom
      .setPosition(this.mapWidth / 2, this.mapHeight - WALL_THICKNESS / 2)
      .setDisplaySize(this.mapWidth, WALL_THICKNESS);
    left
      .setPosition(WALL_THICKNESS / 2, this.mapHeight / 2)
      .setDisplaySize(WALL_THICKNESS, this.mapHeight);
    right
      .setPosition(this.mapWidth - WALL_THICKNESS / 2, this.mapHeight / 2)
      .setDisplaySize(WALL_THICKNESS, this.mapHeight);
    this.wallParts.forEach((wall) => wall.body.updateFromGameObject());
  }

  createMerchantShop() {
    const shop = this.add.container(this.merchantX, this.merchantY).setDepth(1);
    const building = this.add.rectangle(0, 46, 220, 150, 0x17436b).setStrokeStyle(4, 0x5f9fd1);
    const roof = this.add.graphics();
    roof.fillStyle(0x2c77a5, 1);
    roof.lineStyle(3, 0x8dd1ff, 1);
    roof.beginPath();
    roof.moveTo(-130, -29);
    roof.lineTo(0, -96);
    roof.lineTo(130, -29);
    roof.closePath();
    roof.fillPath();
    roof.strokePath();
    const roofEave = this.add.rectangle(0, -29, 244, 8, 0x2c77a5).setStrokeStyle(2, 0x8dd1ff);
    const door = this.add.rectangle(0, 74, 44, 70, 0x0a1d37).setStrokeStyle(3, 0x8dd1ff);
    const sign = this.add.rectangle(0, -100, 130, 40, 0xf0c85c).setStrokeStyle(3, 0x8c6420);
    const signText = this.add.text(0, -100, '商店', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '22px',
      color: '#38270a',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    shop.add([building, roof, roofEave, door, sign, signText]);

    this.merchant = this.add.circle(this.merchantX, this.merchantY + 20, 22, 0x2f9dff);
    this.merchant.setStrokeStyle(4, 0xa8e2ff).setDepth(3);
    this.shopPrompt = this.add.text(this.merchantX, this.merchantY - 52, '点击商店以购买', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '17px',
      color: '#d8f2ff',
      backgroundColor: '#0d2a48',
      padding: { left: 8, right: 8, top: 5, bottom: 5 },
    }).setOrigin(0.5).setDepth(8).setVisible(false);
  }

  createHud() {
    const textStyle = {
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      fontSize: '18px',
      color: '#f5f9ff',
      stroke: '#081122',
      strokeThickness: 4,
    };
    this.healthWarningOverlay = this.add.rectangle(0, 0, 1, 1, 0xd51f3d, 0)
      .setOrigin(0).setScrollFactor(0).setDepth(19);
    this.proximityBloodVessels = this.add.graphics().setScrollFactor(0).setDepth(18).setAlpha(0);
    this.drawProximityBloodVessels();
    this.healthText = this.add.text(18, 14, '', textStyle).setScrollFactor(0).setDepth(20);
    this.moneyText = this.add.text(18, 42, '', textStyle).setScrollFactor(0).setDepth(20);
    this.weaponText = this.add.text(18, 70, '', {
      ...textStyle,
      fontSize: '16px',
      color: '#d8e8ff',
    }).setScrollFactor(0).setDepth(20);
    this.modeLabel = this.add.text(18, 96, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '12px',
      color: '#888888',
    }).setScrollFactor(0).setDepth(20);
    this.timerText = this.add.text(this.viewWidth / 2, 14, '', textStyle)
      .setOrigin(0.5, 0).setScrollFactor(0).setDepth(20);
    this.gameOverText = this.add.text(this.viewWidth / 2, this.viewHeight / 2, '游戏结束', {
      ...textStyle,
      fontSize: '34px',
      color: '#ff9b9b',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(25).setVisible(false);
    this.deathRestartButton = this.add.container(0, 0)
      .setScrollFactor(0).setDepth(26).setVisible(false);
    this.deathRestartButtonBg = this.add.rectangle(0, 0, 220, 48, 0x2f8f68)
      .setOrigin(0.5).setStrokeStyle(2, 0xa8f0c4).setInteractive({ useHandCursor: true });
    this.deathRestartButtonText = this.add.text(0, 0, '从第一回合开始', {
      ...textStyle,
      fontSize: '16px',
    }).setOrigin(0.5);
    this.deathRestartButton.add([this.deathRestartButtonBg, this.deathRestartButtonText]);
    this.deathMenuButton = this.add.container(0, 0)
      .setScrollFactor(0).setDepth(26).setVisible(false);
    this.deathMenuButtonBg = this.add.rectangle(0, 0, 220, 48, 0x6c4c5c)
      .setOrigin(0.5).setStrokeStyle(2, 0xf1b6c8).setInteractive({ useHandCursor: true });
    this.deathMenuButtonText = this.add.text(0, 0, '返回开始菜单', {
      ...textStyle,
      fontSize: '16px',
    }).setOrigin(0.5);
    this.deathMenuButton.add([this.deathMenuButtonBg, this.deathMenuButtonText]);
    this.deathCheckpointButton = this.add.container(0, 0)
      .setScrollFactor(0).setDepth(26).setVisible(false);
    this.deathCheckpointButtonBg = this.add.rectangle(0, 0, 260, 48, 0x2c638f)
      .setOrigin(0.5).setStrokeStyle(2, 0x9bd6ff).setInteractive({ useHandCursor: true });
    this.deathCheckpointButtonText = this.add.text(0, 0, '返回上一个存档点', {
      ...textStyle,
      fontSize: '16px',
    }).setOrigin(0.5);
    this.deathCheckpointButton.add([this.deathCheckpointButtonBg, this.deathCheckpointButtonText]);
    this.restButton = this.add.container(this.viewWidth - 110, 48)
      .setScrollFactor(0).setDepth(20).setVisible(false);
    this.restButtonBg = this.add.rectangle(0, 0, 180, 44, 0x2f8f68).setOrigin(0.5)
      .setStrokeStyle(2, 0xa8f0c4).setInteractive({ useHandCursor: true });
    this.restButtonText = this.add.text(0, 0, '结束休息', {
      ...textStyle,
      fontSize: '17px',
    }).setOrigin(0.5);
    this.restButton.add([this.restButtonBg, this.restButtonText]);

    this.pauseButton = this.add.container(this.viewWidth - 38, 34)
      .setScrollFactor(0).setDepth(25).setVisible(false);
    this.pauseButtonBg = this.add.circle(0, 0, 22, 0x17385a)
      .setStrokeStyle(2, 0x9bd6ff);
    this.pauseButtonText = this.add.text(0, 0, '⚙', {
      ...textStyle,
      fontSize: '25px',
      color: '#eaf7ff',
    }).setOrigin(0.5);
    this.pauseButton.add([this.pauseButtonBg, this.pauseButtonText]);

    this.updateHealthText();
    this.updateMoneyText();
    this.updateWeaponText();
    this.updateRoundText(ROUND_DURATION);
  }

  createWeaponInventory() {
    this.inventoryUi = this.add.container(0, 0)
      .setScrollFactor(0)
      .setDepth(24)
      .setVisible(false);
    this.inventoryItems = {};
    WEAPON_ORDER.forEach((weaponId) => {
      const visual = WEAPON_VISUALS[weaponId];
      const background = this.add.rectangle(0, 0, 44, 44, 0x1b3855, 0.94)
        .setStrokeStyle(2, 0x6f9fc3);
      const icon = this.add.image(0, 0, visual.textureKey).setOrigin(0.5);
      const number = this.add.text(0, 0, visual.label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '11px',
        color: '#f5f9ff',
        stroke: '#081122',
        strokeThickness: 3,
      }).setOrigin(0.5);
      this.inventoryUi.add([background, icon, number]);
      this.inventoryItems[weaponId] = { background, icon, number };
    });
    this.updateWeaponInventoryLayout();
  }

  updateWeaponInventoryLayout() {
    if (!this.inventoryUi) return;
    const compact = this.viewWidth < 620;
    const itemSize = compact ? 38 : 48;
    const iconSize = compact ? 30 : 38;
    const gap = compact ? 4 : 8;
    const visibleIds = this.inventoryWeaponIds;
    const totalWidth = Math.max(0, visibleIds.length * itemSize + Math.max(0, visibleIds.length - 1) * gap);
    const startX = (this.viewWidth - totalWidth) / 2 + itemSize / 2;
    const y = compact
      ? this.viewHeight - JOYSTICK_BASE_RADIUS * 2 - 42
      : this.viewHeight - 32;
    visibleIds.forEach((weaponId, index) => {
      const item = this.inventoryItems[weaponId];
      const x = startX + index * (itemSize + gap);
      item.background.setPosition(x, y).setDisplaySize(itemSize, itemSize);
      item.icon.setPosition(x, y).setDisplaySize(iconSize, iconSize);
      item.number.setPosition(x - itemSize / 2 + 7, y - itemSize / 2 + 7);
    });
  }

  updateWeaponInventory() {
    if (!this.inventoryUi) return;
    this.inventoryWeaponIds = WEAPON_ORDER
      .filter((weaponId) => this.ownedWeapons.has(weaponId));
    Object.entries(this.inventoryItems).forEach(([weaponId, item]) => {
      item.background.setVisible(this.inventoryWeaponIds.includes(weaponId));
      item.icon.setVisible(this.inventoryWeaponIds.includes(weaponId));
      item.number.setVisible(this.inventoryWeaponIds.includes(weaponId));
    });
    this.updateWeaponInventoryLayout();
    this.updateWeaponInventorySelection();
  }

  updateWeaponInventorySelection() {
    if (!this.inventoryItems) return;
    Object.entries(this.inventoryItems).forEach(([weaponId, item]) => {
      const selected = weaponId === this.player?.weaponId;
      item.background.setFillStyle(selected ? 0x2c638f : 0x1b3855, 0.94);
      item.background.setStrokeStyle(2, selected ? 0xffd447 : 0x6f9fc3);
    });
  }

  setWeaponInventoryVisible(visible) {
    this.inventoryUi?.setVisible(visible);
  }

  isInventoryPointer(pointer) {
    if (!this.inventoryUi?.visible) return false;
    return this.inventoryWeaponIds.some((weaponId) => {
      const item = this.inventoryItems[weaponId];
      return Phaser.Geom.Rectangle.Contains(item.background.getBounds(), pointer.x, pointer.y);
    });
  }

  switchWeapon(weaponId) {
    if (!this.playerAlive || !this.ownedWeapons.has(weaponId) || !weapons[weaponId]) return false;
    if (this.player.weaponId === weaponId) return true;
    this.weaponAmmo.set(this.player.weaponId, this.player.ammo);
    this.weaponReloadUntil.set(this.player.weaponId, this.player.reloadUntil);
    this.player.weaponId = weaponId;
    this.player.ammo = this.weaponAmmo.has(weaponId)
      ? this.weaponAmmo.get(weaponId)
      : weapons[weaponId].capacity;
    this.player.reloadUntil = this.weaponReloadUntil.get(weaponId) ?? 0;
    this.player.nextShotAt = this.time.now;
    this.setPlayerWeaponModel(weaponId);
    this.updateWeaponText();
    this.updateWeaponInventorySelection();
    return true;
  }

  switchWeaponByIndex(index) {
    const weaponId = WEAPON_ORDER[index];
    return weaponId ? this.switchWeapon(weaponId) : false;
  }

  switchWeaponFromPointer(pointer) {
    const weaponId = this.inventoryWeaponIds.find((id) => {
      return Phaser.Geom.Rectangle.Contains(this.inventoryItems[id].background.getBounds(), pointer.x, pointer.y);
    });
    return weaponId ? this.switchWeapon(weaponId) : false;
  }

  handleWheel(pointer, currentlyOver, deltaX, deltaY) {
    if (this.deviceMode !== 'computer' || this.menuMode !== null || this.shopOpen || !this.playerAlive) return;
    if (this.roundState !== 'active' && this.roundState !== 'rest') return;
    const currentIndex = this.inventoryWeaponIds.indexOf(this.player.weaponId);
    if (currentIndex < 0 || this.inventoryWeaponIds.length < 2) return;
    const step = deltaY > 0 ? 1 : -1;
    const nextIndex = (currentIndex + step + this.inventoryWeaponIds.length) % this.inventoryWeaponIds.length;
    this.switchWeapon(this.inventoryWeaponIds[nextIndex]);
    pointer.event?.preventDefault?.();
  }

  createKillMilestoneUi() {
    this.killMilestoneUi = this.add.container(this.viewWidth / 2, this.viewHeight / 2)
      .setScrollFactor(0)
      .setDepth(50)
      .setVisible(false);
    this.killMilestonePanel = this.add.rectangle(0, 0, 360, 360, 0x10253d, 0.94)
      .setStrokeStyle(3, 0xffd447);
    this.killMilestoneImage = this.add.image(0, 24, 'kill-milestone-1').setOrigin(0.5);
    this.killMilestoneText = this.add.text(0, -140, '恭喜击杀5名敌人！', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '26px',
      color: '#ffe18a',
      stroke: '#081122',
      strokeThickness: 5,
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);
    this.killMilestoneUi.add([
      this.killMilestonePanel,
      this.killMilestoneImage,
      this.killMilestoneText,
    ]);
    this.updateKillMilestoneLayout();
  }

  updateKillMilestoneLayout() {
    if (!this.killMilestoneUi) return;
    this.killMilestoneUi.setPosition(this.viewWidth / 2, this.viewHeight / 2);
    const sourceImage = this.killMilestoneImage.texture.getSourceImage();
    const maxWidth = Math.min(430, this.viewWidth * 0.72);
    const maxHeight = Math.min(290, this.viewHeight * 0.44);
    const scale = Math.min(maxWidth / sourceImage.width, maxHeight / sourceImage.height);
    this.killMilestoneImage.setScale(scale).setPosition(0, 28);
    const panelWidth = Math.min(this.viewWidth - 24, Math.max(330, this.killMilestoneImage.displayWidth + 48));
    const panelHeight = Math.min(this.viewHeight - 24, this.killMilestoneImage.displayHeight + 104);
    this.killMilestonePanel.setSize(panelWidth, panelHeight);
    this.killMilestoneText.setPosition(0, -panelHeight / 2 + 36)
      .setWordWrapWidth(panelWidth - 24);
  }

  showKillMilestone() {
    const imageIndex = Phaser.Math.Between(1, 7);
    this.killMilestoneImage.setTexture(`kill-milestone-${imageIndex}`);
    this.killMilestoneText.setText(`恭喜击杀${this.enemyKillCount}名敌人！`);
    this.updateKillMilestoneLayout();
    this.killMilestoneHideEvent?.remove(false);
    this.killMilestoneUi.setVisible(true).setAlpha(1);
    this.playAudioEffect('milestone');
    this.killMilestoneHideEvent = this.time.delayedCall(KILL_MILESTONE_DURATION, () => {
      this.killMilestoneUi.setVisible(false).setAlpha(0);
    });
  }

  drawProximityBloodVessels() {
    if (!this.proximityBloodVessels) return;
    const width = this.viewWidth;
    const height = this.viewHeight;
    this.proximityBloodVessels.clear();
    const paths = [
      [[0, height * 0.12], [22, height * 0.2], [8, height * 0.32], [34, height * 0.42], [16, height * 0.58], [0, height * 0.68]],
      [[0, height * 0.77], [32, height * 0.7], [14, height * 0.86], [48, height * 0.95]],
      [[width, height * 0.14], [width - 24, height * 0.25], [width - 8, height * 0.38], [width - 38, height * 0.49], [width - 15, height * 0.66], [width, height * 0.76]],
      [[width, height * 0.86], [width - 38, height * 0.82], [width - 14, height * 0.96]],
      [[width * 0.12, 0], [width * 0.2, 22], [width * 0.34, 8], [width * 0.47, 34]],
      [[width * 0.66, 0], [width * 0.58, 24], [width * 0.77, 10], [width * 0.9, 38]],
      [[width * 0.1, height], [width * 0.22, height - 28], [width * 0.38, height - 10], [width * 0.5, height]],
      [[width * 0.62, height], [width * 0.72, height - 24], [width * 0.86, height - 8], [width, height - 36]],
    ];
    paths.forEach((path, index) => {
      this.proximityBloodVessels.lineStyle(index % 3 === 0 ? 3 : 2, index % 2 === 0 ? 0x94152e : 0x5f0c22, 0.9);
      this.proximityBloodVessels.beginPath();
      this.proximityBloodVessels.moveTo(path[0][0], path[0][1]);
      path.slice(1).forEach(([x, y]) => this.proximityBloodVessels.lineTo(x, y));
      this.proximityBloodVessels.strokePath();
    });
  }

  updateHudLayout() {
    this.viewWidth = this.scale.width;
    this.viewHeight = this.scale.height;
    this.healthText.setPosition(18, 14);
    this.moneyText.setPosition(18, 42);
    this.weaponText.setPosition(18, 70);
    this.timerText.setPosition(this.viewWidth / 2, 14);
    this.gameOverText.setPosition(this.viewWidth / 2, this.viewHeight / 2);
    const deathButtonWidth = Math.min(220, Math.max(132, (this.viewWidth - 44) / 2));
    const deathButtonY = Math.max(54, this.viewHeight - 56);
    const deathButtonOffset = deathButtonWidth / 2 + 8;
    this.deathRestartButton.setPosition(this.viewWidth / 2 - deathButtonOffset, deathButtonY);
    this.deathRestartButtonBg.setDisplaySize(deathButtonWidth, 48);
    this.deathRestartButtonText.setPosition(0, 0);
    this.deathMenuButton.setPosition(this.viewWidth / 2 + deathButtonOffset, deathButtonY);
    this.deathMenuButtonBg.setDisplaySize(deathButtonWidth, 48);
    this.deathMenuButtonText.setPosition(0, 0);
    this.deathCheckpointButton.setPosition(this.viewWidth / 2, Math.max(110, deathButtonY - 64));
    this.deathCheckpointButtonBg.setDisplaySize(Math.min(260, this.viewWidth - 32), 48);
    this.deathCheckpointButtonText.setPosition(0, 0);
    this.restButton.setPosition(this.viewWidth - 110, 48);
    this.pauseButton.setPosition(this.viewWidth - 38, 34);
    this.healthWarningOverlay.setSize(this.viewWidth, this.viewHeight);
    this.drawProximityBloodVessels();
    this.updateCheckpointLayout();
    this.updateKillMilestoneLayout();
    this.updateShopLayout();
    this.updateJoystickLayout();
    this.updateWeaponInventoryLayout();
    this.updateMenuLayout();
    this.updatePauseLayout();
  }

  resizeWorld(gameSize) {
    this.viewWidth = gameSize.width;
    this.viewHeight = gameSize.height;
    this.physics.world.setBounds(0, 0, this.mapWidth, this.mapHeight);
    this.updateWallPositions();
    this.player.x = Phaser.Math.Clamp(this.player.x, WALL_THICKNESS + PLAYER_RADIUS, this.mapWidth - WALL_THICKNESS - PLAYER_RADIUS);
    this.player.y = Phaser.Math.Clamp(this.player.y, WALL_THICKNESS + PLAYER_RADIUS, this.mapHeight - WALL_THICKNESS - PLAYER_RADIUS);
    this.cameras.main.setBounds(0, 0, this.mapWidth, this.mapHeight);
    this.updateHudLayout();
    this.updatePlayerGun();
  }

  updateAim(pointer) {
    if (pointer.id === this.joystickPointerId) {
      this.updateJoystick(pointer);
      return;
    }
    if (pointer.id === this.aimJoystickPointerId) {
      this.updateAimJoystick(pointer);
      return;
    }
    if (this.deviceMode === 'mobile') return;
    this.setAimFromWorldPoint(pointer.worldX, pointer.worldY);
  }

  setAimFromWorldPoint(x, y) {
    this.aimX = x;
    this.aimY = y;
    const dx = x - this.player.x;
    const dy = y - this.player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0.001) {
      this.aimDirection = { x: dx / distance, y: dy / distance };
    }
  }

  updateAimFromDirection() {
    this.aimX = this.player.x + this.aimDirection.x * 1000;
    this.aimY = this.player.y + this.aimDirection.y * 1000;
  }

  createAimGuide() {
    this.aimGuide = this.add.graphics()
      .setDepth(2)
      .setVisible(false);
  }

  getAimGuideWallHit(x, y, directionX, directionY) {
    const minX = WALL_THICKNESS + BULLET_RADIUS;
    const maxX = this.mapWidth - WALL_THICKNESS - BULLET_RADIUS;
    const minY = WALL_THICKNESS + BULLET_RADIUS;
    const maxY = this.mapHeight - WALL_THICKNESS - BULLET_RADIUS;
    const distanceToVerticalWall = directionX > 0
      ? (maxX - x) / directionX
      : directionX < 0 ? (minX - x) / directionX : Infinity;
    const distanceToHorizontalWall = directionY > 0
      ? (maxY - y) / directionY
      : directionY < 0 ? (minY - y) / directionY : Infinity;
    const distance = Math.min(distanceToVerticalWall, distanceToHorizontalWall);

    if (!Number.isFinite(distance) || distance <= 0) return null;
    return {
      x: x + directionX * distance,
      y: y + directionY * distance,
      hitsVertical: Math.abs(distanceToVerticalWall - distance) < 0.001,
      hitsHorizontal: Math.abs(distanceToHorizontalWall - distance) < 0.001,
      distance,
    };
  }

  getAimGuideScreenHit(x, y, directionX, directionY) {
    const view = this.cameras.main.worldView;
    const distanceToLeft = directionX < 0 ? (view.x - x) / directionX : Infinity;
    const distanceToRight = directionX > 0 ? (view.right - x) / directionX : Infinity;
    const distanceToTop = directionY < 0 ? (view.y - y) / directionY : Infinity;
    const distanceToBottom = directionY > 0 ? (view.bottom - y) / directionY : Infinity;
    const distance = Math.min(distanceToLeft, distanceToRight, distanceToTop, distanceToBottom);

    if (!Number.isFinite(distance) || distance <= 0) return null;
    return {
      x: x + directionX * distance,
      y: y + directionY * distance,
      distance,
    };
  }

  getAimGuideSegmentHit(x, y, directionX, directionY) {
    const wallHit = this.getAimGuideWallHit(x, y, directionX, directionY);
    const screenHit = this.getAimGuideScreenHit(x, y, directionX, directionY);
    if (!wallHit) return screenHit ? { ...screenHit, isWall: false } : null;
    if (!screenHit || wallHit.distance <= screenHit.distance) return { ...wallHit, isWall: true };
    return { ...screenHit, isWall: false };
  }

  getAimGuideAngles(baseAngle) {
    const pelletCount = weapons[this.player.weaponId]?.pelletCount ?? 1;
    if (pelletCount <= 1) return [baseAngle];
    const center = (pelletCount - 1) / 2;
    return Array.from({ length: pelletCount }, (_, pellet) => baseAngle + (pellet - center) * 0.095);
  }

  updateAimGuide() {
    if (!this.aimGuide) return;
    const shouldShow = this.playerAlive && !this.pauseOpen && !this.shopOpen &&
      this.menuMode === null && this.roundState === 'active';
    if (!shouldShow) {
      this.aimGuide.clear().setVisible(false);
      return;
    }

    const directionLength = Math.hypot(this.aimX - this.player.x, this.aimY - this.player.y);
    const directionX = directionLength > 0.001 ? (this.aimX - this.player.x) / directionLength : this.aimDirection.x;
    const directionY = directionLength > 0.001 ? (this.aimY - this.player.y) / directionLength : this.aimDirection.y;
    const baseAngle = Math.atan2(directionY, directionX);
    const now = this.time.now;
    const isFlashing = now < this.aimGuideRedUntil && this.aimGuideFlashAngles;
    const angles = isFlashing ? this.aimGuideFlashAngles : this.getAimGuideAngles(baseAngle);
    const guideColor = isFlashing ? AIM_GUIDE_FLASH_COLOR : AIM_GUIDE_COLOR;

    this.aimGuide
      .clear()
      .lineStyle(2, guideColor, 0.82)
      .setVisible(true);

    angles.forEach((angle) => {
      let x = this.player.x + Math.cos(angle) * PISTOL_MUZZLE_DISTANCE;
      let y = this.player.y + Math.sin(angle) * PISTOL_MUZZLE_DISTANCE;
      let currentDirectionX = Math.cos(angle);
      let currentDirectionY = Math.sin(angle);
      let bounceCount = 0;

      while (true) {
        const segmentHit = this.getAimGuideSegmentHit(x, y, currentDirectionX, currentDirectionY);
        if (!segmentHit) break;
        this.aimGuide.lineBetween(x, y, segmentHit.x, segmentHit.y);

        if (!segmentHit.isWall || bounceCount >= AIM_GUIDE_MAX_BOUNCES) break;

        x = segmentHit.x;
        y = segmentHit.y;
        if (segmentHit.hitsVertical) currentDirectionX *= -1;
        if (segmentHit.hitsHorizontal) currentDirectionY *= -1;
        x += currentDirectionX * 0.1;
        y += currentDirectionY * 0.1;
        bounceCount += 1;
      }
    });
  }

  updatePlayerGun() {
    if (!this.playerGun || !this.player) return;
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.aimX, this.aimY);
    const aimingLeft = Math.cos(angle) < 0;
    const recoilDuration = Math.max(1, this.weaponRecoilUntil - this.weaponRecoilStartedAt);
    const recoilProgress = Phaser.Math.Clamp(
      (this.time.now - this.weaponRecoilStartedAt) / recoilDuration,
      0,
      1,
    );
    const recoil = this.time.now < this.weaponRecoilUntil
      ? Math.sin(recoilProgress * Math.PI) * this.weaponRecoilDistance
      : 0;
    this.playerGun
      .setPosition(this.player.x - Math.cos(angle) * recoil, this.player.y - Math.sin(angle) * recoil)
      .setRotation(angle)
      // Keep the side-view weapon upright while it rotates toward the left.
      .setFlipY(aimingLeft);
    this.updateReloadLabel(this.playerReloadText, this.player.x, this.player.y, this.player.reloadUntil);
  }

  triggerCombatShake(duration = 60, intensity = 0.002) {
    if (!this.cameras?.main || this.pauseOpen || this.storyJumpscareActive) return;
    const now = this.time.now;
    if (now < this.nextCombatShakeAt && intensity <= 0.003) return;
    this.cameras.main.shake(duration, intensity * MOBILE_QUALITY_PROFILES[mobileQualityTier].shake);
    this.nextCombatShakeAt = now + 28;
  }

  updateMobileRenderQuality() {
    if (!isMobileHardware || selectedQualityMode !== 'auto' ||
      this.time.now < this.nextMobilePerformanceCheckAt) return;
    this.nextMobilePerformanceCheckAt = this.time.now + 4000;

    if (this.game.loop.actualFps < 38) {
      this.mobileLowFpsSamples += 1;
    } else {
      this.mobileLowFpsSamples = 0;
    }

    // 连续两次采样都掉帧才降档，避免短暂卡顿导致画质反复变化。
    if (this.mobileLowFpsSamples >= 2 && mobileQualityTier > 0) {
      mobileQualityTier -= 1;
      this.game.renderer.config.antialias = MOBILE_QUALITY_PROFILES[mobileQualityTier].antialias;
      this.mobileLowFpsSamples = 0;
    }
  }

  cycleQualityMode() {
    const currentIndex = QUALITY_MODE_ORDER.indexOf(selectedQualityMode);
    const nextIndex = (currentIndex + 1) % QUALITY_MODE_ORDER.length;
    selectedQualityMode = QUALITY_MODE_ORDER[nextIndex];
    mobileQualityTier = selectedQualityMode === 'auto'
      ? detectMobileQualityTier()
      : QUALITY_MODE_ORDER.indexOf(selectedQualityMode) - 1;
    this.game.renderer.config.antialias = MOBILE_QUALITY_PROFILES[mobileQualityTier].antialias;
    this.qualityButtonText.setText(`画质：${QUALITY_MODE_LABELS[selectedQualityMode]}（点击切换）`);
    this.mobileLowFpsSamples = 0;
    try {
      window.localStorage.setItem('ball-story-quality-mode', selectedQualityMode);
    } catch (error) {
      // 存储不可用时仍在当前页面应用所选画质。
    }
  }

  triggerHitStop(duration = HIT_STOP_NORMAL_DURATION) {
    if (!this.playerAlive || this.pauseOpen || this.storyJumpscareActive || this.storyPlayerFrozen) return;
    const now = this.time.now;
    this.hitStopUntil = Math.max(this.hitStopUntil, now + Math.min(HIT_STOP_MAX_DURATION, duration));
    if (this.hitStopActive) return;
    this.hitStopActive = true;
    this.physics.world.pause();
  }

  cancelHitStop() {
    if (!this.hitStopActive) return;
    this.hitStopActive = false;
    this.hitStopUntil = 0;
    if (!this.pauseOpen && !this.time.paused) this.physics.world.resume();
  }

  updateHitStop() {
    if (!this.hitStopActive) return false;
    if (this.time.now >= this.hitStopUntil) {
      this.hitStopActive = false;
      this.hitStopUntil = 0;
      if (!this.pauseOpen && !this.time.paused) this.physics.world.resume();
      return false;
    }
    this.updatePlayerGun();
    return true;
  }

  showWeaponFireFeedback(angle) {
    const feedback = WEAPON_FEEDBACK[this.player.weaponId] ?? WEAPON_FEEDBACK.pistol;
    const now = this.time.now;
    this.weaponRecoilStartedAt = now;
    this.weaponRecoilUntil = now + WEAPON_RECOIL_LIFETIME;
    this.weaponRecoilDistance = feedback.recoil;

    const muzzleX = this.player.x + Math.cos(angle) * PISTOL_MUZZLE_DISTANCE;
    const muzzleY = this.player.y + Math.sin(angle) * PISTOL_MUZZLE_DISTANCE;
    const flash = this.add.graphics()
      .setPosition(muzzleX, muzzleY)
      .setRotation(angle)
      .setScale(0.72)
      .setDepth(7);
    flash.fillStyle(0xfff2a6, 0.96);
    flash.fillCircle(0, 0, 7);
    flash.fillTriangle(2, -7, 38 * feedback.flashScale, 0, 2, 7);
    flash.lineStyle(3, 0xffbd45, 0.9);
    flash.lineBetween(0, 0, 42 * feedback.flashScale, 0);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 1.28,
      duration: 70,
      ease: 'Cubic.easeOut',
      onComplete: () => flash.destroy(),
    });

    if (now >= this.nextWeaponShakeAt) {
      this.triggerCombatShake(55, feedback.shake);
      this.nextWeaponShakeAt = now + 45;
    }
  }

  isPrimaryPointer(pointer) {
    const nativeEvent = pointer.event;
    return pointer.pointerType === 'touch' || pointer.button === 0 ||
      nativeEvent?.button === 0 || nativeEvent?.which === 1;
  }

  handlePointerDown(pointer) {
    this.updateAim(pointer);
    if (this.storyJumpscareActive) return;
    if (this.pauseOpen) {
      if (this.isPrimaryPointer(pointer)) {
        if (Phaser.Geom.Rectangle.Contains(this.pauseReturnButton.getBounds(), pointer.x, pointer.y)) {
          this.togglePause();
        } else if (Phaser.Geom.Rectangle.Contains(this.pauseRestartButton.getBounds(), pointer.x, pointer.y)) {
          this.restartFromFirstRound();
        } else if (Phaser.Geom.Rectangle.Contains(this.pauseMenuButton.getBounds(), pointer.x, pointer.y)) {
          this.returnToStartMenu();
        }
      }
      return;
    }
    if (this.pauseButton.visible && this.isPrimaryPointer(pointer) &&
      Phaser.Geom.Rectangle.Contains(this.pauseButtonBg.getBounds(), pointer.x, pointer.y)) {
      this.togglePause();
      return;
    }
    if (!this.playerAlive) {
      if (!this.isPrimaryPointer(pointer)) return;
      if (Phaser.Geom.Rectangle.Contains(this.deathRestartButtonBg.getBounds(), pointer.x, pointer.y)) {
        this.restartFromFirstRound();
      } else if (Phaser.Geom.Rectangle.Contains(this.deathMenuButtonBg.getBounds(), pointer.x, pointer.y)) {
        this.returnToStartMenu();
      } else if (this.deathCheckpointButton.visible &&
        Phaser.Geom.Rectangle.Contains(this.deathCheckpointButtonBg.getBounds(), pointer.x, pointer.y)) {
        this.restoreCheckpoint();
      }
      return;
    }
    if (this.menuMode === 'main') {
      if (!this.isPrimaryPointer(pointer)) return;
      if (Phaser.Geom.Rectangle.Contains(this.qualityButton.getBounds(), pointer.x, pointer.y)) {
        this.cycleQualityMode();
      } else if (Phaser.Geom.Rectangle.Contains(this.startGameButton.getBounds(), pointer.x, pointer.y)) {
        this.showInstructions();
      } else if (Phaser.Geom.Rectangle.Contains(this.exitGameButton.getBounds(), pointer.x, pointer.y)) {
        this.requestExitGame();
      }
      return;
    }
    if (this.menuMode === 'instructions') {
      if (!this.isPrimaryPointer(pointer)) return;
      if (Phaser.Geom.Rectangle.Contains(this.mobileModeButton.getBounds(), pointer.x, pointer.y)) {
        this.selectDeviceMode('mobile');
      } else if (Phaser.Geom.Rectangle.Contains(this.computerModeButton.getBounds(), pointer.x, pointer.y)) {
        this.selectDeviceMode('computer');
      }
      return;
    }
    if (this.menuMode === 'modeSelection') {
      if (!this.isPrimaryPointer(pointer)) return;
      if (Phaser.Geom.Rectangle.Contains(this.endlessModeButton.getBounds(), pointer.x, pointer.y)) {
        this.selectGameMode('endless');
      } else if (Phaser.Geom.Rectangle.Contains(this.cheatModeButton.getBounds(), pointer.x, pointer.y)) {
        this.selectGameMode('cheat');
      } else if (Phaser.Geom.Rectangle.Contains(this.storyModeButton.getBounds(), pointer.x, pointer.y)) {
        this.selectGameMode('story');
      } else if (Phaser.Geom.Rectangle.Contains(this.returnToDeviceButton.getBounds(), pointer.x, pointer.y)) {
        this.returnToDeviceSelection();
      } else if (Phaser.Geom.Rectangle.Contains(this.enterGameButton.getBounds(), pointer.x, pointer.y)) {
        this.beginGame();
      }
      return;
    }
    if (this.shopOpen) {
      if (!this.isPrimaryPointer(pointer)) return;
      this.handleShopPointerDown(pointer);
      return;
    }
    if (!this.isPrimaryPointer(pointer)) return;

    if (this.deviceMode === 'mobile' && this.reloadButton?.visible &&
      Phaser.Geom.Rectangle.Contains(this.reloadButtonBg.getBounds(), pointer.x, pointer.y)) {
      this.reloadPlayerWeapon();
      return;
    }

    if (this.deviceMode === 'mobile' && this.roundState === 'active' && this.isJoystickPointer(pointer)) {
      this.joystickPointerId = pointer.id;
      this.updateJoystick(pointer);
      return;
    }

    if (this.deviceMode === 'mobile' && this.roundState === 'active' && this.isAimJoystickPointer(pointer)) {
      this.aimJoystickPointerId = pointer.id;
      this.updateAimJoystick(pointer);
      return;
    }

    if (this.isInventoryPointer(pointer)) {
      this.switchWeaponFromPointer(pointer);
      return;
    }

    if (this.roundState === 'rest') {
      if (this.restButton.visible && Phaser.Geom.Rectangle.Contains(this.restButtonBg.getBounds(), pointer.x, pointer.y)) {
        this.startNextRound();
        return;
      }
      if (this.playerNearMerchant() && Phaser.Math.Distance.Between(pointer.worldX, pointer.worldY, this.merchant.x, this.merchant.y) <= SHOP_CLICK_RANGE) {
        this.openShop();
      }
      return;
    }

    if (this.playerNearMerchant() && Phaser.Math.Distance.Between(pointer.worldX, pointer.worldY, this.merchant.x, this.merchant.y) <= SHOP_CLICK_RANGE) {
      this.openShop();
      return;
    }

    if (this.deviceMode === 'mobile') {
      this.setAimFromWorldPoint(pointer.worldX, pointer.worldY);
    }
    this.fireInputHeld = true;
    this.firePointerId = pointer.id;
    this.firePlayerBullet();
  }

  handleShopPointerDown(pointer) {
    const containsPointer = (gameObject) => {
      const bounds = gameObject.getBounds();
      return Phaser.Geom.Rectangle.Contains(bounds, pointer.x, pointer.y);
    };
    const selectedCard = this.shopCards.find((card) => containsPointer(card.background));
    if (selectedCard) {
      this.selectProduct(selectedCard.product.id);
    } else if (containsPointer(this.buyButton)) {
      this.purchaseSelectedProduct();
    } else if (containsPointer(this.exitButton)) {
      this.closeShop();
    }
  }

  handlePointerUp(pointer) {
    if (this.joystickPointerId !== null && pointer?.id === this.joystickPointerId) {
      this.resetJoystick();
    }
    if (this.aimJoystickPointerId !== null && pointer?.id === this.aimJoystickPointerId) {
      this.resetAimJoystick();
    }
    if (this.firePointerId === pointer?.id) {
      this.firePointerId = null;
      this.fireInputHeld = false;
    }
  }

  handleCheatKey(event) {
    if (event.repeat) return;
    const key = event.key?.toLowerCase();
    if (key === 'escape') {
      if (this.deviceMode === 'computer' && this.menuMode === null) {
        event.preventDefault();
        this.togglePause();
      }
      return;
    }
    if (key === 'r') {
      event.preventDefault();
      if (this.deviceMode === 'computer') this.reloadPlayerWeapon();
      return;
    }
    if (this.deviceMode !== 'computer') return;
    if (this.roundState !== 'active' && this.roundState !== 'rest') return;
    if (WEAPON_KEY_PATTERN.test(key)) {
      event.preventDefault();
      this.switchWeaponByIndex(Number(key) - 1);
      return;
    }
    if (key === 'k') {
      event.preventDefault();
      this.killAllEnemiesCheat();
    } else if (key === 'm') {
      event.preventDefault();
      this.money += 10;
      this.updateMoneyText();
    } else if (key === 'j') {
      // 调试快捷键：直接跳转到第5回合
      event.preventDefault();
      this.roundNumber = STORY_BOSS_ROUND - 1;
      this.enterRest();
    }
  }

  killAllEnemiesCheat() {
    if (!this.playerAlive || this.roundState !== 'active') return;
    this.enemies.getChildren().forEach((enemy) => {
      if (enemy.active) this.destroyEnemy(enemy, true);
    });
    this.enterRest();
  }

  firePlayerBullet() {
    if (!this.playerAlive || this.roundState !== 'active') return false;
    const now = this.time.now;
    const weapon = weapons[this.player.weaponId];
    this.finishPlayerReload();
    if (now < this.player.nextShotAt) return false;
    if (!this.cheatMode && now < this.player.reloadUntil) return false;
    if (!this.cheatMode && Number.isFinite(weapon.capacity) && this.player.ammo <= 0) {
      this.player.ammo = weapon.capacity;
      this.player.reloadUntil = 0;
    }

    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.aimX, this.aimY);
    const bulletSpeed = weapon.bulletSpeed ?? BULLET_SPEED;
    const shotAngles = [];
    if (weapon.pelletCount) {
      const center = (weapon.pelletCount - 1) / 2;
      for (let pellet = 0; pellet < weapon.pelletCount; pellet += 1) {
        const spread = (pellet - center) * 0.095 + Phaser.Math.FloatBetween(-0.025, 0.025);
        const shotAngle = angle + spread;
        shotAngles.push(shotAngle);
        this.createBulletAtAngle(this.player, shotAngle, 'player', 0xffe79a, bulletSpeed * 0.92, { damage: weapon.damage });
      }
    } else {
      shotAngles.push(angle);
      this.createBulletAtAngle(this.player, angle, 'player', 0xfff0a6, bulletSpeed, {
        damage: weapon.damage,
        maxHits: weapon.maxHits ?? 1,
        explosionRadius: weapon.explosionRadius ?? 0,
        explosionDamage: weapon.explosionDamage ?? 0,
      });
    }
    this.aimGuideFlashAngles = shotAngles;
    this.aimGuideRedUntil = now + AIM_GUIDE_FLASH_DURATION;
    this.showWeaponFireFeedback(angle);
    this.playAudioEffect('gunshot');

    if (!this.cheatMode && Number.isFinite(weapon.capacity)) {
      this.player.ammo -= 1;
      if (this.player.ammo === 0) {
        this.player.reloadUntil = now + weapon.reloadTime;
        if (weapon.reloadTime > 0) this.playAudioEffect('reload');
      }
    }
    const fireInterval = this.cheatMode ? 0 : (this.deviceMode === 'mobile' && weapon.mobileFireInterval
      ? weapon.mobileFireInterval
      : weapon.fireInterval);
    this.player.nextShotAt = now + fireInterval;
    this.updateWeaponText();
    return true;
  }

  finishPlayerReload() {
    if (!this.player?.reloadUntil || this.time.now < this.player.reloadUntil) return false;
    const weapon = weapons[this.player.weaponId];
    if (!weapon || !Number.isFinite(weapon.capacity) || this.cheatMode) {
      this.player.reloadUntil = 0;
      return false;
    }
    this.player.ammo = weapon.capacity;
    this.player.reloadUntil = 0;
    this.updateWeaponText();
    return true;
  }

  reloadPlayerWeapon() {
    if (!this.playerAlive || this.pauseOpen || this.shopOpen || this.storyJumpscareActive || this.storyPlayerFrozen) return false;
    if (this.roundState !== 'active' && this.roundState !== 'rest') return false;
    const weapon = weapons[this.player.weaponId];
    if (!weapon || this.cheatMode || !Number.isFinite(weapon.capacity) || weapon.reloadTime <= 0) return false;
    this.finishPlayerReload();
    if (this.time.now < this.player.reloadUntil || this.player.ammo >= weapon.capacity) return false;
    this.player.reloadUntil = this.time.now + weapon.reloadTime;
    this.playAudioEffect('reload');
    this.updateWeaponText();
    return true;
  }

  fireEnemyBullet(enemy) {
    if (!this.playerAlive || !enemy.active || !enemy.insideArena) return;
    const weapon = weapons[enemy.weaponId];
    if (this.time.now < enemy.reloadUntil) return;
    if (Number.isFinite(weapon.capacity) && enemy.ammo <= 0) {
      enemy.ammo = weapon.capacity;
      enemy.reloadUntil = 0;
    }
    const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
    const bulletSpeed = weapon.bulletSpeed ?? BULLET_SPEED;
    if (weapon.pelletCount) {
      const center = (weapon.pelletCount - 1) / 2;
      for (let pellet = 0; pellet < weapon.pelletCount; pellet += 1) {
        const spread = (pellet - center) * 0.095 + Phaser.Math.FloatBetween(-0.025, 0.025);
        this.createBulletAtAngle(enemy, angle + spread, 'enemy', 0xff8e8e, bulletSpeed * 0.92, { damage: weapon.damage });
      }
    } else {
      this.createBulletAtAngle(enemy, angle, 'enemy', 0xff8e8e, bulletSpeed, {
        damage: weapon.damage,
        maxHits: weapon.maxHits ?? 1,
      });
    }
    this.playAudioEffect('gunshot');
    if (Number.isFinite(weapon.capacity)) {
      enemy.ammo -= 1;
      if (enemy.ammo === 0) {
        enemy.reloadUntil = this.time.now + weapon.reloadTime;
        if (weapon.reloadTime > 0) this.playAudioEffect('reload');
      }
    }
    const shotInterval = enemy.weaponId === 'pistol' ? enemy.enemyReloadTime : weapon.fireInterval;
    enemy.nextShotAt = this.time.now + shotInterval;
  }

  createBulletAtAngle(shooter, angle, owner, color, speed, options = {}) {
    const directionX = Math.cos(angle);
    const directionY = Math.sin(angle);
    const bullet = this.add.circle(
      shooter.x + directionX * PISTOL_MUZZLE_DISTANCE,
      shooter.y + directionY * PISTOL_MUZZLE_DISTANCE,
      BULLET_RADIUS,
      color,
    );
    bullet.owner = owner;
    bullet.damage = options.damage ?? 1;
    bullet.remainingHits = Math.max(1, options.maxHits ?? 1);
    bullet.explosionRadius = options.explosionRadius ?? 0;
    bullet.explosionDamage = options.explosionDamage ?? 0;
    bullet.hitEnemies = new Set();
    bullet.lastWallBounceAt = -Infinity;
    bullet.setDepth(4);
    this.physics.add.existing(bullet);
    bullet.body.setCircle(BULLET_RADIUS);
    bullet.body.setAllowGravity(false);
    bullet.body.setBounce(BULLET_BOUNCE, BULLET_BOUNCE);
    this.bullets.add(bullet);
    bullet.body.setVelocity(directionX * speed, directionY * speed);
    this.time.delayedCall(BULLET_LIFETIME, () => {
      if (bullet.active) bullet.destroy();
    });
  }

  updateRound() {
    if (this.roundState !== 'active') return;
    if (this.storyMode && ['cutscene', 'boss', 'bossDefeat', 'tunnelEntrance', 'tunnelIntro', 'tunnelChase', 'victory'].includes(this.storyPhase)) {
      this.timerText.setText(['cutscene', 'bossDefeat', 'tunnelEntrance', 'tunnelIntro', 'tunnelChase'].includes(this.storyPhase)
        ? ''
        : '猩红肉块怪 Boss战');
      return;
    }
    const remaining = Math.max(0, ROUND_DURATION - (this.time.now - this.roundStartedAt));
    this.updateRoundText(remaining);
    if (remaining <= 0) {
      this.enterRest();
      return;
    }
    if (this.time.now >= this.nextEnemySpawnAt && this.spawnedEnemyTotal < this.getRoundEnemyLimit()) {
      this.spawnEnemyWave();
      this.nextEnemySpawnAt = this.time.now + ENEMY_SPAWN_INTERVAL;
    }
  }

  updateRoundText(remaining) {
    if (this.roundState === 'rest') {
      this.timerText.setText(`第${this.roundNumber}回合结束`);
      return;
    }
    const seconds = Math.ceil(remaining / 1000);
    const minutesPart = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secondsPart = String(seconds % 60).padStart(2, '0');
    this.timerText.setText(`第${this.roundNumber}回合  ${minutesPart}:${secondsPart}`);
  }

  enterRest() {
    if (this.roundState === 'rest') return;
    this.roundState = 'rest';
    this.fireInputHeld = false;
    this.resetMobileControls();
    this.clearCombatObjects();
    this.restButton.setVisible(this.playerAlive);
    this.updateRoundText(0);
    this.updateShopPrompt();
  }

  startNextRound() {
    if (!this.playerAlive || this.roundState !== 'rest' || this.shopOpen) return;
    this.roundNumber += 1;
    if (this.roundNumber % CHECKPOINT_ROUND_INTERVAL === 0) {
      this.saveCheckpoint();
      this.showCheckpointBanner();
    }
    this.roundState = 'active';
    this.roundStartedAt = this.time.now;
    this.nextEnemySpawnAt = this.time.now + 1000;
    this.spawnedEnemyTotal = 0;
    this.player.nextShotAt = this.time.now;
    this.restButton.setVisible(false);
    this.setMobileControlsVisible(this.deviceMode === 'mobile');
    this.updateRoundText(ROUND_DURATION);
    this.updateShopPrompt();

    // 故事模式第5回合触发剧情
    // 第5回合入口作为故事专用存档点，保留玩家进入 Boss 剧情前的武器。
    if (this.storyMode && this.roundNumber === STORY_BOSS_ROUND) {
      this.saveCheckpoint();
    }
    if (this.storyMode && this.roundNumber === STORY_BOSS_ROUND && !this.storyRound5Triggered) {
      this.triggerStoryRound5();
    }
  }

  beginGame() {
    if (this.roundState !== 'menu') return;
    this.roundState = 'active';
    this.roundStartedAt = this.time.now;
    this.nextEnemySpawnAt = this.time.now + 1000;
    this.spawnedEnemyTotal = 0;
    this.menuMode = null;
    this.menuUi.setVisible(false);
    this.setMobileControlsVisible(this.deviceMode === 'mobile');
    this.resetMobileControls();
    this.setWeaponInventoryVisible(true);
    this.updateRoundText(ROUND_DURATION);

    // 根据模式初始化
    this.cheatMode = this.gameMode === 'cheat';
    this.storyMode = this.gameMode === 'story';
    if (this.cheatMode) {
      this.money = 999999;
      this.updateMoneyText();
    }
    if (this.storyMode) {
      this.storyPhase = 'normal';
      this.storyRound5Triggered = false;
    }
    this.updateModeLabel();

    gameElement.focus();
  }

  resetRunState() {
    this.clearTunnelRun();
    this.clearCombatObjects();
    this.clearCoins();
    this.pauseOpen = false;
    this.freezeStartedAt = 0;
    this.time.paused = false;
    this.hitStopActive = false;
    this.hitStopUntil = 0;
    this.weaponRecoilStartedAt = 0;
    this.weaponRecoilUntil = 0;
    this.weaponRecoilDistance = 0;
    this.physics.world.resume();
    this.shopOpen = false;
    this.shopUi.setVisible(false);
    this.shopPrompt.setVisible(false);
    this.playerAlive = true;
    this.playerMaxHealth = PLAYER_MAX_HEALTH;
    this.playerHealth = this.playerMaxHealth;
    this.money = 0;
    this.roundNumber = 1;
    this.roundState = 'menu';
    this.roundStartedAt = 0;
    this.nextEnemySpawnAt = Infinity;
    this.spawnedEnemyTotal = 0;
    this.roundEnemyLimits = new Map([[1, MAX_ENEMIES_TOTAL]]);
    this.enemyKillCount = 0;
    this.radarOwned = false;
    this.magnetOwned = false;
    this.ownedWeapons = new Set(['pistol']);
    this.weaponAmmo = new Map([['pistol', weapons.pistol.capacity]]);
    this.weaponReloadUntil = new Map([['pistol', 0]]);
    this.fireInputHeld = false;
    this.healthWarningActive = false;
    this.nextHeartbeatAt = 0;
    this.player.weaponId = 'pistol';
    this.player.ammo = weapons.pistol.capacity;
    this.player.reloadUntil = 0;
    this.player.nextShotAt = this.time.now;
    const spawn = this.getRandomPlayerSpawn();
    this.player.setPosition(spawn.x, spawn.y);
    this.player.body.setVelocity(0, 0);
    this.player.body.setAcceleration(0, 0);
    this.player.body.updateFromGameObject();
    this.player.setFillStyle(0xffd447);
    this.setPlayerWeaponModel('pistol');
    this.gameOverText.setVisible(false);
    this.restButton.setVisible(false);
    this.deathRestartButton.setVisible(false);
    this.deathMenuButton.setVisible(false);
    this.deathCheckpointButton.setVisible(false);
    this.checkpoint = null;
    this.checkpointHideEvent?.remove(false);
    this.checkpointUi?.setVisible(false);
    this.pauseUi.setVisible(false);
    this.pauseButton.setVisible(false);
    this.setMobileControlsVisible(false);
    this.setWeaponInventoryVisible(false);
    this.resetMobileControls();
    this.aimDirection = { x: 1, y: 0 };
    this.updateAimFromDirection();
    this.killMilestoneHideEvent?.remove(false);
    this.killMilestoneUi.setVisible(false).setAlpha(1);
    this.updateHealthText();
    this.updateMoneyText();
    this.updateWeaponText();
    this.updateWeaponInventory();
    this.setWeaponInventoryVisible(false);
    this.updatePlayerGun();
    // 重置故事模式状态
    this.cleanupStoryMode();
  }

  cleanupStoryMode() {
    this.clearTunnelRun();
    this.clearNiannianJumpscare();
    this.clearNiannianBossSpit();
    this.clearFleshMouths();
    this.storyRespawnEvent?.remove(false);
    this.storyRespawnEvent = null;
    // 清理 Boss 和已经生成的小怪
    if (this.niannianBoss) {
      this.destroyFleshMonster(this.niannianBoss);
      this.niannianBoss = null;
    }
    this.niannianMinions?.forEach((minion) => this.destroyFleshMonster(minion));
    this.niannianMinions = [];
    this.nextNiannianBossSpitAt = 0;
    this.nextFleshMouthAt = 0;
    this.fleshProximityWarning = 0;
    this.nextFleshProximityShakeAt = 0;
    this.proximityBloodVessels?.setAlpha(0);
    if (this.niannianBossHealthBar) {
      this.niannianBossHealthBar.destroy();
      this.niannianBossHealthBar = null;
    }
    if (this.niannianBossHealthText) {
      this.niannianBossHealthText.destroy();
      this.niannianBossHealthText = null;
    }
    // 清理碎肉块
    this.meatChunks?.forEach((chunk) => chunk.destroy());
    this.meatChunks = [];
    this.meatChunksDestroyed = 0;
    // 清理过场动画元素
    this.storyOverlay?.destroy();
    this.storyOverlay = null;
    this.storyMessageText?.destroy();
    this.storyMessageText = null;
    // 重置状态
    this.storyPhase = 'normal';
    this.storyRound5Triggered = false;
    this.storyRound5Enemy = false;
    this.storyPlayerFrozen = false;
    this.storyCutsceneEndsAt = 0;
    this.niannianBossInvincible = false;
    // 恢复敌人数量限制方法
    this.getRoundEnemyLimit = function() {
      if (!this.roundEnemyLimits.has(this.roundNumber)) {
        const previousLimit = this.roundEnemyLimits.get(this.roundNumber - 1) ?? MAX_ENEMIES_TOTAL;
        this.roundEnemyLimits.set(this.roundNumber, previousLimit + Phaser.Math.Between(3, 5));
      }
      return this.roundEnemyLimits.get(this.roundNumber);
    };
    this.getEnemiesPerWave = function() {
      return Math.min(6, ENEMIES_PER_WAVE + Math.floor((this.roundNumber - 1) / 2));
    };
    this.getRoundActiveEnemyLimit = function() {
      return Math.min(16, MAX_ACTIVE_ENEMIES + Math.floor((this.roundNumber - 1) / 2));
    };
    // 恢复商店位置
    if (this.merchant) {
      this.merchant.setPosition(this.merchantX, this.merchantY);
    }
    // 恢复背景色
    this.cameras.main.setBackgroundColor('#081122');
    // 停止音效
    this.stopStoryAudio();
  }

  destroyFleshMonster(monster) {
    if (!monster) return;
    monster.animationTweens?.forEach((tween) => tween.remove());
    monster.animationTweens = [];
    monster.destroy();
  }

  restartFromFirstRound() {
    this.resetRunState();
    this.roundState = 'active';
    this.menuMode = null;
    this.roundStartedAt = this.time.now;
    this.nextEnemySpawnAt = this.time.now + 1000;
    this.menuUi.setVisible(false);
    this.setMobileControlsVisible(this.deviceMode === 'mobile');
    this.resetMobileControls();
    this.setWeaponInventoryVisible(true);
    this.updateRoundText(ROUND_DURATION);
    gameElement.focus();
  }

  createCheckpointUi() {
    this.checkpointUi = this.add.container(0, 0).setScrollFactor(0).setDepth(24).setVisible(false);
    this.checkpointFlag = this.add.graphics();
    // 旗杆 + 红色三角旗。
    this.checkpointFlag.fillStyle(0xd9e3ee, 1);
    this.checkpointFlag.fillRect(0, -30, 4, 62);
    this.checkpointFlag.fillStyle(0xff2f45, 1);
    this.checkpointFlag.fillTriangle(4, -28, 42, -16, 4, -4);
    this.checkpointText = this.add.text(0, 0, '恭喜来到存档点！', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '26px',
      color: '#ffe18a',
      stroke: '#081122',
      strokeThickness: 5,
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.checkpointUi.add([this.checkpointFlag, this.checkpointText]);
    this.updateCheckpointLayout();
  }

  updateCheckpointLayout() {
    if (!this.checkpointUi) return;
    const bannerY = 108;
    this.checkpointFlag.setPosition(this.viewWidth / 2 - 158, bannerY);
    this.checkpointText.setPosition(this.viewWidth / 2 + 24, bannerY);
  }

  showCheckpointBanner() {
    this.updateCheckpointLayout();
    this.checkpointHideEvent?.remove(false);
    this.checkpointUi.setVisible(true).setAlpha(1);
    this.checkpointHideEvent = this.time.delayedCall(CHECKPOINT_BANNER_DURATION, () => {
      this.checkpointUi.setVisible(false);
    });
  }

  // 每 CHECKPOINT_ROUND_INTERVAL 回合开始时保存一份状态快照。
  saveCheckpoint() {
    this.weaponAmmo.set(this.player.weaponId, this.player.ammo);
    this.weaponReloadUntil.set(this.player.weaponId, this.player.reloadUntil);
    this.checkpoint = {
      roundNumber: this.roundNumber,
      playerMaxHealth: this.playerMaxHealth,
      playerHealth: this.playerHealth,
      money: this.money,
      radarOwned: this.radarOwned,
      magnetOwned: this.magnetOwned,
      ownedWeapons: new Set(this.ownedWeapons),
      weaponAmmo: new Map(this.weaponAmmo),
      weaponReloadUntil: new Map(this.weaponReloadUntil),
      roundEnemyLimits: new Map(this.roundEnemyLimits),
      weaponId: this.player.weaponId,
    };
  }

  restoreCheckpoint() {
    const checkpoint = this.checkpoint;
    if (!checkpoint) return;
    const deathLoadout = this.storyDeathLoadout;
    const restartStory = Boolean(deathLoadout?.restartStory && this.storyMode);
    const loadout = deathLoadout ?? checkpoint;
    this.resetRunState();
    // resetRunState 会清空存档点，这里恢复引用以便反复重试。
    this.checkpoint = checkpoint;
    this.roundNumber = restartStory ? STORY_BOSS_ROUND : checkpoint.roundNumber;
    this.roundEnemyLimits = new Map(checkpoint.roundEnemyLimits);
    this.playerMaxHealth = checkpoint.playerMaxHealth;
    this.playerHealth = checkpoint.playerHealth;
    this.money = checkpoint.money;
    this.radarOwned = checkpoint.radarOwned;
    this.magnetOwned = checkpoint.magnetOwned;
    this.ownedWeapons = new Set(loadout.ownedWeapons);
    this.weaponAmmo = new Map(loadout.weaponAmmo);
    this.weaponReloadUntil = new Map(loadout.weaponReloadUntil ?? []);
    this.player.weaponId = loadout.weaponId;
    this.player.ammo = this.weaponAmmo.get(loadout.weaponId) ?? weapons[loadout.weaponId].capacity;
    this.player.reloadUntil = this.weaponReloadUntil.get(loadout.weaponId) ?? 0;
    this.player.nextShotAt = this.time.now;
    this.storyMode = this.gameMode === 'story';
    this.storyRound5Triggered = false;
    this.storyRound5Enemy = false;
    this.roundState = 'active';
    this.menuMode = null;
    this.roundStartedAt = this.time.now;
    this.nextEnemySpawnAt = this.time.now + 1000;
    this.menuUi.setVisible(false);
    this.setMobileControlsVisible(this.deviceMode === 'mobile');
    this.resetMobileControls();
    this.setWeaponInventoryVisible(true);
    this.setPlayerWeaponModel(this.player.weaponId);
    this.updateWeaponInventory();
    this.updateWeaponInventorySelection();
    this.updateHealthText();
    this.updateMoneyText();
    this.updateWeaponText();
    this.updateRoundText(ROUND_DURATION);
    this.updateShopPrompt();
    this.updatePlayerGun();
    this.storyDeathLoadout = null;
    if (this.storyMode && (restartStory || this.roundNumber === STORY_BOSS_ROUND)) {
      this.triggerStoryRound5();
    }
    gameElement.focus();
  }

  showMainMenu() {
    this.menuMode = 'main';
    this.menuUi.setVisible(true);
    this.instructionsUi.setVisible(false);
    this.modeSelectionUi.setVisible(false);
    this.menuTitle.setVisible(true);
    this.menuSubtitle.setVisible(true);
    this.startGameButton.setVisible(true);
    this.startGameButtonText.setVisible(true);
    this.exitGameButton.setVisible(true);
    this.exitGameButtonText.setVisible(true);
    this.menuStatusText.setText('').setVisible(false);
    this.updateMenuLayout();
  }

  returnToStartMenu() {
    this.resetRunState();
    this.deviceMode = 'computer';
    this.selectDeviceMode('computer');
    this.showMainMenu();
    gameElement.focus();
  }

  showInstructions() {
    this.menuMode = 'instructions';
    this.menuTitle.setVisible(false);
    this.menuSubtitle.setVisible(false);
    this.startGameButton.setVisible(false);
    this.startGameButtonText.setVisible(false);
    this.exitGameButton.setVisible(false);
    this.exitGameButtonText.setVisible(false);
    this.menuStatusText.setVisible(false);
    this.instructionsUi.setVisible(true);
    // 只显示设备选择界面，不自动跳转到模式选择
    const isMobile = this.deviceMode === 'mobile';
    this.mobileModeButton.setFillStyle(isMobile ? 0x2c638f : 0x1b3855);
    this.computerModeButton.setFillStyle(isMobile ? 0x1b3855 : 0x2c638f);
    this.deviceModeText.setText(isMobile
      ? '手机端：进入游戏后显示移动、瞄准摇杆和换弹按钮\n拖动瞄准摇杆时自动射击。'
      : '电脑端：使用 WASD 移动，按 R 键换弹，保留 K/M 秘籍。');
    this.updateInstructionText();
    this.updateMenuLayout();
  }

  showModeSelection() {
    this.menuMode = 'modeSelection';
    this.instructionsUi.setVisible(false);
    this.modeSelectionUi.setVisible(true);
    this.updateMenuLayout();
  }

  selectGameMode(mode) {
    this.gameMode = mode;
    const modeInfo = GAME_MODES[mode];
    this.modeDescriptionText.setText(modeInfo.description);
    // 高亮选中的模式按钮
    this.endlessModeButton.setFillStyle(mode === 'endless' ? 0x2f8f68 : 0x1b3855);
    this.cheatModeButton.setFillStyle(mode === 'cheat' ? 0x8f682f : 0x1b3855);
    this.storyModeButton.setFillStyle(mode === 'story' ? 0x682f8f : 0x1b3855);
    this.enterGameButton.setVisible(true);
    this.enterGameButtonText.setVisible(true);
    this.updateMenuLayout();
  }

  returnToDeviceSelection() {
    this.menuMode = 'instructions';
    this.modeSelectionUi.setVisible(false);
    this.instructionsUi.setVisible(true);
    this.enterGameButton.setVisible(false);
    this.enterGameButtonText.setVisible(false);
    this.updateMenuLayout();
  }

  selectDeviceMode(mode) {
    this.deviceMode = mode === 'mobile' ? 'mobile' : 'computer';
    const isMobile = this.deviceMode === 'mobile';
    this.mobileModeButton.setFillStyle(isMobile ? 0x2c638f : 0x1b3855);
    this.computerModeButton.setFillStyle(isMobile ? 0x1b3855 : 0x2c638f);
    this.deviceModeText.setText(isMobile
      ? '手机端：进入游戏后显示移动和瞄准摇杆\n拖动瞄准摇杆时自动射击。'
      : '电脑端：使用 WASD 移动，保留 K/M 秘籍。');
    this.updateInstructionText();
    // 选择设备后自动进入模式选择
    this.showModeSelection();
  }

  updateInstructionText() {
    if (!this.instructionsText) return;
    const text = this.getInstructionText();
    this.instructionsText.setText(text);
    this.pauseText?.setText(text);
  }

  requestExitGame() {
    try {
      window.close();
    } catch (error) {
      // Browsers may refuse to close tabs that were not opened by script.
    }
    this.menuStatusText.setText('浏览器禁止网页自动关闭，请手动关闭当前窗口或标签页。').setVisible(true);
  }

  createNiannianAnimation() {
    // 黏黏的两帧关键帧动画，由 scripts/export-psd-frames.mjs 从 图片/黏黏.psd 导出。
    this.anims.create({
      key: 'niannian-idle',
      frames: [
        { key: 'niannian-frame-1' },
        { key: 'niannian-frame-2' },
      ],
      frameRate: 1,
      repeat: -1,
    });
  }

  createStartMenu() {
    this.menuUi = this.add.container(0, 0).setScrollFactor(0).setDepth(50);
    this.menuBackground = this.add.image(0, 0, 'menu-background')
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.menuShade = this.add.rectangle(0, 0, 1, 1, 0x081122, 0.42).setOrigin(0);
    this.menuTitle = this.add.text(0, 0, '球球故事', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '42px',
      color: '#f4d56a',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.menuSubtitle = this.add.text(0, 0, '一场小球与敌人的生存战', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '17px',
      color: '#b7cde5',
    }).setOrigin(0.5);
    this.startGameButton = this.add.rectangle(0, 0, 230, 52, 0x2f8f68)
      .setStrokeStyle(2, 0xa8f0c4).setInteractive({ useHandCursor: true });
    this.startGameButtonText = this.add.text(0, 0, '开始游戏', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      color: '#f4fff6',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.exitGameButton = this.add.rectangle(0, 0, 230, 52, 0x6c4c5c)
      .setStrokeStyle(2, 0xf1b6c8).setInteractive({ useHandCursor: true });
    this.exitGameButtonText = this.add.text(0, 0, '退出游戏', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      color: '#fff5f8',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.qualityButton = this.add.rectangle(0, 0, 230, 44, 0x1b3855)
      .setStrokeStyle(2, 0x7eb8e7).setInteractive({ useHandCursor: true });
    this.qualityButtonText = this.add.text(
      0,
      0,
      `画质：${QUALITY_MODE_LABELS[selectedQualityMode]}（点击切换）`,
      {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        color: '#e9f5ff',
      },
    ).setOrigin(0.5);
    this.menuStatusText = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '14px',
      color: '#ffb4b4',
      align: 'center',
      wordWrap: { width: 360 },
    }).setOrigin(0.5);
    this.createNiannianAnimation();
    this.menuMascot = this.add.sprite(0, 0, 'niannian-frame-1')
      .setOrigin(0.5)
      .play('niannian-idle');

    this.instructionsUi = this.add.container(0, 0).setVisible(false);
    this.instructionsPanel = this.add.rectangle(0, 0, 1, 1, 0x10253d, 0.98)
      .setStrokeStyle(3, 0x6eafdf);
    this.instructionsTitle = this.add.text(0, 0, '操作与规则', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '28px',
      color: '#eaf7ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.instructionsText = this.add.text(0, 0,
      'W / A / S / D：移动\n鼠标左键或手机点击：向指针方向射击\nR 键：换弹（手机端使用“换弹”按钮）\n\n每回合持续60秒，敌人会从地图外刷新并追击。\n击败敌人可获得金币，靠近商店可购买武器和装备。\n回合结束后点击右上角“结束休息”进入下一回合。\n\n秘籍：K 键消灭当前回合敌人并结束回合；M 键增加10金币。',
      {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        color: '#d9e9f7',
        lineSpacing: 8,
        align: 'left',
        wordWrap: { width: 560 },
      },
    ).setOrigin(0.5);
    this.enterGameButton = this.add.rectangle(0, 0, 190, 48, 0x2f8f68)
      .setStrokeStyle(2, 0xa8f0c4).setInteractive({ useHandCursor: true });
    this.enterGameButtonText = this.add.text(0, 0, '进入游戏', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      color: '#f4fff6',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.mobileModeButton = this.add.rectangle(0, 0, 210, 44, 0x1b3855)
      .setStrokeStyle(2, 0x7eb8e7).setInteractive({ useHandCursor: true });
    this.mobileModeText = this.add.text(0, 0, '我是手机端', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      color: '#e9f5ff',
    }).setOrigin(0.5);
    this.computerModeButton = this.add.rectangle(0, 0, 210, 44, 0x2c638f)
      .setStrokeStyle(2, 0x9bd6ff).setInteractive({ useHandCursor: true });
    this.computerModeText = this.add.text(0, 0, '我是电脑端', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      color: '#e9f5ff',
    }).setOrigin(0.5);
    this.deviceModeText = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      color: '#b7d5ef',
      align: 'center',
      wordWrap: { width: 600 },
    }).setOrigin(0.5);
    this.instructionsUi.add([
      this.instructionsPanel,
      this.instructionsTitle,
      this.instructionsText,
      this.mobileModeButton,
      this.mobileModeText,
      this.computerModeButton,
      this.computerModeText,
      this.deviceModeText,
    ]);

    // 模式选择界面
    this.modeSelectionUi = this.add.container(0, 0).setVisible(false);
    this.modeSelectionPanel = this.add.rectangle(0, 0, 1, 1, 0x10253d, 0.98)
      .setStrokeStyle(3, 0x6eafdf);
    this.modeSelectionTitle = this.add.text(0, 0, '选择游戏模式', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '28px',
      color: '#eaf7ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.endlessModeButton = this.add.rectangle(0, 0, 220, 52, 0x1b3855)
      .setStrokeStyle(2, 0x7eb8e7).setInteractive({ useHandCursor: true });
    this.endlessModeText = this.add.text(0, 0, '无尽模式', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      color: '#e9f5ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.cheatModeButton = this.add.rectangle(0, 0, 220, 52, 0x1b3855)
      .setStrokeStyle(2, 0x7eb8e7).setInteractive({ useHandCursor: true });
    this.cheatModeText = this.add.text(0, 0, '开挂模式', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      color: '#e9f5ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.storyModeButton = this.add.rectangle(0, 0, 220, 52, 0x1b3855)
      .setStrokeStyle(2, 0x7eb8e7).setInteractive({ useHandCursor: true });
    this.storyModeText = this.add.text(0, 0, '故事模式', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      color: '#e9f5ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.modeDescriptionText = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '14px',
      color: '#b7d5ef',
      align: 'center',
      wordWrap: { width: 500 },
    }).setOrigin(0.5);
    this.returnToDeviceButton = this.add.rectangle(0, 0, 160, 40, 0x6c4c5c)
      .setStrokeStyle(2, 0xf1b6c8).setInteractive({ useHandCursor: true });
    this.returnToDeviceText = this.add.text(0, 0, '返回', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      color: '#fff5f8',
    }).setOrigin(0.5);
    this.modeSelectionUi.add([
      this.modeSelectionPanel,
      this.modeSelectionTitle,
      this.endlessModeButton,
      this.endlessModeText,
      this.cheatModeButton,
      this.cheatModeText,
      this.storyModeButton,
      this.storyModeText,
      this.modeDescriptionText,
      this.returnToDeviceButton,
      this.returnToDeviceText,
      this.enterGameButton,
      this.enterGameButtonText,
    ]);
    this.menuUi.add([
      this.menuBackground,
      this.menuShade,
      this.menuTitle,
      this.menuSubtitle,
      this.menuMascot,
      this.startGameButton,
      this.startGameButtonText,
      this.exitGameButton,
      this.exitGameButtonText,
      this.qualityButton,
      this.qualityButtonText,
      this.menuStatusText,
      this.instructionsUi,
      this.modeSelectionUi,
    ]);
    this.updateMenuLayout();
  }

  createPauseUi() {
    this.pauseUi = this.add.container(0, 0).setScrollFactor(0).setDepth(60).setVisible(false);
    this.pauseShade = this.add.rectangle(0, 0, 1, 1, 0x050b18, 0.62).setOrigin(0);
    this.pausePanel = this.add.rectangle(0, 0, 1, 1, 0x10253d, 0.98)
      .setStrokeStyle(3, 0x6eafdf);
    this.pauseTitle = this.add.text(0, 0, '游戏暂停', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '30px',
      color: '#eaf7ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.pauseText = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      color: '#d9e9f7',
      lineSpacing: 8,
      align: 'left',
      wordWrap: { width: 560 },
    }).setOrigin(0.5);
    this.pauseHint = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '14px',
      color: '#b7d5ef',
      align: 'center',
    }).setOrigin(0.5);
    this.pauseReturnButton = this.add.rectangle(0, 0, 190, 48, 0x2f8f68)
      .setStrokeStyle(2, 0xa8f0c4).setInteractive({ useHandCursor: true });
    this.pauseReturnButtonText = this.add.text(0, 0, '返回游戏', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      color: '#f4fff6',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.pauseRestartButton = this.add.rectangle(0, 0, 220, 48, 0x2f8f68)
      .setStrokeStyle(2, 0xa8f0c4).setInteractive({ useHandCursor: true });
    this.pauseRestartButtonText = this.add.text(0, 0, '从第一回合开始', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      color: '#f4fff6',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.pauseMenuButton = this.add.rectangle(0, 0, 220, 48, 0x6c4c5c)
      .setStrokeStyle(2, 0xf1b6c8).setInteractive({ useHandCursor: true });
    this.pauseMenuButtonText = this.add.text(0, 0, '返回开始菜单', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      color: '#ffe9f0',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.pauseUi.add([
      this.pauseShade,
      this.pausePanel,
      this.pauseTitle,
      this.pauseText,
      this.pauseHint,
      this.pauseRestartButton,
      this.pauseRestartButtonText,
      this.pauseMenuButton,
      this.pauseMenuButtonText,
      this.pauseReturnButton,
      this.pauseReturnButtonText,
    ]);
    this.updatePauseLayout();
  }

  updatePauseLayout() {
    if (!this.pauseUi) return;
    const width = this.viewWidth;
    const height = this.viewHeight;
    const panelWidth = Math.min(680, width - 32);
    const panelHeight = Math.min(500, height - 48);
    const panelTop = (height - panelHeight) / 2;
    this.pauseShade.setSize(width, height);
    this.pausePanel.setPosition(width / 2, height / 2).setSize(panelWidth, panelHeight);
    this.pauseTitle.setPosition(width / 2, panelTop + 44);
    this.pauseText.setPosition(width / 2, panelTop + 184).setWordWrapWidth(panelWidth - 48);
    this.pauseHint.setPosition(width / 2, panelTop + panelHeight - 148);
    const pauseButtonWidth = Math.min(220, Math.max(132, (panelWidth - 68) / 2));
    const pauseButtonOffset = pauseButtonWidth / 2 + 12;
    this.pauseRestartButton.setPosition(width / 2 - pauseButtonOffset, panelTop + panelHeight - 100).setDisplaySize(pauseButtonWidth, 48);
    this.pauseRestartButtonText.setPosition(width / 2 - pauseButtonOffset, panelTop + panelHeight - 100);
    this.pauseMenuButton.setPosition(width / 2 + pauseButtonOffset, panelTop + panelHeight - 100).setDisplaySize(pauseButtonWidth, 48);
    this.pauseMenuButtonText.setPosition(width / 2 + pauseButtonOffset, panelTop + panelHeight - 100);
    this.pauseReturnButton.setPosition(width / 2, panelTop + panelHeight - 40).setDisplaySize(190, 48);
    this.pauseReturnButtonText.setPosition(width / 2, panelTop + panelHeight - 40);
  }

  getInstructionText() {
    const controlRules = this.deviceMode === 'mobile'
      ? '左下角移动摇杆：控制前后左右\n右下角瞄准摇杆：控制面向方向并自动射击\n点击“换弹”按钮：手动换弹\n点击下方武器缩略图：切换已拥有武器'
      : 'W / A / S / D：移动\n鼠标左键：向指针方向射击\nR 键：换弹\n数字键1-4或鼠标滚轮：切换已拥有武器';
    const commonRules = `${controlRules}\n\n每回合持续60秒，敌人会从地图外刷新并追击。\n击败敌人可获得金币，靠近商店可购买武器和装备。\n回合结束后点击右上角“结束休息”进入下一回合。`;
    const cheatRules = '\n\n秘籍：K 键消灭当前回合敌人并结束回合；M 键增加10金币。';
    return commonRules + (this.deviceMode === 'computer' ? cheatRules : '');
  }

  // 冻结游戏（暂停物理与计时器），供暂停界面和商店界面共用。
  freezeGameplay() {
    this.cancelHitStop();
    clearKeys();
    this.fireInputHeld = false;
    this.resetMobileControls();
    this.freezeStartedAt = this.time.now;
    this.time.paused = true;
    this.physics.world.pause();
  }

  // 解冻游戏，并把冻结期间流逝的时间补偿到各类时间戳上。
  unfreezeGameplay() {
    const pausedDuration = Math.max(0, this.time.now - this.freezeStartedAt);
    if (pausedDuration > 0) {
      this.roundStartedAt += pausedDuration;
      this.nextEnemySpawnAt += pausedDuration;
      this.player.nextShotAt += pausedDuration;
      this.player.reloadUntil += pausedDuration;
      this.nextHeartbeatAt += pausedDuration;
      this.enemies.getChildren().forEach((enemy) => {
        enemy.nextShotAt += pausedDuration;
        enemy.reloadUntil += pausedDuration;
      });
    }
    this.freezeStartedAt = 0;
    this.time.paused = false;
    this.physics.world.resume();
  }

  togglePause() {
    if (this.pauseOpen) {
      this.unfreezeGameplay();
      this.pauseOpen = false;
      this.pauseUi.setVisible(false);
      this.setMobileControlsVisible(this.deviceMode === 'mobile' && this.playerAlive && !this.shopOpen);
      this.pauseButton.setVisible(this.deviceMode === 'mobile' && this.playerAlive && !this.shopOpen);
      gameElement.focus();
      return;
    }
    if (!this.playerAlive || this.storyJumpscareActive || this.shopOpen || this.menuMode !== null ||
      (this.roundState !== 'active' && this.roundState !== 'rest')) return;
    this.pauseOpen = true;
    this.setMobileControlsVisible(false);
    this.pauseButton.setVisible(false);
    this.pauseText.setText(this.getInstructionText());
    this.pauseHint.setText(this.deviceMode === 'mobile' ? '点击下方“返回游戏”继续' : '再次按 Esc 返回游戏');
    this.pauseReturnButton.setVisible(this.deviceMode === 'mobile');
    this.pauseReturnButtonText.setVisible(this.deviceMode === 'mobile');
    this.pauseUi.setVisible(true);
    this.updatePauseLayout();
    this.freezeGameplay();
  }

  updateMenuLayout() {
    if (!this.menuUi) return;
    const width = this.viewWidth;
    const height = this.viewHeight;
    const sourceImage = this.menuBackground.texture.getSourceImage();
    const backgroundScale = Math.max(width / sourceImage.width, height / sourceImage.height);
    this.menuBackground.setPosition(width / 2, height / 2).setScale(backgroundScale);
    this.menuShade.setSize(width, height);
    this.menuTitle.setPosition(width / 2, Math.max(58, height * 0.16));
    this.menuSubtitle.setPosition(width / 2, Math.max(100, height * 0.24));

    const buttonWidth = Math.min(240, Math.max(190, width * 0.28));
    const columnLeft = Math.max(24, Math.min(width * 0.12, width - buttonWidth - 24));
    const buttonX = columnLeft + buttonWidth / 2;
    const firstButtonY = Math.max(190, height * 0.42);
    this.startGameButton.setPosition(buttonX, firstButtonY).setDisplaySize(buttonWidth, 52);
    this.startGameButtonText.setPosition(buttonX, firstButtonY);
    this.exitGameButton.setPosition(buttonX, firstButtonY + 72).setDisplaySize(buttonWidth, 52);
    this.exitGameButtonText.setPosition(buttonX, firstButtonY + 72);
    this.qualityButton.setPosition(buttonX, firstButtonY + 144).setDisplaySize(buttonWidth, 44);
    this.qualityButtonText.setPosition(buttonX, firstButtonY + 144);
    this.menuStatusText.setPosition(width / 2, height - 48).setWordWrapWidth(Math.min(420, width - 32));

    const mascotWidth = Math.min(width * 0.32, 300);
    const mascotHeight = mascotWidth * this.menuMascot.height / this.menuMascot.width;
    this.menuMascot.setDisplaySize(mascotWidth, mascotHeight)
      .setPosition(width - mascotWidth / 2 - 16, height - mascotHeight / 2 - 64);

    const panelWidth = Math.min(680, width - 32);
    const panelHeight = Math.min(500, height - 48);
    const panelTop = (height - panelHeight) / 2;
    this.instructionsPanel.setPosition(width / 2, height / 2).setSize(panelWidth, panelHeight);
    this.instructionsTitle.setPosition(width / 2, panelTop + 42);
    this.instructionsText.setPosition(width / 2, panelTop + 172).setWordWrapWidth(panelWidth - 48);
    const sideBySide = panelWidth >= 520;
    const modeWidth = sideBySide ? 210 : Math.min(210, panelWidth - 48);
    const modeY = panelTop + panelHeight - (sideBySide ? 132 : 174);
    if (sideBySide) {
      const modeGap = modeWidth / 2 + 12;
      this.mobileModeButton.setPosition(width / 2 - modeGap, modeY).setDisplaySize(modeWidth, 44);
      this.mobileModeText.setPosition(width / 2 - modeGap, modeY);
      this.computerModeButton.setPosition(width / 2 + modeGap, modeY).setDisplaySize(modeWidth, 44);
      this.computerModeText.setPosition(width / 2 + modeGap, modeY);
      this.deviceModeText.setPosition(width / 2, modeY + 30).setWordWrapWidth(panelWidth - 32);
    } else {
      this.mobileModeButton.setPosition(width / 2, modeY).setDisplaySize(modeWidth, 44);
      this.mobileModeText.setPosition(width / 2, modeY);
      this.computerModeButton.setPosition(width / 2, modeY + 52).setDisplaySize(modeWidth, 44);
      this.computerModeText.setPosition(width / 2, modeY + 52);
      this.deviceModeText.setPosition(width / 2, modeY + 94).setWordWrapWidth(panelWidth - 32);
    }
    const enterY = panelTop + panelHeight - 42;
    this.enterGameButton.setPosition(width / 2, enterY).setDisplaySize(190, 48);
    this.enterGameButtonText.setPosition(width / 2, enterY);

    // 模式选择界面布局
    const modePanelWidth = Math.min(600, width - 32);
    const modePanelHeight = Math.min(420, height - 48);
    this.modeSelectionPanel.setPosition(width / 2, height / 2).setSize(modePanelWidth, modePanelHeight);
    this.modeSelectionTitle.setPosition(width / 2, (height - modePanelHeight) / 2 + 42);
    const modeBtnWidth = Math.min(220, modePanelWidth - 40);
    const modeBtnGap = 16;
    const modeBtnStartY = (height - modePanelHeight) / 2 + 100;
    this.endlessModeButton.setPosition(width / 2, modeBtnStartY).setDisplaySize(modeBtnWidth, 52);
    this.endlessModeText.setPosition(width / 2, modeBtnStartY);
    this.cheatModeButton.setPosition(width / 2, modeBtnStartY + 52 + modeBtnGap).setDisplaySize(modeBtnWidth, 52);
    this.cheatModeText.setPosition(width / 2, modeBtnStartY + 52 + modeBtnGap);
    this.storyModeButton.setPosition(width / 2, modeBtnStartY + (52 + modeBtnGap) * 2).setDisplaySize(modeBtnWidth, 52);
    this.storyModeText.setPosition(width / 2, modeBtnStartY + (52 + modeBtnGap) * 2);
    this.modeDescriptionText.setPosition(width / 2, modeBtnStartY + (52 + modeBtnGap) * 2 + 50).setWordWrapWidth(modePanelWidth - 40);
    const returnBtnY = (height + modePanelHeight) / 2 - 30;
    this.returnToDeviceButton.setPosition(width / 2 - 90, returnBtnY).setDisplaySize(160, 40);
    this.returnToDeviceText.setPosition(width / 2 - 90, returnBtnY);
    this.enterGameButton.setPosition(width / 2 + 90, returnBtnY).setDisplaySize(160, 40);
    this.enterGameButtonText.setPosition(width / 2 + 90, returnBtnY);
  }

  clearCombatObjects() {
    [...this.enemies.getChildren()].forEach((enemy) => {
      if (enemy.radarArrow) {
        this.radarArrows.delete(enemy.radarArrow);
        enemy.radarArrow.destroy();
      }
      enemy.gun?.destroy();
      enemy.reloadText?.destroy();
      enemy.destroy();
    });
    [...this.bullets.getChildren()].forEach((bullet) => {
      bullet.destroy();
    });
  }

  clearCoins() {
    [...this.coins.getChildren()].forEach((coin) => {
      coin.label?.destroy();
      coin.destroy();
    });
  }

  getEnemiesPerWave() {
    return Math.min(6, ENEMIES_PER_WAVE + Math.floor((this.roundNumber - 1) / 2));
  }

  getRoundEnemyLimit() {
    if (!this.roundEnemyLimits.has(this.roundNumber)) {
      const previousLimit = this.roundEnemyLimits.get(this.roundNumber - 1) ?? MAX_ENEMIES_TOTAL;
      this.roundEnemyLimits.set(this.roundNumber, previousLimit + Phaser.Math.Between(3, 5));
    }
    return this.roundEnemyLimits.get(this.roundNumber);
  }

  getRoundActiveEnemyLimit() {
    return Math.min(16, MAX_ACTIVE_ENEMIES + Math.floor((this.roundNumber - 1) / 2));
  }

  getEnemyWeaponId() {
    // 故事模式第5回合强制使用手枪
    if (this.storyMode && this.storyPhase === 'round5Enemy') return 'pistol';
    const availableWeapons = Object.entries(weapons)
      .filter(([, weapon]) => weapon.enemyWeapon !== false && this.roundNumber >= (weapon.enemyUnlockRound ?? Infinity));
    const totalWeight = availableWeapons.reduce(
      (sum, [, weapon]) => sum + (weapon.enemyWeight ?? 1),
      0,
    );
    let roll = Math.random() * totalWeight;
    for (const [weaponId, weapon] of availableWeapons) {
      roll -= weapon.enemyWeight ?? 1;
      if (roll <= 0) return weaponId;
    }
    return availableWeapons[0]?.[0] ?? 'pistol';
  }

  getEnemyReloadTime(weaponId) {
    if (weaponId === 'pistol') return this.roundNumber >= 3 ? 1500 : ENEMY_RELOAD_TIME;
    return weapons[weaponId].reloadTime;
  }

  spawnEnemyWave() {
    const activeEnemies = this.enemies.countActive(true);
    const availableSlots = Math.min(
      this.getEnemiesPerWave(),
      this.getRoundActiveEnemyLimit() - activeEnemies,
      this.getRoundEnemyLimit() - this.spawnedEnemyTotal,
    );
    for (let index = 0; index < availableSlots; index += 1) {
      const point = this.getEnemySpawnPoint(this.spawnedEnemyTotal + index);
      this.createEnemy(point.x, point.y);
    }
    this.spawnedEnemyTotal += Math.max(0, availableSlots);
  }

  getEnemySpawnPoint(index) {
    const edgeOffset = WALL_THICKNESS + ENEMY_RADIUS + 10;
    const points = [
      { x: this.mapWidth * 0.2, y: -ENEMY_RADIUS - 8 },
      { x: this.mapWidth * 0.5, y: this.mapHeight + ENEMY_RADIUS + 8 },
      { x: -ENEMY_RADIUS - 8, y: this.mapHeight * 0.3 },
      { x: this.mapWidth + ENEMY_RADIUS + 8, y: this.mapHeight * 0.7 },
      { x: this.mapWidth * 0.8, y: -ENEMY_RADIUS - 8 },
      { x: this.mapWidth * 0.35, y: this.mapHeight + ENEMY_RADIUS + 8 },
      { x: -ENEMY_RADIUS - 8, y: this.mapHeight * 0.7 },
      { x: this.mapWidth + ENEMY_RADIUS + 8, y: this.mapHeight * 0.3 },
    ];
    const point = points[index % points.length];
    if (point.x < 0 || point.x > this.mapWidth) point.y = Phaser.Math.Clamp(point.y, edgeOffset, this.mapHeight - edgeOffset);
    if (point.y < 0 || point.y > this.mapHeight) point.x = Phaser.Math.Clamp(point.x, edgeOffset, this.mapWidth - edgeOffset);
    return point;
  }

  createEnemy(x, y) {
    const enemy = this.add.circle(x, y, ENEMY_RADIUS, 0xe84e5e);
    enemy.setStrokeStyle(3, 0xffa4aa).setDepth(3);
    enemy.insideArena = false;
    enemy.weaponId = this.getEnemyWeaponId();
    enemy.health = weapons[enemy.weaponId].enemyHealth;
    enemy.enemyReloadTime = this.getEnemyReloadTime(enemy.weaponId);
    enemy.ammo = weapons[enemy.weaponId].capacity;
    enemy.reloadUntil = 0;
    enemy.nextShotAt = this.time.now + enemy.enemyReloadTime;
    enemy.gun = this.createWeaponModel(enemy.weaponId);
    enemy.reloadText = this.createReloadLabel(enemy.x, enemy.y);
    this.physics.add.existing(enemy);
    enemy.body.setCircle(ENEMY_RADIUS);
    enemy.body.setAllowGravity(false);
    enemy.body.setMaxVelocity(ENEMY_SPEED, ENEMY_SPEED);
    enemy.body.setBounce(0.1, 0.1);
    enemy.body.checkCollision.none = true;
    this.enemies.add(enemy);
    return enemy;
  }

  updateEnemies() {
    this.enemies.getChildren().forEach((enemy) => {
      if (!enemy.active) return;
      this.updateReloadLabel(enemy.reloadText, enemy.x, enemy.y, enemy.reloadUntil);
      if (!enemy.insideArena && this.isEnemyInsideArena(enemy)) {
        enemy.insideArena = true;
        enemy.body.checkCollision.none = false;
        enemy.nextShotAt = this.time.now + enemy.enemyReloadTime;
      }
      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const angle = Math.atan2(dy, dx);
      enemy.gun.setPosition(enemy.x, enemy.y).setRotation(angle).setFlipY(Math.cos(angle) < 0);
      if (!this.playerAlive) {
        enemy.body.setVelocity(0, 0);
        return;
      }
      if (enemy.hitStunUntil > this.time.now) return;
      if (distance > PLAYER_RADIUS + ENEMY_RADIUS + 16) {
        enemy.body.setVelocity((dx / distance) * ENEMY_SPEED, (dy / distance) * ENEMY_SPEED);
      } else {
        enemy.body.setVelocity(0, 0);
      }
      if (enemy.insideArena && this.time.now >= enemy.nextShotAt) this.fireEnemyBullet(enemy);
    });
  }

  isEnemyInsideArena(enemy) {
    const margin = WALL_THICKNESS + ENEMY_RADIUS;
    return enemy.x >= margin && enemy.x <= this.mapWidth - margin && enemy.y >= margin && enemy.y <= this.mapHeight - margin;
  }

  getWallNormal(side) {
    return {
      top: { x: 0, y: 1 },
      bottom: { x: 0, y: -1 },
      left: { x: 1, y: 0 },
      right: { x: -1, y: 0 },
    }[side];
  }

  getBulletWallSide(bullet) {
    const vx = bullet.body.velocity.x;
    const vy = bullet.body.velocity.y;
    if (bullet.y - BULLET_RADIUS <= WALL_THICKNESS && vy < 0) return 'top';
    if (bullet.y + BULLET_RADIUS >= this.mapHeight - WALL_THICKNESS && vy > 0) return 'bottom';
    if (bullet.x - BULLET_RADIUS <= WALL_THICKNESS && vx < 0) return 'left';
    if (bullet.x + BULLET_RADIUS >= this.mapWidth - WALL_THICKNESS && vx > 0) return 'right';
    return null;
  }

  bounceBulletAtWall(bullet, side) {
    if (!bullet.active || !side || this.time.now - bullet.lastWallBounceAt < 90) return;
    const normal = this.getWallNormal(side);
    const velocity = bullet.body.velocity;
    const dot = velocity.x * normal.x + velocity.y * normal.y;
    if (dot >= 0) return;
    const reflectedX = (velocity.x - 2 * dot * normal.x) * BULLET_BOUNCE;
    const reflectedY = (velocity.y - 2 * dot * normal.y) * BULLET_BOUNCE;
    if (side === 'top') bullet.y = WALL_THICKNESS + BULLET_RADIUS + 3;
    if (side === 'bottom') bullet.y = this.mapHeight - WALL_THICKNESS - BULLET_RADIUS - 3;
    if (side === 'left') bullet.x = WALL_THICKNESS + BULLET_RADIUS + 3;
    if (side === 'right') bullet.x = this.mapWidth - WALL_THICKNESS - BULLET_RADIUS - 3;
    bullet.body.updateFromGameObject();
    bullet.body.setVelocity(reflectedX, reflectedY);
    bullet.lastWallBounceAt = this.time.now;
    this.createImpactSparks(bullet.x, bullet.y);
  }

  updateBullets() {
    this.bullets.getChildren().forEach((bullet) => {
      if (!bullet.active) return;
      const wallSide = this.getBulletWallSide(bullet);
      if (wallSide) this.bounceBulletAtWall(bullet, wallSide);

      if (bullet.owner === 'player') {
        const hitEnemy = this.enemies.getChildren().find((enemy) => enemy.active && !bullet.hitEnemies.has(enemy) && Phaser.Math.Distance.Between(bullet.x, bullet.y, enemy.x, enemy.y) <= BULLET_RADIUS + ENEMY_RADIUS);
        if (hitEnemy) this.onPlayerBulletHitEnemy(bullet, hitEnemy);
        // 子弹与小肉块怪碰撞
        if (this.storyPhase === 'boss' && bullet.active) {
          const hitMinion = this.niannianMinions.find((minion) => minion.active &&
            Phaser.Math.Distance.Between(bullet.x, bullet.y, minion.x, minion.y) <= BULLET_RADIUS + minion.radius);
          if (hitMinion) {
            this.damageNiannianMinion(hitMinion, bullet.damage ?? 1);
            bullet.destroy();
          }
        }
        // 子弹与猩红肉块 Boss 碰撞
        if (this.storyPhase === 'boss' && this.niannianBoss && bullet.active) {
          const distToBoss = Phaser.Math.Distance.Between(bullet.x, bullet.y, this.niannianBoss.x, this.niannianBoss.y);
          if (distToBoss <= BULLET_RADIUS + this.niannianBoss.radius) {
            this.damageNiannianBoss(bullet.damage ?? 1);
            bullet.destroy();
          }
        }
      } else if (this.playerAlive && Phaser.Math.Distance.Between(bullet.x, bullet.y, this.player.x, this.player.y) <= BULLET_RADIUS + PLAYER_RADIUS) {
        this.onEnemyBulletHitPlayer(bullet);
      }
    });
  }

  onPlayerBulletHitEnemy(bullet, enemy) {
    if (!bullet.active || !enemy.active) return;
    if (bullet.hitEnemies.has(enemy)) return;
    bullet.hitEnemies.add(enemy);
    const damage = bullet.damage ?? 1;
    this.createHitFeedback(enemy.x, enemy.y, damage, 0xffbd45, damage >= 10);
    enemy.health -= damage;
    const bulletVelocity = bullet.body.velocity;
    const bulletLength = Math.max(1, Math.hypot(bulletVelocity.x, bulletVelocity.y));
    enemy.hitStunUntil = this.time.now + (damage >= 10 ? 110 : 70);
    enemy.body.setVelocity(
      (bulletVelocity.x / bulletLength) * (damage >= 10 ? 180 : 90),
      (bulletVelocity.y / bulletLength) * (damage >= 10 ? 180 : 90),
    );
    if (enemy.health <= 0) this.destroyEnemy(enemy, true);
    if (bullet.active && bullet.explosionRadius > 0) {
      this.explodeAt(enemy.x, enemy.y, bullet.explosionRadius, bullet.explosionDamage, enemy);
    }
    bullet.remainingHits -= 1;
    if (bullet.remainingHits <= 0) bullet.destroy();
  }

  // 小范围爆炸：对半径内除直接命中目标外的敌人造成爆炸伤害。
  explodeAt(x, y, radius, damage, excludeEnemy) {
    const ring = this.add.circle(x, y, 10, 0xff9a4d, 0.55).setDepth(12);
    this.tweens.add({
      targets: ring,
      scale: radius / 10,
      alpha: 0,
      duration: 260,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    this.createImpactSparks(x, y, 0xff9a4d);
    this.enemies.getChildren().forEach((enemy) => {
      if (!enemy.active || enemy === excludeEnemy) return;
      if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) > radius + ENEMY_RADIUS) return;
      enemy.health -= damage;
      this.createHitFeedback(enemy.x, enemy.y, damage, 0xff9a4d, true);
      if (enemy.health <= 0) this.destroyEnemy(enemy, true);
    });
  }

  onEnemyBulletHitPlayer(bullet) {
    if (!bullet.active || !this.playerAlive) return;
    bullet.destroy();
    const damage = bullet.damage ?? 1;
    this.playerHealth = Math.max(0, this.playerHealth - damage);
    this.createHitFeedback(this.player.x, this.player.y, damage, 0xff7777, damage >= 2);
    this.updateHealthText();
    if (this.playerHealth === 0) this.endPlayerLife();
  }

  destroyEnemy(enemy, dropCoin) {
    enemy.body.setVelocity(0, 0);
    // 故事模式第5回合敌人不掉落金币，触发剧情
    if (this.storyMode && this.storyRound5Enemy && this.storyPhase === 'round5Enemy') {
      this.storyRound5Enemy = false;
      this.onStoryRound5EnemyDefeated();
    } else if (dropCoin) {
      this.enemyKillCount += 1;
      const isKillMilestone = this.enemyKillCount % KILL_MILESTONE_INTERVAL === 0;
      const coinDropCount = (weapons[enemy.weaponId]?.dropCoins ?? 1) +
        (isKillMilestone ? KILL_MILESTONE_REWARD : 0);
      if (isKillMilestone) {
        this.showKillMilestone();
        this.playAudioEffect('specialMoney');
      }
      if (this.magnetOwned) {
        this.money += coinDropCount;
        this.updateMoneyText();
      } else {
        for (let index = 0; index < coinDropCount; index += 1) {
          this.createCoin(enemy.x + (index === 0 ? -8 : 8), enemy.y);
        }
      }
    }
    if (enemy.radarArrow) {
      this.radarArrows.delete(enemy.radarArrow);
      enemy.radarArrow.destroy();
    }
    enemy.gun.destroy();
    enemy.reloadText?.destroy();
    enemy.destroy();
  }

  createCoin(x, y) {
    const coin = this.add.circle(x, y, COIN_RADIUS, 0xffc928).setStrokeStyle(2, 0xfff0a0).setDepth(4);
    coin.label = this.add.text(x, y, '$', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      color: '#6b4700',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(5);
    this.physics.add.existing(coin);
    coin.body.setCircle(COIN_RADIUS);
    coin.body.setAllowGravity(false);
    this.coins.add(coin);
  }

  onCoinCollected(playerOrCoin, coinOrBody) {
    const target = coinOrBody ?? playerOrCoin;
    const coin = target?.gameObject ?? target;
    if (!coin?.active || coin.collected) return;
    coin.collected = true;
    coin.label?.destroy();
    coin.destroy();
    this.money += 1;
    this.updateMoneyText();
  }

  updateCoins() {
    this.coins.getChildren().forEach((coin) => {
      if (!coin.active) return;
      coin.label.setPosition(coin.x, coin.y);
      if (Phaser.Math.Distance.Between(coin.x, coin.y, this.player.x, this.player.y) <= PLAYER_RADIUS + COIN_RADIUS) this.onCoinCollected(coin);
    });
  }

  updateHealthText() {
    this.healthText.setText(`生命 ${this.playerHealth}/${this.playerMaxHealth}`);
    this.healthText.setColor(this.playerHealth <= 2 ? '#ff9b9b' : '#f5f9ff');
    const critical = this.playerHealth > 0 && this.playerHealth <= 2;
    this.healthWarningOverlay?.setAlpha(critical ? 0.13 : 0);
    if (critical && !this.healthWarningActive) this.nextHeartbeatAt = this.time.now;
    this.healthWarningActive = critical;
  }

  updateMoneyText() {
    const moneyDisplay = this.cheatMode ? '∞' : this.money;
    this.moneyText.setText(`金钱 ${moneyDisplay}`);
  }

  updateModeLabel() {
    const modeInfo = GAME_MODES[this.gameMode];
    this.modeLabel.setText(modeInfo ? modeInfo.name : '');
  }

  updateWeaponText() {
    const weapon = weapons[this.player.weaponId];
    const ammo = this.cheatMode ? '∞' : (Number.isFinite(weapon.capacity) ? `${this.player.ammo}/${weapon.capacity}` : '∞');
    const isReloading = !this.cheatMode && this.time.now < this.player.reloadUntil;
    this.weaponText.setText(`武器 ${weapon.name}  弹药 ${ammo}${isReloading ? '  装弹中' : ''}`);
  }

  updateReloadLabel(label, x, y, reloadUntil) {
    if (!label) return;
    const remaining = reloadUntil - this.time.now;
    if (remaining > 0) {
      label.setPosition(x, y - 38).setText(`装弹 ${Math.max(0, remaining / 1000).toFixed(1)}s`).setVisible(true);
    } else {
      label.setVisible(false);
    }
  }

  getAudioContext() {
    const context = this.sound?.context;
    if (!context) return null;
    if (context.state === 'suspended') context.resume?.();
    return context;
  }

  playAudioEffect(effect) {
    const context = this.getAudioContext();
    if (!context) return;
    try {
      const start = context.currentTime;
      const tone = (from, to, duration, type, volume, offset = 0) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const at = start + offset;
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(from, at);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), at + duration);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(at);
        oscillator.stop(at + duration + 0.03);
      };

      if (effect === 'gunshot') {
        tone(150, 58, 0.12, 'square', 0.12);
        const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.1), context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
        const noise = context.createBufferSource();
        const noiseGain = context.createGain();
        noise.buffer = buffer;
        noiseGain.gain.setValueAtTime(0.06, start);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.1);
        noise.connect(noiseGain);
        noiseGain.connect(context.destination);
        noise.start(start);
      } else if (effect === 'hit') {
        // 命中音：短促的硬质敲击，帮助玩家确认每一发是否打中。
        tone(260, 82, 0.075, 'square', 0.1);
        tone(1280, 420, 0.045, 'triangle', 0.055, 0.008);
      } else if (effect === 'heavyHit') {
        // 重击音：低频冲击叠加一小段粗糙噪声，突出狙击、爆炸和 Boss 命中。
        tone(180, 38, 0.16, 'sawtooth', 0.16);
        tone(760, 110, 0.12, 'square', 0.085, 0.015);
        const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.09), context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let index = 0; index < data.length; index += 1) {
          data[index] = (Math.random() * 2 - 1) * (1 - index / data.length) * 0.5;
        }
        const noise = context.createBufferSource();
        const noiseGain = context.createGain();
        noise.buffer = buffer;
        noiseGain.gain.setValueAtTime(0.09, start);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
        noise.connect(noiseGain);
        noiseGain.connect(context.destination);
        noise.start(start);
      } else if (effect === 'heartbeat') {
        tone(78, 52, 0.16, 'sine', 0.13);
        tone(70, 48, 0.16, 'sine', 0.1, 0.25);
      } else if (effect === 'purchase') {
        tone(560, 820, 0.12, 'triangle', 0.09);
        tone(820, 1240, 0.14, 'triangle', 0.08, 0.13);
      } else if (effect === 'denied') {
        tone(230, 105, 0.22, 'sawtooth', 0.1);
      } else if (effect === 'reload') {
        tone(260, 135, 0.2, 'square', 0.08);
        tone(620, 420, 0.06, 'triangle', 0.07, 0.22);
      } else if (effect === 'milestone') {
        tone(150, 55, 0.34, 'sine', 0.2);
        tone(92, 42, 0.28, 'triangle', 0.1, 0.04);
      } else if (effect === 'specialMoney') {
        tone(720, 1180, 0.12, 'triangle', 0.11);
        tone(1180, 1680, 0.16, 'triangle', 0.1, 0.12);
        tone(1680, 2120, 0.18, 'sine', 0.08, 0.25);
      } else if (effect === 'staticNoise') {
        // "兹拉"电流声：白噪音 + 带通滤波
        const bufferSize = Math.floor(context.sampleRate * 3);
        const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.4;
        }
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2000;
        filter.Q.value = 0.5;
        const gain = context.createGain();
        gain.gain.setValueAtTime(0.15, start);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(context.destination);
        source.start(start);
        this.storyStaticNoiseSource = source;
      } else if (effect === 'deathNoise') {
        // 跳杀杂音：带随机爆裂的白噪音 + 高频共振 + 不规则频率扫描。
        const duration = 2.2;
        const bufferSize = Math.floor(context.sampleRate * duration);
        const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const isCrackle = Math.random() < 0.018;
          const level = isCrackle ? Phaser.Math.FloatBetween(0.75, 1) : Phaser.Math.FloatBetween(0.03, 0.16);
          data[i] = (Math.random() * 2 - 1) * level;
        }
        const source = context.createBufferSource();
        source.buffer = buffer;
        const highpass = context.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.setValueAtTime(1800, start);
        highpass.frequency.exponentialRampToValueAtTime(8600, start + 1.4);
        const resonance = context.createBiquadFilter();
        resonance.type = 'peaking';
        resonance.frequency.setValueAtTime(5200, start);
        resonance.Q.setValueAtTime(5.5, start);
        resonance.gain.setValueAtTime(20, start);
        const gain = context.createGain();
        gain.gain.setValueAtTime(0.04, start);
        for (let index = 1; index <= 12; index += 1) {
          const at = start + (duration * index) / 13;
          gain.gain.linearRampToValueAtTime(Phaser.Math.FloatBetween(0.16, 0.5), at);
        }
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        source.connect(highpass);
        highpass.connect(resonance);
        resonance.connect(gain);
        gain.connect(context.destination);
        source.start(start);
        source.stop(start + duration);
        tone(4600, 9800, 0.22, 'square', 0.12, 0.02);
        tone(9200, 2200, 0.16, 'sawtooth', 0.09, 0.38);
        tone(3000, 7600, 0.18, 'square', 0.08, 0.9);
      } else if (effect === 'monsterRoar') {
        tone(210, 58, 0.72, 'sawtooth', 0.2);
        tone(112, 34, 0.86, 'square', 0.16, 0.04);
        tone(980, 170, 0.42, 'sawtooth', 0.1, 0.12);
        const bufferSize = Math.floor(context.sampleRate * 0.86);
        const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let index = 0; index < data.length; index += 1) {
          const burst = Math.random() < 0.04 ? 0.95 : 0.18;
          data[index] = (Math.random() * 2 - 1) * burst;
        }
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        source.buffer = buffer;
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1800, start);
        filter.frequency.exponentialRampToValueAtTime(6200, start + 0.6);
        filter.Q.value = 1.8;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.86);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(context.destination);
        source.start(start);
        source.stop(start + 0.9);
      } else if (effect === 'eerieAmbience') {
        // 诡异氛围音乐：低频 drone + 不和谐泛音，循环播放
        const masterGain = context.createGain();
        masterGain.gain.setValueAtTime(0.08, start);
        masterGain.connect(context.destination);
        // 主 drone：低频正弦波
        const drone = context.createOscillator();
        drone.type = 'sine';
        drone.frequency.setValueAtTime(55, start); // A1
        const droneGain = context.createGain();
        droneGain.gain.setValueAtTime(0.5, start);
        drone.connect(droneGain);
        droneGain.connect(masterGain);
        drone.start(start);
        // 不和谐泛音：轻微失谐的锯齿波
        const dissonance = context.createOscillator();
        dissonance.type = 'sawtooth';
        dissonance.frequency.setValueAtTime(57.5, start); // 轻微失谐
        const dissonanceFilter = context.createBiquadFilter();
        dissonanceFilter.type = 'lowpass';
        dissonanceFilter.frequency.setValueAtTime(200, start);
        const dissonanceGain = context.createGain();
        dissonanceGain.gain.setValueAtTime(0.15, start);
        dissonance.connect(dissonanceFilter);
        dissonanceFilter.connect(dissonanceGain);
        dissonanceGain.connect(masterGain);
        dissonance.start(start);
        // 高频泛音：营造紧张感
        const highTone = context.createOscillator();
        highTone.type = 'sine';
        highTone.frequency.setValueAtTime(220, start);
        const highGain = context.createGain();
        highGain.gain.setValueAtTime(0.04, start);
        highTone.connect(highGain);
        highGain.connect(masterGain);
        highTone.start(start);
        this.storyAudioSource = drone;
        this.storyAudioGain = masterGain;
        // 保存额外 oscillator 以便清理
        this._eerieOscillators = [drone, dissonance, highTone];
      }
    } catch (error) {
      // Audio is an enhancement; unsupported browser audio must not stop the game.
    }
  }

  stopStoryAudio() {
    try {
      // 停止电流声
      if (this.storyStaticNoiseSource) {
        this.storyStaticNoiseSource.stop();
        this.storyStaticNoiseSource = null;
      }
      // 停止氛围音乐（drone + 额外 oscillators）
      if (this.storyAudioSource) {
        this.storyAudioSource.stop();
        this.storyAudioSource = null;
      }
      if (this.storyAudioGain) {
        this.storyAudioGain.disconnect();
        this.storyAudioGain = null;
      }
      // 清理诡异氛围音乐的额外 oscillator
      if (this._eerieOscillators) {
        this._eerieOscillators.forEach((osc) => {
          try { osc.stop(); } catch (e) { /* already stopped */ }
        });
        this._eerieOscillators = null;
      }
    } catch (error) {
      // Ignore audio cleanup errors
    }
  }

  // ========== 故事模式方法 ==========

  triggerStoryRound5() {
    this.storyRound5Triggered = true;
    this.storyPhase = 'round5Enemy';
    // 只生成一个拿手枪的敌人
    this.getRoundEnemyLimit = () => 1;
    this.getEnemiesPerWave = () => 1;
    this.getRoundActiveEnemyLimit = () => 1;
    // 标记该敌人为剧情敌人
    this.storyRound5Enemy = true;
  }

  onStoryRound5EnemyDefeated() {
    // 剧情敌人被击败，触发过场动画
    this.storyPhase = 'cutscene';
    this.storyPlayerFrozen = true;
    this.storyCutsceneEndsAt = this.time.now + 4000;
    this.player.body.setVelocity(0, 0);
    this.player.body.setAcceleration(0, 0);
    // 播放电流声
    this.playAudioEffect('staticNoise');
    // 播放诡异氛围音乐
    this.playAudioEffect('eerieAmbience');
    // 背景从深蓝色渐变到深红色（使用 tween 一个普通对象，更可靠）
    const colorProxy = { r: 8, g: 17, b: 34 };
    this.tweens.add({
      targets: colorProxy,
      r: 61,
      g: 0,
      b: 0,
      duration: 4000,
      onComplete: () => this.onCutsceneComplete(),
      onUpdate: () => {
        this.cameras.main.setBackgroundColor(
          `rgb(${Math.round(colorProxy.r)},${Math.round(colorProxy.g)},${Math.round(colorProxy.b)})`,
        );
      },
    });
    // 4秒后过场动画完成（用 delayedCall 作为可靠后备）
    this.time.delayedCall(4000, () => {
      if (this.storyPhase === 'cutscene') {
        this.onCutsceneComplete();
      }
    });
  }

  onCutsceneComplete() {
    if (this.storyPhase !== 'cutscene') return;
    this.storyPhase = 'boss';
    this.storyCutsceneEndsAt = 0;
    // 只停止电流声，保留氛围音乐
    if (this.storyStaticNoiseSource) {
      try { this.storyStaticNoiseSource.stop(); } catch (e) {}
      this.storyStaticNoiseSource = null;
    }
    // 商店移动到左下角
    if (this.merchant) {
      this.merchant.setPosition(80, this.mapHeight - 80);
    }
    // 生成新的猩红肉块 Boss 在地图正中间
    const centerX = this.mapWidth / 2;
    const centerY = this.mapHeight / 2;
    this.niannianBoss = this.createFleshMonster(centerX, centerY);
    this.niannianBossHealth = NIANNIAN_BOSS_HEALTH;
    this.niannianBossMaxHealth = NIANNIAN_BOSS_HEALTH;
    this.niannianBossInvincible = true;
    this.niannianBoss.cruiseSpeed = NIANNIAN_BOSS_SPEED;
    this.niannianBoss.speed = this.niannianBoss.cruiseSpeed;
    this.niannianBossSpitActive = false;
    this.nextNiannianBossSpitAt = this.time.now + NIANNIAN_BOSS_SPIT_INTERVAL;
    this.niannianMinions = [];
    // 生成碎肉块
    this.createMeatChunks();
    // 解冻玩家
    this.storyPlayerFrozen = false;
  }

  createFleshMonster(x, y) {
    const monster = this.add.container(x, y).setDepth(5);
    const body = this.add.ellipse(0, 0, 142, 152, 0x8d1024)
      .setStrokeStyle(6, 0x30030b);
    const lobeLeft = this.add.circle(-46, -30, 34, 0xa5162b).setStrokeStyle(3, 0x520612);
    const lobeRight = this.add.circle(45, -24, 38, 0x761020).setStrokeStyle(3, 0x42050d);
    const lowerLobe = this.add.ellipse(0, 42, 112, 68, 0x6d0a19).setStrokeStyle(3, 0x36030a);
    const vein = this.add.graphics();
    vein.lineStyle(4, 0xd93645, 0.8);
    vein.lineBetween(-48, -20, -22, 12);
    vein.lineBetween(-22, 12, -35, 40);
    vein.lineBetween(42, -22, 18, 8);
    vein.lineBetween(18, 8, 34, 40);
    const tentacles = [];
    const tentacleCount = 18;
    for (let index = 0; index < tentacleCount; index += 1) {
      const radialAngle = (Math.PI * 2 * index) / tentacleCount + Phaser.Math.FloatBetween(-0.08, 0.08);
      const baseRadius = Phaser.Math.Between(58, 72);
      const length = Phaser.Math.Between(42, 72);
      const width = Phaser.Math.Between(7, 11);
      const color = [0x4a0511, 0x610b18, 0x741223][index % 3];
      const sway = Phaser.Math.FloatBetween(-8, 8);
      const points = [
        { x: 0, y: 0 },
        { x: sway, y: length * 0.28 },
        { x: -sway * 0.7, y: length * 0.56 },
        { x: sway * 0.5, y: length * 0.8 },
        { x: 0, y: length },
      ];
      const tentacle = this.add.container(
        Math.cos(radialAngle) * baseRadius,
        Math.sin(radialAngle) * baseRadius,
      ).setAngle(Phaser.Math.RadToDeg(radialAngle) - 90);
      const outline = this.add.graphics();
      outline.lineStyle(width + 5, 0x26030a, 1);
      outline.beginPath();
      outline.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach((point) => outline.lineTo(point.x, point.y));
      outline.strokePath();
      const worm = this.add.graphics();
      worm.lineStyle(width, color, 1);
      worm.beginPath();
      worm.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach((point) => worm.lineTo(point.x, point.y));
      worm.strokePath();
      const joints = points.slice(1).map((point, jointIndex) => this.add.circle(
        point.x,
        point.y,
        Math.max(4, width * 0.52 - jointIndex * 0.3),
        color,
      ));
      const tip = this.add.circle(0, length, Math.max(4, width * 0.58), 0x8f1b2d)
        .setStrokeStyle(2, 0x30030b);
      tentacle.add([outline, worm, ...joints, tip]);
      tentacles.push(tentacle);
    }
    const shadow = this.add.ellipse(0, 82, 154, 32, 0x160208, 0.55);
    const mouthRim = this.add.ellipse(0, 8, 128, 126, 0x520914)
      .setStrokeStyle(4, 0x2b020a);
    const mouth = this.add.ellipse(0, 8, 118, 116, 0x090207)
      .setStrokeStyle(3, 0xa3293a);
    const skinTeeth = [];
    const skinToothCount = 14;
    for (let index = 0; index < skinToothCount; index += 1) {
      const radialAngle = (Math.PI * 2 * index) / skinToothCount + Phaser.Math.FloatBetween(-0.12, 0.12);
      const directionX = Math.cos(radialAngle);
      const directionY = Math.sin(radialAngle);
      const bodyEdgeRadius = 1 / Math.sqrt((directionX ** 2) / (71 ** 2) + (directionY ** 2) / (76 ** 2));
      const baseRadius = bodyEdgeRadius - Phaser.Math.Between(2, 6);
      const width = Phaser.Math.Between(5, 8);
      const height = Phaser.Math.Between(9, 15);
      const tooth = this.add.graphics();
      tooth.fillStyle(0xe7c4ad, 1);
      tooth.fillTriangle(-width / 2, 0, width / 2, 0, 0, height);
      tooth.lineStyle(1, 0x7a1d26, 1);
      tooth.strokeTriangle(-width / 2, 0, width / 2, 0, 0, height);
      tooth.setPosition(directionX * baseRadius, directionY * baseRadius)
        .setAngle(Phaser.Math.RadToDeg(radialAngle) - 90)
        .setScale(1, 0.2);
      skinTeeth.push(tooth);
    }
    const toothColor = 0xf2d2b5;
    const toothRows = [
      { y: -30, count: 14, width: 6, height: 12, lower: false },
      { y: -12, count: 13, width: 6, height: 12, lower: false },
      { y: 24, count: 13, width: 6, height: 12, lower: true },
      { y: 42, count: 14, width: 6, height: 14, lower: true },
    ];
    // 直接在容器坐标中绘制，确保所有牙齿都被限制在嘴巴的黑色区域内。
    const mouthTeeth = this.add.graphics();
    mouthTeeth.fillStyle(toothColor, 1);
    mouthTeeth.lineStyle(1, 0x7a1d26, 1);
    toothRows.forEach((row) => {
      const baseY = row.lower ? row.y + row.height : row.y;
      const verticalRatio = Phaser.Math.Clamp((baseY - 8) / 58, -1, 1);
      const mouthHalfWidth = 59 * Math.sqrt(1 - verticalRatio ** 2);
      const span = Math.max(24, (mouthHalfWidth - 3) * 2);
      for (let index = 0; index < row.count; index += 1) {
        const toothX = -span / 2 + (span * index) / (row.count - 1);
        const left = toothX - row.width / 2;
        const right = toothX + row.width / 2;
        if (row.lower) {
          mouthTeeth.fillTriangle(left, row.y + row.height, right, row.y + row.height, toothX, row.y);
          mouthTeeth.strokeTriangle(left, row.y + row.height, right, row.y + row.height, toothX, row.y);
        } else {
          mouthTeeth.fillTriangle(left, row.y, right, row.y, toothX, row.y + row.height);
          mouthTeeth.strokeTriangle(left, row.y, right, row.y, toothX, row.y + row.height);
        }
      }
    });
    monster.add([
      shadow,
      ...tentacles,
      body,
      lobeLeft,
      lobeRight,
      lowerLobe,
      vein,
      ...skinTeeth,
      mouthRim,
      mouth,
      mouthTeeth,
    ]);
    monster.chompTargets = [mouthRim, mouth, mouthTeeth];
    monster.bodyParts = [body, lobeLeft, lobeRight, lowerLobe];
    monster.tentacles = tentacles;
    monster.skinTeeth = skinTeeth;
    monster.lowHealthActive = false;
    monster.radius = FLESH_BOSS_RADIUS;
    const bodyAnimationTween = this.tweens.add({
      targets: monster.bodyParts,
      scaleX: 1.07,
      scaleY: 0.94,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
    const tentacleAnimationTweens = tentacles.map((tentacle, index) => this.tweens.add({
        targets: tentacle,
        angle: tentacle.angle + (index % 2 === 0 ? 13 : -13),
        scaleY: 1.08,
        duration: 560 + (index % 4) * 100,
        delay: (index % 5) * 70,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      }));
    const skinToothAnimationTweens = skinTeeth.map((tooth, index) => this.tweens.add({
        targets: tooth,
        scaleY: index % 3 === 0 ? 1.05 : 0.85,
        duration: 360 + (index % 5) * 90,
        delay: (index % 4) * 80,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      }));
    monster.bodyAnimationTween = bodyAnimationTween;
    monster.tentacleAnimationTweens = tentacleAnimationTweens;
    monster.skinToothAnimationTweens = skinToothAnimationTweens;
    monster.animationTweens = [bodyAnimationTween, ...tentacleAnimationTweens, ...skinToothAnimationTweens];
    return monster;
  }

  activateFleshMonsterLowHealth(monster) {
    if (!monster?.active || monster.lowHealthActive) return;
    monster.lowHealthActive = true;
    monster.animationTweens?.forEach((tween) => tween.remove());
    const bodyTwitchTween = this.tweens.add({
      targets: monster.bodyParts,
      x: '+=10',
      y: '+=6',
      scaleX: 1.14,
      scaleY: 0.86,
      duration: 135,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
    const tentacleTweens = monster.tentacles.map((tentacle, index) => this.tweens.add({
      targets: tentacle,
      angle: tentacle.angle + (index % 2 === 0 ? 24 : -24),
      scaleY: 1.48,
      duration: 260 + (index % 4) * 65,
      delay: (index % 5) * 45,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    }));
    const skinToothTweens = monster.skinTeeth.map((tooth, index) => this.tweens.add({
      targets: tooth,
      scaleY: index % 2 === 0 ? 1.3 : 0.45,
      duration: 180 + (index % 4) * 55,
      delay: (index % 3) * 50,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    }));
    monster.animationTweens = [bodyTwitchTween, ...tentacleTweens, ...skinToothTweens];
  }

  getNiannianMinionSpawnPoint() {
    const margin = 110;
    const side = Phaser.Math.Between(0, 3);
    if (side === 0) return { x: Phaser.Math.Between(margin, this.mapWidth - margin), y: margin };
    if (side === 1) return { x: this.mapWidth - margin, y: Phaser.Math.Between(margin, this.mapHeight - margin) };
    if (side === 2) return { x: Phaser.Math.Between(margin, this.mapWidth - margin), y: this.mapHeight - margin };
    return { x: margin, y: Phaser.Math.Between(margin, this.mapHeight - margin) };
  }

  spawnNiannianMinion(spawnPoint = null) {
    const point = spawnPoint ?? this.getNiannianMinionSpawnPoint();
    const minion = this.add.sprite(point.x, point.y, 'niannian-frame-1')
      .setOrigin(0.5)
      .setScale(0.08)
      .setDepth(5)
      .play('niannian-idle');
    minion.radius = FLESH_MINION_RADIUS;
    minion.health = NIANNIAN_MINION_HEALTH;
    minion.speed = (this.niannianBoss?.cruiseSpeed ?? NIANNIAN_BOSS_SPEED) * NIANNIAN_MINION_SPEED_MULTIPLIER;
    minion.spitting = false;
    minion.nextAttackAt = 0;
    this.niannianMinions.push(minion);
    return minion;
  }

  spawnNiannianMinionFromBoss() {
    const boss = this.niannianBoss;
    if (!boss?.active) return;
    const angle = Phaser.Math.Angle.Between(boss.x, boss.y, this.player.x, this.player.y);
    const startDistance = 58;
    const endDistance = 122;
    const minion = this.spawnNiannianMinion({
      x: boss.x + Math.cos(angle) * startDistance,
      y: boss.y + Math.sin(angle) * startDistance,
    });
    minion.spitting = true;
    minion.setScale(0.02);
    this.tweens.add({
      targets: minion,
      x: boss.x + Math.cos(angle) * endDistance,
      y: boss.y + Math.sin(angle) * endDistance,
      scale: 0.08,
      duration: 440,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (minion.active) minion.spitting = false;
      },
    });
  }

  clearNiannianBossSpit() {
    this.niannianBossSpitEvents?.forEach((event) => event.remove(false));
    this.niannianBossSpitEvents = [];
    this.niannianBossSpitTweens?.forEach((tween) => tween.remove());
    this.niannianBossSpitTweens = [];
    this.niannianBossSpitActive = false;
  }

  startNiannianBossSpit() {
    const boss = this.niannianBoss;
    if (!boss?.active || this.niannianBossSpitActive) return;
    this.niannianBossSpitActive = true;
    boss.speed = 0;
    const mouthTargets = boss.chompTargets ?? [];
    this.niannianBossSpitTweens = [this.tweens.add({
      targets: mouthTargets,
      scaleX: 1.18,
      scaleY: 1.7,
      duration: 190,
      ease: 'Back.easeOut',
    })];
    this.niannianBossSpitEvents = [
      this.time.delayedCall(280, () => {
        if (this.niannianBossSpitActive) this.spawnNiannianMinionFromBoss();
      }),
      this.time.delayedCall(820, () => {
        if (!this.niannianBoss?.active) return;
        const closeTween = this.tweens.add({
          targets: mouthTargets,
          scaleX: 1,
          scaleY: 1,
          duration: 180,
          ease: 'Quad.easeInOut',
          onComplete: () => {
            this.niannianBossSpitActive = false;
            if (this.niannianBoss?.active) {
              this.niannianBoss.cruiseSpeed = (this.niannianBoss.cruiseSpeed ?? NIANNIAN_BOSS_SPEED) * NIANNIAN_BOSS_SPIT_SPEED_MULTIPLIER;
              this.niannianBoss.speed = this.niannianBoss.cruiseSpeed;
              this.nextNiannianBossSpitAt = this.time.now + NIANNIAN_BOSS_SPIT_INTERVAL;
            }
            this.niannianBossSpitEvents = [];
            this.niannianBossSpitTweens = [];
          },
        });
        this.niannianBossSpitTweens.push(closeTween);
      }),
    ];
  }

  createFleshMouth(x, y) {
    const mouth = this.add.container(x, y).setDepth(4);
    const shadow = this.add.ellipse(0, 27, 136, 28, 0x160208, 0.55);
    const skin = this.add.ellipse(0, 0, 132, 82, 0x8d1024).setStrokeStyle(5, 0x30030b);
    const rim = this.add.ellipse(0, 0, 116, 70, 0x520914).setStrokeStyle(3, 0x2b020a);
    const inner = this.add.ellipse(0, 0, 106, 60, 0x090207).setStrokeStyle(2, 0xa3293a);
    const teeth = this.add.graphics();
    teeth.fillStyle(0xf2d2b5, 1);
    teeth.lineStyle(1, 0x7a1d26, 1);
    const rows = [
      { y: -25, count: 13, height: 13, lower: false },
      { y: -8, count: 12, height: 11, lower: false },
      { y: 8, count: 12, height: 11, lower: true },
      { y: 24, count: 13, height: 13, lower: true },
    ];
    rows.forEach((row) => {
      const baseY = row.lower ? row.y + row.height : row.y;
      const verticalRatio = Phaser.Math.Clamp(baseY / 30, -1, 1);
      const halfWidth = 53 * Math.sqrt(1 - verticalRatio ** 2);
      const span = Math.max(24, (halfWidth - 2) * 2);
      for (let index = 0; index < row.count; index += 1) {
        const toothX = -span / 2 + (span * index) / (row.count - 1);
        const left = toothX - 3;
        const right = toothX + 3;
        if (row.lower) {
          teeth.fillTriangle(left, row.y + row.height, right, row.y + row.height, toothX, row.y);
          teeth.strokeTriangle(left, row.y + row.height, right, row.y + row.height, toothX, row.y);
        } else {
          teeth.fillTriangle(left, row.y, right, row.y, toothX, row.y + row.height);
          teeth.strokeTriangle(left, row.y, right, row.y, toothX, row.y + row.height);
        }
      }
    });
    mouth.add([shadow, skin, rim, inner, teeth]);
    mouth.chompTargets = [rim, inner, teeth];
    mouth.radius = 48;
    mouth.triggered = false;
    return mouth;
  }

  getFleshMouthSpawnPoint() {
    const margin = 150;
    let point = {
      x: Phaser.Math.Between(margin, this.mapWidth - margin),
      y: Phaser.Math.Between(margin, this.mapHeight - margin),
    };
    for (let attempt = 0; attempt < 24; attempt += 1) {
      point = {
        x: Phaser.Math.Between(margin, this.mapWidth - margin),
        y: Phaser.Math.Between(margin, this.mapHeight - margin),
      };
      const farFromPlayer = !this.player || Phaser.Math.Distance.Between(point.x, point.y, this.player.x, this.player.y) > 230;
      const farFromBoss = !this.niannianBoss || Phaser.Math.Distance.Between(point.x, point.y, this.niannianBoss.x, this.niannianBoss.y) > 180;
      if (farFromPlayer && farFromBoss) break;
    }
    return point;
  }

  spawnFleshMouth() {
    if (!this.niannianBoss?.active || this.fleshMouths.length >= FLESH_MOUTH_MAX_ACTIVE) return;
    const point = this.getFleshMouthSpawnPoint();
    const mouth = this.createFleshMouth(point.x, point.y)
      .setScale(0.18)
      .setAlpha(0);
    this.fleshMouths.push(mouth);
    this.tweens.add({
      targets: mouth,
      alpha: 1,
      scale: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });
    mouth.expireEvent = this.time.delayedCall(FLESH_MOUTH_LIFETIME, () => {
      if (!mouth.active) return;
      mouth.fadeTween = this.tweens.add({
        targets: mouth,
        alpha: 0,
        scale: 0.82,
        duration: 220,
        onComplete: () => this.removeFleshMouth(mouth),
      });
    });
  }

  removeFleshMouth(mouth) {
    const index = this.fleshMouths.indexOf(mouth);
    if (index >= 0) this.fleshMouths.splice(index, 1);
    mouth.expireEvent?.remove(false);
    mouth.fadeTween?.remove();
    mouth.destroy();
  }

  clearFleshMouths() {
    this.fleshMouths?.forEach((mouth) => {
      mouth.expireEvent?.remove(false);
      mouth.fadeTween?.remove();
      mouth.destroy();
    });
    this.fleshMouths = [];
  }

  updateFleshMouths() {
    for (const mouth of [...this.fleshMouths]) {
      if (!mouth.active || mouth.triggered || !this.playerAlive) continue;
      if (Phaser.Math.Distance.Between(mouth.x, mouth.y, this.player.x, this.player.y) > PLAYER_RADIUS + mouth.radius) continue;
      mouth.triggered = true;
      this.removeFleshMouth(mouth);
      this.playerHealth = Math.max(0, this.playerHealth - FLESH_MOUTH_DAMAGE);
      this.createHitFeedback(this.player.x, this.player.y, FLESH_MOUTH_DAMAGE, 0xff2035, true);
      this.updateHealthText();
      if (this.playerHealth <= 0) {
        this.playerKilledByFleshMouth();
        return;
      }
    }
  }

  createMeatChunks() {
    const count = Phaser.Math.Between(MEAT_CHUNK_MIN, MEAT_CHUNK_MAX);
    this.meatChunks = [];
    this.meatChunksDestroyed = 0;
    const margin = 150;
    for (let i = 0; i < count; i++) {
      let x, y;
      let attempts = 0;
      do {
        x = Phaser.Math.Between(margin, this.mapWidth - margin);
        y = Phaser.Math.Between(margin, this.mapHeight - margin);
        attempts++;
      } while (attempts < 20 && Phaser.Math.Distance.Between(x, y, this.mapWidth / 2, this.mapHeight / 2) < 200);
      // 使用容器组合多个圆形创建不规则肉块形状
      const chunk = this.add.container(x, y).setDepth(3);
      const circle1 = this.add.circle(0, 0, 18, 0x8b0000).setStrokeStyle(2, 0xff0000);
      const circle2 = this.add.circle(10, -6, 12, 0x8b0000);
      const circle3 = this.add.circle(-8, 8, 14, 0x8b0000);
      const circle4 = this.add.circle(6, 10, 10, 0x5c0000);
      const circle5 = this.add.circle(-3, -3, 8, 0x5c0000);
      chunk.add([circle1, circle2, circle3, circle4, circle5]);
      this.physics.add.existing(chunk, true);
      chunk.body.setCircle(25);
      this.meatChunks.push(chunk);
    }
    // 子弹与碎肉块碰撞（逐个检测，因为 meatChunks 是普通数组）
    this.meatChunks.forEach((chunk) => {
      this.physics.add.overlap(this.bullets, chunk, (bullet, chunkBody) => {
        if (!bullet.active) return;
        const idx = this.meatChunks.indexOf(chunk);
        if (idx >= 0) {
          chunk.destroy();
          this.meatChunks.splice(idx, 1);
          this.meatChunksDestroyed++;
          bullet.destroy();
          this.createImpactSparks(chunk.x, chunk.y, 0x8b0000);
          if (this.meatChunks.length === 0) {
            this.niannianBossInvincible = false;
            this.showNiannianHealthBar();
          }
        }
      });
    });
  }

  showNiannianHealthBar() {
    if (this.niannianBossHealthBar) return;
    // 在猩红肉块 Boss 头顶显示血条
    this.niannianBossHealthBar = this.add.graphics().setScrollFactor(0).setDepth(20);
    this.niannianBossHealthText = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      color: '#ff4444',
      fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21);
    this.updateNiannianHealthBar();
  }

  updateNiannianHealthBar() {
    if (!this.niannianBossHealthBar || !this.niannianBoss) return;
    const camera = this.cameras.main;
    const screenX = this.niannianBoss.x - camera.scrollX;
    const screenY = this.niannianBoss.y - camera.scrollY - 80;
    const barWidth = 200;
    const barHeight = 20;
    const healthRatio = this.niannianBossHealth / this.niannianBossMaxHealth;
    this.niannianBossHealthBar.clear();
    // 背景
    this.niannianBossHealthBar.fillStyle(0x333333, 1);
    this.niannianBossHealthBar.fillRect(screenX - barWidth / 2, screenY, barWidth, barHeight);
    // 血量
    this.niannianBossHealthBar.fillStyle(0xff0000, 1);
    this.niannianBossHealthBar.fillRect(screenX - barWidth / 2, screenY, barWidth * healthRatio, barHeight);
    // 边框
    this.niannianBossHealthBar.lineStyle(2, 0xffffff, 1);
    this.niannianBossHealthBar.strokeRect(screenX - barWidth / 2, screenY, barWidth, barHeight);
    // 文字
    this.niannianBossHealthText.setText(`猩红肉块怪 ${this.niannianBossHealth}/${this.niannianBossMaxHealth}`);
    this.niannianBossHealthText.setPosition(screenX, screenY - 15);
  }

  damageNiannianMinion(minion, damage) {
    if (!minion?.active) return;
    minion.health = Math.max(0, minion.health - damage);
    minion.hitStunUntil = this.time.now + (damage >= 4 ? 120 : 80);
    this.createHitFeedback(minion.x, minion.y, damage, 0xff4050, damage >= 4);
    if (minion.health > 0) return;
    const index = this.niannianMinions.indexOf(minion);
    if (index >= 0) this.niannianMinions.splice(index, 1);
    this.tweens.add({
      targets: minion,
      alpha: 0,
      scale: minion.scale * 1.35,
      duration: 180,
      onComplete: () => this.destroyFleshMonster(minion),
    });
  }

  damageNiannianBoss(damage) {
    if (this.storyPhase !== 'boss' || !this.niannianBoss) return;
    if (this.niannianBossInvincible) {
      // 无敌状态：显示免疫特效但不扣血
      this.createImpactSparks(this.niannianBoss.x, this.niannianBoss.y, 0x888888);
      return;
    }
    this.niannianBossHealth = Math.max(0, this.niannianBossHealth - damage);
    this.niannianBoss.hitStunUntil = this.time.now + 120;
    this.updateNiannianHealthBar();
    this.createHitFeedback(this.niannianBoss.x, this.niannianBoss.y, damage, 0xff0000, true);
    if (this.niannianBossHealth <= 0) {
      this.defeatNiannianBoss();
    }
  }

  defeatNiannianBoss() {
    const boss = this.niannianBoss;
    if (!boss?.active || this.storyPhase !== 'boss') return;
    this.tunnelDeathX = boss.x;
    this.tunnelDeathY = boss.y;
    this.clearNiannianBossSpit();
    this.storyPhase = 'bossDefeat';
    this.storyPlayerFrozen = true;
    this.clearFleshMouths();
    this.niannianMinions.forEach((minion) => this.destroyFleshMonster(minion));
    this.niannianMinions = [];
    this.meatChunks?.forEach((chunk) => chunk.destroy());
    this.meatChunks = [];
    this.clearCombatObjects();
    boss.animationTweens?.forEach((tween) => tween.remove());
    boss.animationTweens = [];
    this.playAudioEffect('deathNoise');
    // 猩红肉块 Boss 死亡动画：先抽搐、张嘴，再膨胀撕裂消散。
    this.tweens.add({
      targets: boss.bodyParts,
      scaleX: 1.38,
      scaleY: 0.68,
      alpha: 0.72,
      duration: 150,
      yoyo: true,
      repeat: 4,
      ease: 'Sine.inOut',
    });
    this.tweens.add({
      targets: [...boss.tentacles, ...boss.skinTeeth],
      scaleY: 1.55,
      angle: '+=28',
      duration: 230,
      yoyo: true,
      repeat: 3,
      ease: 'Back.inOut',
    });
    this.tweens.add({
      targets: boss.chompTargets,
      scaleX: 1.35,
      scaleY: 1.9,
      duration: 240,
      yoyo: true,
      repeat: 2,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: boss,
      alpha: 0,
      scale: 2.8,
      angle: 22,
      duration: 1250,
      delay: 280,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (this.storyPhase !== 'bossDefeat') return;
        // 保留死亡点的尸体，复活后的追逐怪从同一地点出现。
        boss.setAlpha(0.56).setScale(1.16).setDepth(2).setAngle(22);
        boss.corpse = true;
        this.tunnelCorpse = boss;
        if (this.niannianBoss === boss) this.niannianBoss = null;
        this.cameras.main.stopFollow();
        this.cameras.main.pan(this.tunnelDeathX, this.tunnelDeathY, 1200, 'Sine.easeInOut');
        this.tunnelDeathFocusEvent = this.time.delayedCall(1450, () => {
          this.tunnelDeathFocusEvent = null;
          if (this.storyPhase === 'bossDefeat') this.openTunnelEntrance();
        });
      },
    });
    // 清理血条
    this.niannianBossHealthBar?.destroy();
    this.niannianBossHealthBar = null;
    this.niannianBossHealthText?.destroy();
    this.niannianBossHealthText = null;
    // 恢复背景
    this.storyOverlay?.destroy();
    this.storyOverlay = null;
    this.cameras.main.setBackgroundColor('#081122');
    // 恢复商店位置
    if (this.merchant) {
      this.merchant.setPosition(this.merchantX, this.merchantY).setVisible(false);
    }
    this.shopPrompt?.setVisible(false);
  }

  appendTunnelSegment(startX, endX) {
    if (!this.tunnelDecor) return;
    const centerY = this.tunnelEntranceY;
    const segmentLength = endX - startX;
    const segmentDecor = this.add.container(0, 0).setDepth(0);
    const corridor = this.add.rectangle(
      (startX + endX) / 2,
      centerY,
      segmentLength + 10,
      TUNNEL_WIDTH,
      0x07040a,
      0.98,
    );
    const innerGlow = this.add.rectangle(
      (startX + endX) / 2,
      centerY,
      segmentLength + 10,
      TUNNEL_WIDTH - 24,
      0x160913,
      0.45,
    );
    const ribs = this.add.graphics();
    ribs.lineStyle(7, 0x3f1020, 0.95);
    for (let x = startX + 90; x < endX; x += 180) {
      ribs.lineBetween(x, centerY - TUNNEL_WIDTH / 2 + 8, x, centerY + TUNNEL_WIDTH / 2 - 8);
    }
    ribs.lineStyle(4, 0x8d1b36, 0.75);
    ribs.lineBetween(startX, centerY - TUNNEL_WIDTH / 2 + 8, endX, centerY - TUNNEL_WIDTH / 2 + 8);
    ribs.lineBetween(startX, centerY + TUNNEL_WIDTH / 2 - 8, endX, centerY + TUNNEL_WIDTH / 2 - 8);
    segmentDecor.add([corridor, innerGlow, ribs]);
    this.tunnelDecor.add(segmentDecor);

    const topBoundary = this.add.rectangle(
      (startX + endX) / 2,
      centerY - TUNNEL_WIDTH / 2,
      segmentLength + 30,
      WALL_THICKNESS,
      0x2b0916,
    ).setStrokeStyle(3, 0x8d1b36).setDepth(1);
    const bottomBoundary = this.add.rectangle(
      (startX + endX) / 2,
      centerY + TUNNEL_WIDTH / 2,
      segmentLength + 30,
      WALL_THICKNESS,
      0x2b0916,
    ).setStrokeStyle(3, 0x8d1b36).setDepth(1);
    this.physics.add.existing(topBoundary, true);
    this.physics.add.existing(bottomBoundary, true);
    this.tunnelBoundaryGroup.add(topBoundary);
    this.tunnelBoundaryGroup.add(bottomBoundary);
    this.tunnelBoundarySegments.push({ startX, endX, topBoundary, bottomBoundary, segmentDecor });

    if (startX === this.tunnelStartX) {
      const entrance = this.add.ellipse(startX + 6, centerY, 180, TUNNEL_WIDTH - 14, 0x020207, 0.98)
        .setStrokeStyle(7, 0x8d1b36, 0.92);
      segmentDecor.add(entrance);
    }
  }

  createTunnelDecor() {
    this.tunnelDecor = this.add.container(0, 0).setDepth(0);
    this.appendTunnelSegment(this.tunnelStartX, this.tunnelEndX);
  }

  createTunnelEntranceWalls() {
    const openingTop = this.tunnelEntranceY - TUNNEL_WIDTH / 2;
    const openingBottom = this.tunnelEntranceY + TUNNEL_WIDTH / 2;
    const upperHeight = Math.max(1, openingTop);
    const lowerHeight = Math.max(1, this.mapHeight - openingBottom);
    const upperWall = this.add.rectangle(
      this.tunnelStartX,
      upperHeight / 2,
      WALL_THICKNESS,
      upperHeight,
      0x24466b,
    ).setStrokeStyle(3, 0x8d1b36).setDepth(1);
    const lowerWall = this.add.rectangle(
      this.tunnelStartX,
      openingBottom + lowerHeight / 2,
      WALL_THICKNESS,
      lowerHeight,
      0x24466b,
    ).setStrokeStyle(3, 0x8d1b36).setDepth(1);
    [upperWall, lowerWall].forEach((wall) => {
      this.physics.add.existing(wall, true);
      this.tunnelBoundaryGroup.add(wall);
    });
    this.tunnelEntranceWalls = [upperWall, lowerWall];
  }

  extendTunnel() {
    if (!this.tunnelActive) return;
    const previousEnd = this.tunnelEndX;
    this.tunnelEndX += TUNNEL_SEGMENT_LENGTH;
    this.mapWidth = this.tunnelEndX;
    this.physics.world.setBounds(0, 0, this.mapWidth, this.mapHeight);
    this.updateWallPositions();
    this.cameras.main.setBounds(0, 0, this.mapWidth, this.mapHeight);
    this.appendTunnelSegment(previousEnd, this.tunnelEndX);
  }

  addTunnelSpiderLegs(monster) {
    if (!monster) return [];
    const makeLeg = (side) => {
      const direction = side < 0 ? -1 : 1;
      const leg = this.add.graphics();
      leg.lineStyle(12, 0x21030a, 1);
      leg.beginPath();
      leg.moveTo(0, 0);
      leg.lineTo(direction * 38, 30);
      leg.lineTo(direction * 86, 12);
      leg.lineTo(direction * 132, 65);
      leg.strokePath();
      leg.lineStyle(7, 0x691221, 1);
      leg.beginPath();
      leg.moveTo(0, 0);
      leg.lineTo(direction * 38, 30);
      leg.lineTo(direction * 86, 12);
      leg.lineTo(direction * 132, 65);
      leg.strokePath();
      leg.setPosition(direction * 48, 22).setScale(0.04);
      return leg;
    };
    const legs = [makeLeg(-1), makeLeg(1)];
    monster.add(legs);
    monster.spiderLegs = legs;
    return legs;
  }

  openTunnelEntrance() {
    if (!this.playerAlive || this.tunnelActive) return;
    this.storyPhase = 'tunnelEntrance';
    this.storyPlayerFrozen = false;
    this.tunnelActive = true;
    this.tunnelStartX = this.arenaMapWidth;
    this.tunnelEndX = this.tunnelStartX + TUNNEL_SEGMENT_LENGTH;
    this.tunnelEntranceY = this.mapHeight / 2;
    this.tunnelBoundarySegments = [];
    this.mapWidth = this.tunnelEndX;
    this.physics.world.setBounds(0, 0, this.mapWidth, this.mapHeight);
    this.updateWallPositions();
    this.cameras.main.setBounds(0, 0, this.mapWidth, this.mapHeight);
    this.createTunnelDecor();
    this.createTunnelEntranceWalls();
    this.nextTunnelObstacleX = this.tunnelStartX + 460;
    this.tunnelObstacleIndex = 0;
    // 隧道只在地图右侧打开，玩家保留在原地，需要自行移动到入口。
    this.cameras.main.setZoom(1);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.merchant?.setVisible(false);
    this.shopPrompt?.setVisible(false);
    this.timerText.setText('');
    this.updateTunnelObstacles();
  }

  updateTunnelEntrance() {
    if (!this.tunnelActive || !this.playerAlive) return;
    const entered = this.player.x >= this.tunnelStartX + TUNNEL_ENTRY_TRIGGER_DISTANCE;
    if (entered) this.startTunnelIntro();
  }

  startTunnelIntro() {
    if (this.storyPhase !== 'tunnelEntrance') return;
    this.storyPhase = 'tunnelIntro';
    this.storyPlayerFrozen = true;
    this.player.body.setVelocity(0, 0);
    this.player.body.setAcceleration(0, 0);
    this.cameras.main.stopFollow();
    // 复活怪物在 Boss 的死亡点原地出现，随后以玩家同样的速度追入隧道。
    this.tunnelMonster = this.createFleshMonster(this.tunnelDeathX, this.tunnelDeathY)
      .setDepth(6)
      .setScale(0.22)
      .setAlpha(0);
    this.tunnelMonster.speed = PLAYER_MAX_SPEED;
    this.tunnelMonster.entrySpeed = PLAYER_MAX_SPEED * TUNNEL_MONSTER_ENTRY_SPEED_MULTIPLIER;
    this.tunnelMonster.inTunnel = false;
    this.cameras.main.pan(this.tunnelDeathX, this.tunnelDeathY, 950, 'Sine.easeInOut');
    const legs = this.addTunnelSpiderLegs(this.tunnelMonster);
    this.tunnelTweens.push(this.tweens.add({
      targets: this.tunnelMonster,
      alpha: 1,
      scale: 0.78,
      duration: 1800,
      ease: 'Cubic.easeOut',
    }));
    this.tunnelTweens.push(this.tweens.add({
      targets: legs,
      scale: 1,
      duration: 1250,
      delay: 360,
      ease: 'Back.easeOut',
    }));
    this.tunnelIntroEvents = [
      this.time.delayedCall(950, () => this.playAudioEffect('monsterRoar')),
      this.time.delayedCall(2450, () => this.beginTunnelChase()),
    ];
  }

  beginTunnelChase() {
    if (this.storyPhase !== 'tunnelIntro' || !this.tunnelMonster?.active) return;
    this.tunnelIntroEvents.forEach((event) => event.remove(false));
    this.tunnelIntroEvents = [];
    this.storyPhase = 'tunnelChase';
    this.storyPlayerFrozen = false;
    this.tunnelMonster.setScale(0.92).setAlpha(1);
    this.tunnelMonster.speed = PLAYER_MAX_SPEED;
    this.tunnelMonster.inTunnel = false;
    this.cameras.main.setZoom(1);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.nextTunnelRoarAt = this.time.now;
    const [leftLeg, rightLeg] = this.tunnelMonster.spiderLegs ?? [];
    if (leftLeg && rightLeg) {
      this.tunnelTweens.push(this.tweens.add({
        targets: leftLeg,
        angle: -8,
        scaleY: 1.08,
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      }));
      this.tunnelTweens.push(this.tweens.add({
        targets: rightLeg,
        angle: 8,
        scaleY: 0.92,
        duration: 470,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      }));
    }
  }

  spawnTunnelObstacle() {
    if (!this.tunnelObstacleGroup || this.nextTunnelObstacleX >= this.tunnelEndX - 220) return;
    const x = this.nextTunnelObstacleX;
    const corridorTop = this.tunnelEntranceY - TUNNEL_WIDTH / 2 + 52;
    const corridorBottom = this.tunnelEntranceY + TUNNEL_WIDTH / 2 - 52;
    const y = Phaser.Math.Between(corridorTop, corridorBottom);
    const type = this.tunnelObstacleIndex % 4;
    let obstacle;
    if (type === 0) {
      obstacle = this.add.rectangle(x, y, 58, Phaser.Math.Between(90, 138), 0x5a1628)
        .setStrokeStyle(4, 0xb4314b);
    } else if (type === 1) {
      obstacle = this.add.rectangle(x, y, Phaser.Math.Between(110, 170), 48, 0x391126)
        .setStrokeStyle(4, 0xa12945);
    } else if (type === 2) {
      obstacle = this.add.ellipse(x, y, Phaser.Math.Between(70, 110), Phaser.Math.Between(62, 92), 0x6f1a2f)
        .setStrokeStyle(5, 0xc33b55);
    } else {
      obstacle = this.add.rectangle(x, y, 72, Phaser.Math.Between(80, 120), 0x28101e)
        .setStrokeStyle(4, 0xe05268);
    }
    obstacle.setDepth(2);
    obstacle.tunnelObstacle = true;
    this.physics.add.existing(obstacle, true);
    this.tunnelObstacleGroup.add(obstacle);
    this.nextTunnelObstacleX += Phaser.Math.Between(280, 430);
    this.tunnelObstacleIndex += 1;
  }

  updateTunnelObstacles() {
    if (!this.tunnelActive || !this.player?.active) return;
    if (this.player.x > this.tunnelEndX - TUNNEL_EXTENSION_TRIGGER_DISTANCE) this.extendTunnel();
    this.tunnelObstacleGroup?.getChildren().forEach((obstacle) => {
      if (obstacle.active && obstacle.x < this.player.x - 600) obstacle.destroy();
    });
    while (this.nextTunnelObstacleX < this.player.x + TUNNEL_OBSTACLE_SPAWN_AHEAD) {
      const before = this.nextTunnelObstacleX;
      this.spawnTunnelObstacle();
      if (this.nextTunnelObstacleX === before) break;
    }
    while (this.tunnelBoundarySegments.length > 1 && this.tunnelBoundarySegments[0].endX < this.player.x - 1000) {
      const segment = this.tunnelBoundarySegments.shift();
      segment.topBoundary.destroy();
      segment.bottomBoundary.destroy();
      segment.segmentDecor.destroy();
    }
  }

  updateTunnelChase() {
    if (!this.tunnelMonster?.active || !this.playerAlive) return;
    const deltaSeconds = Math.min(this.game.loop.delta, 100) / 1000;
    const targetX = this.tunnelMonster.inTunnel ? this.player.x : this.tunnelStartX + 34;
    const targetY = this.tunnelMonster.inTunnel ? this.player.y : this.tunnelEntranceY;
    const dx = targetX - this.tunnelMonster.x;
    const dy = targetY - this.tunnelMonster.y;
    const targetDistance = Math.hypot(dx, dy);
    if (targetDistance > 0) {
      const speed = this.tunnelMonster.inTunnel
        ? PLAYER_MAX_SPEED
        : (this.tunnelMonster.entrySpeed ?? PLAYER_MAX_SPEED * TUNNEL_MONSTER_ENTRY_SPEED_MULTIPLIER);
      const step = Math.min(targetDistance, speed * deltaSeconds);
      this.tunnelMonster.x += (dx / targetDistance) * step;
      this.tunnelMonster.y += (dy / targetDistance) * step;
    }
    if (!this.tunnelMonster.inTunnel && targetDistance <= 48) {
      this.tunnelMonster.setPosition(this.tunnelStartX + 34, this.tunnelEntranceY);
      this.tunnelMonster.inTunnel = true;
      this.tunnelMonster.speed = PLAYER_MAX_SPEED;
      this.playAudioEffect('monsterRoar');
    }
    this.tunnelMonster.rotation = Math.sin(this.time.now * 0.075) * 0.04;
    if (this.time.now >= this.nextTunnelRoarAt) {
      this.playAudioEffect('monsterRoar');
      this.nextTunnelRoarAt = this.time.now + 820;
    }
    this.updateTunnelObstacles();
    const playerDistance = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      this.tunnelMonster.x,
      this.tunnelMonster.y,
    );
    if (this.tunnelMonster.inTunnel && playerDistance < PLAYER_RADIUS + (this.tunnelMonster.radius ?? FLESH_BOSS_RADIUS)) {
      this.playerKilledByNiannian();
    }
  }

  clearTunnelRun() {
    this.tunnelDeathFocusEvent?.remove(false);
    this.tunnelDeathFocusEvent = null;
    this.tunnelIntroEvents?.forEach((event) => event.remove(false));
    this.tunnelIntroEvents = [];
    this.tunnelTweens?.forEach((tween) => tween.remove());
    this.tunnelTweens = [];
    this.tunnelObstacleGroup?.getChildren().forEach((obstacle) => obstacle.destroy());
    this.tunnelBoundarySegments?.forEach((segment) => {
      segment.topBoundary.destroy();
      segment.bottomBoundary.destroy();
      segment.segmentDecor.destroy();
    });
    this.tunnelBoundarySegments = [];
    this.tunnelEntranceWalls?.forEach((wall) => wall.destroy());
    this.tunnelEntranceWalls = [];
    this.tunnelDecor?.destroy();
    this.tunnelDecor = null;
    if (this.tunnelMonster) {
      this.destroyFleshMonster(this.tunnelMonster);
      this.tunnelMonster = null;
    }
    if (this.tunnelCorpse) {
      this.destroyFleshMonster(this.tunnelCorpse);
      this.tunnelCorpse = null;
    }
    this.tunnelActive = false;
    this.tunnelStartX = 0;
    this.tunnelEndX = 0;
    this.tunnelEntranceY = 0;
    this.tunnelDeathX = 0;
    this.tunnelDeathY = 0;
    this.nextTunnelObstacleX = 0;
    this.tunnelObstacleIndex = 0;
    this.nextTunnelRoarAt = 0;
    if (this.arenaMapWidth) {
      this.mapWidth = this.arenaMapWidth;
      this.physics.world.setBounds(0, 0, this.mapWidth, this.mapHeight);
      this.updateWallPositions();
      this.cameras.main.setBounds(0, 0, this.mapWidth, this.mapHeight);
      this.cameras.main.setZoom(1);
      if (this.player?.active) this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    }
    this.merchant?.setVisible(true);
  }

  clearNiannianJumpscare() {
    this.storyJumpscareFinishEvent?.remove(false);
    this.storyJumpscareFinishEvent = null;
    this.storyJumpscareTweens?.forEach((tween) => tween.remove());
    this.storyJumpscareTweens = [];
    if (this.storyJumpscareMonster) {
      this.destroyFleshMonster(this.storyJumpscareMonster);
      this.storyJumpscareMonster = null;
    }
    this.storyJumpscareMouth?.destroy();
    this.storyJumpscareMouth = null;
    this.storyJumpscarePlayer?.destroy();
    this.storyJumpscarePlayer = null;
    this.storyJumpscareOverlay?.destroy();
    this.storyJumpscareOverlay = null;
    this.storyJumpscareFlash?.destroy();
    this.storyJumpscareFlash = null;
    this.storyJumpscareActive = false;
  }

  startNiannianJumpscare(onComplete) {
    this.clearNiannianJumpscare();
    this.storyJumpscareActive = true;
    const centerX = this.viewWidth / 2;
    const centerY = this.viewHeight / 2 + 18;
    const targetScale = Phaser.Math.Clamp(this.viewWidth / 170, 2.05, 2.8);
    this.storyJumpscareOverlay = this.add.rectangle(0, 0, this.viewWidth, this.viewHeight, 0x030006, 0.96)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(90);
    this.storyJumpscareFlash = this.add.rectangle(0, 0, this.viewWidth, this.viewHeight, 0xff2035, 0.92)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(95);
    this.storyJumpscareMonster = this.createFleshMonster(centerX, centerY)
      .setScrollFactor(0)
      .setDepth(100)
      .setScale(0.18)
      .setAlpha(0);
    this.storyJumpscarePlayer = this.add.circle(centerX - this.viewWidth * 0.23, centerY + 126, PLAYER_RADIUS * 1.25, 0xffd447)
      .setStrokeStyle(3, 0xfff3b0)
      .setScrollFactor(0)
      .setDepth(105)
      .setScale(1.15);
    this.storyJumpscareTweens = [
      this.tweens.add({
        targets: this.storyJumpscareFlash,
        alpha: 0,
        duration: 150,
        ease: 'Quad.easeOut',
      }),
      this.tweens.add({
        targets: this.storyJumpscareMonster,
        alpha: 1,
        scale: targetScale,
        x: centerX + 12,
        y: centerY,
        duration: 390,
        ease: 'Back.easeOut',
      }),
      this.tweens.add({
        targets: this.storyJumpscarePlayer,
        x: centerX,
        y: centerY + 10,
        scale: 0.18,
        duration: 560,
        ease: 'Cubic.easeIn',
      }),
      this.tweens.add({
        targets: this.storyJumpscarePlayer,
        alpha: 0,
        scale: 0.02,
        duration: 170,
        delay: 560,
        ease: 'Quad.easeIn',
      }),
      this.tweens.add({
        targets: this.storyJumpscareMonster.chompTargets,
        scaleY: 0.7,
        duration: 90,
        delay: 570,
        yoyo: true,
        repeat: 3,
        ease: 'Quad.easeInOut',
      }),
      this.tweens.add({
        targets: this.storyJumpscareMonster,
        x: centerX - 10,
        y: centerY + 5,
        duration: 70,
        delay: 390,
        yoyo: true,
        repeat: 7,
        ease: 'Sine.easeInOut',
      }),
    ];
    this.cameras.main.shake(900, 0.012);
    this.storyJumpscareFinishEvent = this.time.delayedCall(1350, () => {
      this.storyJumpscareFinishEvent = null;
      if (!this.storyJumpscareActive) return;
      this.clearNiannianJumpscare();
      onComplete();
    });
  }

  startFleshMouthJumpscare(onComplete) {
    this.clearNiannianJumpscare();
    this.storyJumpscareActive = true;
    const centerX = this.viewWidth / 2;
    const centerY = this.viewHeight / 2 + 18;
    const targetScale = Phaser.Math.Clamp(this.viewWidth / 165, 2.2, 3.1);
    this.storyJumpscareOverlay = this.add.rectangle(0, 0, this.viewWidth, this.viewHeight, 0x030006, 0.96)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(90);
    this.storyJumpscareFlash = this.add.rectangle(0, 0, this.viewWidth, this.viewHeight, 0xff2035, 0.96)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(95);
    this.storyJumpscareMouth = this.createFleshMouth(centerX, centerY)
      .setScrollFactor(0)
      .setDepth(100)
      .setScale(0.16)
      .setAlpha(0);
    this.storyJumpscarePlayer = this.add.circle(centerX - this.viewWidth * 0.25, centerY + 118, PLAYER_RADIUS * 1.25, 0xffd447)
      .setStrokeStyle(3, 0xfff3b0)
      .setScrollFactor(0)
      .setDepth(105)
      .setScale(1.15);
    this.storyJumpscareTweens = [
      this.tweens.add({
        targets: this.storyJumpscareFlash,
        alpha: 0,
        duration: 150,
        ease: 'Quad.easeOut',
      }),
      this.tweens.add({
        targets: this.storyJumpscareMouth,
        alpha: 1,
        scale: targetScale,
        x: centerX + 10,
        y: centerY,
        duration: 360,
        ease: 'Back.easeOut',
      }),
      this.tweens.add({
        targets: this.storyJumpscarePlayer,
        x: centerX,
        y: centerY + 4,
        scale: 0.14,
        duration: 500,
        ease: 'Cubic.easeIn',
      }),
      this.tweens.add({
        targets: this.storyJumpscarePlayer,
        alpha: 0,
        scale: 0.02,
        duration: 170,
        delay: 500,
        ease: 'Quad.easeIn',
      }),
      this.tweens.add({
        targets: this.storyJumpscareMouth.chompTargets,
        scaleY: 0.48,
        duration: 90,
        delay: 510,
        yoyo: true,
        repeat: 4,
        ease: 'Quad.easeInOut',
      }),
      this.tweens.add({
        targets: this.storyJumpscareMouth,
        x: centerX - 10,
        y: centerY + 5,
        duration: 65,
        delay: 360,
        yoyo: true,
        repeat: 8,
        ease: 'Sine.easeInOut',
      }),
    ];
    this.cameras.main.shake(900, 0.014);
    this.storyJumpscareFinishEvent = this.time.delayedCall(1300, () => {
      this.storyJumpscareFinishEvent = null;
      if (!this.storyJumpscareActive) return;
      this.clearNiannianJumpscare();
      onComplete();
    });
  }

  playerKilledByFleshMouth() {
    if (!this.playerAlive || this.storyJumpscareActive) return;
    this.playerKilledByNiannian((onComplete) => this.startFleshMouthJumpscare(onComplete));
  }

  playerKilledByNiannian(jumpscareStarter = (onComplete) => this.startNiannianJumpscare(onComplete)) {
    if (!this.playerAlive || this.storyJumpscareActive) return;
    // 保存当前武器和弹药状态
    // 当前武器的弹药可能只存在 player 上，先同步回存档 Map，避免重置后丢失。
    this.weaponAmmo.set(this.player.weaponId, this.player.ammo);
    this.weaponReloadUntil.set(this.player.weaponId, this.player.reloadUntil);
    const savedWeapons = new Set(this.ownedWeapons);
    const savedAmmo = new Map(this.weaponAmmo);
    const savedReloadUntil = new Map(this.weaponReloadUntil);
    const savedWeaponId = this.player.weaponId;
    if (this.storyMode) {
      this.storyDeathLoadout = {
        ownedWeapons: new Set(savedWeapons),
        weaponAmmo: new Map(savedAmmo),
        weaponReloadUntil: new Map(savedReloadUntil),
        weaponId: savedWeaponId,
        restartStory: true,
      };
    }
    this.storyPlayerFrozen = true;
    this.player.body.setVelocity(0, 0);
    this.player.body.setAcceleration(0, 0);
    // 播放极其尖锐且不规则的跳杀杂音，并先展示贴脸动画。
    this.playAudioEffect('deathNoise');
    jumpscareStarter(() => {
      // 跳杀结束后才显示死亡界面。
      this.storyPlayerFrozen = false;
      this.endPlayerLife();
      // 2秒后重生到第5回合开始。
      this.storyRespawnEvent = this.time.delayedCall(2000, () => {
        this.storyRespawnEvent = null;
        this.resetRunState();
        // 恢复武器和弹药
        this.ownedWeapons = new Set(savedWeapons);
        this.weaponAmmo = new Map(savedAmmo);
        this.weaponReloadUntil = new Map(savedReloadUntil);
        this.player.weaponId = this.ownedWeapons.has(savedWeaponId) ? savedWeaponId : 'pistol';
        this.player.ammo = this.weaponAmmo.get(this.player.weaponId) ?? weapons[this.player.weaponId].capacity;
        this.player.reloadUntil = this.weaponReloadUntil.get(this.player.weaponId) ?? 0;
        this.player.nextShotAt = this.time.now;
        this.storyDeathLoadout = null;
        // resetRunState 已经把武器栏重置为手枪，这里必须重新同步整套武器 UI 和模型。
        this.setPlayerWeaponModel(this.player.weaponId);
        this.updateWeaponInventory();
        this.updateWeaponInventorySelection();
        this.setWeaponInventoryVisible(true);
        this.updateWeaponText();
        this.updatePlayerGun();
        this.roundNumber = STORY_BOSS_ROUND;
        this.roundState = 'active';
        this.roundStartedAt = this.time.now;
        this.nextEnemySpawnAt = this.time.now + 1000;
        this.spawnedEnemyTotal = 0;
        this.storyPhase = 'normal';
        this.storyRound5Triggered = false;
        this.menuUi.setVisible(false);
        this.setMobileControlsVisible(this.deviceMode === 'mobile');
        this.updateRoundText(ROUND_DURATION);
        // 重新触发第5回合剧情
        this.triggerStoryRound5();
      });
    });
  }

  updateStoryMode() {
    if (!this.storyMode) return;
    if (this.storyJumpscareActive) return;
    if (this.storyPhase === 'cutscene') {
      if (this.storyCutsceneEndsAt > 0 && this.time.now >= this.storyCutsceneEndsAt) {
        this.onCutsceneComplete();
      }
      return;
    }
    if (this.storyPhase === 'tunnelEntrance') {
      this.updateTunnelEntrance();
      return;
    }
    if (this.storyPhase === 'tunnelIntro') return;
    if (this.storyPhase === 'tunnelChase') {
      this.updateTunnelChase();
      return;
    }
    if (this.storyPhase !== 'boss' || !this.playerAlive) return;
    const deltaSeconds = Math.min(this.game.loop.delta, 100) / 1000;
    if (this.niannianBoss && this.niannianBossHealth < NIANNIAN_BOSS_HEALTH * 0.75) {
      if (!this.niannianBoss.lowHealthActive) {
        this.activateFleshMonsterLowHealth(this.niannianBoss);
        this.nextFleshMouthAt = this.time.now + 350;
      }
      if (this.time.now >= this.nextFleshMouthAt && this.fleshMouths.length < FLESH_MOUTH_MAX_ACTIVE) {
        this.spawnFleshMouth();
        this.nextFleshMouthAt = this.time.now + Phaser.Math.Between(1200, FLESH_MOUTH_SPAWN_INTERVAL + 500);
      }
    }
    this.updateFleshMouths();
    if (!this.playerAlive || this.storyJumpscareActive) return;
    // 猩红肉块 Boss AI
    if (this.niannianBoss) {
      if (!this.niannianBossSpitActive && this.time.now >= this.nextNiannianBossSpitAt) {
        this.startNiannianBossSpit();
      }
      const dx = this.player.x - this.niannianBoss.x;
      const dy = this.player.y - this.niannianBoss.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && !this.niannianBossSpitActive && this.time.now >= (this.niannianBoss.hitStunUntil ?? 0)) {
        const speed = this.niannianBoss.speed ?? NIANNIAN_BOSS_SPEED;
        this.niannianBoss.x += (dx / dist) * speed * deltaSeconds;
        this.niannianBoss.y += (dy / dist) * speed * deltaSeconds;
      }
      // 碰撞检测
      if (dist < PLAYER_RADIUS + this.niannianBoss.radius) {
        this.playerKilledByNiannian();
      }
      // 更新血条位置
      this.updateNiannianHealthBar();
    }
    // Boss 吐出的黏黏怪从嘴边飞出后再开始追击玩家
    for (const minion of [...this.niannianMinions]) {
      if (!minion.active || minion.spitting) continue;
      minion.speed = (this.niannianBoss?.cruiseSpeed ?? NIANNIAN_BOSS_SPEED) * NIANNIAN_MINION_SPEED_MULTIPLIER;
      const dx = this.player.x - minion.x;
      const dy = this.player.y - minion.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && this.time.now >= (minion.hitStunUntil ?? 0)) {
        minion.x += (dx / dist) * minion.speed * deltaSeconds;
        minion.y += (dy / dist) * minion.speed * deltaSeconds;
      }
      if (dist < PLAYER_RADIUS + minion.radius) {
        if (this.time.now < minion.nextAttackAt) continue;
        minion.nextAttackAt = this.time.now + 900;
        this.playerHealth = Math.max(0, this.playerHealth - NIANNIAN_MINION_DAMAGE);
        this.createHitFeedback(this.player.x, this.player.y, NIANNIAN_MINION_DAMAGE, 0xff4050, true);
        this.updateHealthText();
        if (this.playerHealth <= 0) {
          this.playerKilledByNiannian();
          break;
        }
      }
    }
  }

  updateFleshProximityWarning() {
    let nearestDistance = Infinity;
    if (this.storyMode && this.storyPhase === 'boss' && this.playerAlive && !this.storyJumpscareActive) {
      if (this.niannianBoss?.active) {
        nearestDistance = Math.min(nearestDistance, Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          this.niannianBoss.x,
          this.niannianBoss.y,
        ));
      }
      this.niannianMinions.forEach((minion) => {
        if (!minion.active) return;
        nearestDistance = Math.min(nearestDistance, Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          minion.x,
          minion.y,
        ));
      });
    }
    const targetWarning = Number.isFinite(nearestDistance)
      ? Phaser.Math.Clamp(1 - nearestDistance / FLESH_PROXIMITY_ALERT_DISTANCE, 0, 1)
      : 0;
    this.fleshProximityWarning = Phaser.Math.Linear(this.fleshProximityWarning, targetWarning, 0.18);
    this.proximityBloodVessels?.setAlpha(this.fleshProximityWarning * 0.82);
    if (this.fleshProximityWarning > 0.08 && this.time.now >= this.nextFleshProximityShakeAt) {
      this.cameras.main.shake(95, 0.00045 + this.fleshProximityWarning * 0.0011);
      this.nextFleshProximityShakeAt = this.time.now + 190;
    }
  }

  updateHeartbeat() {
    if (!this.playerAlive || !this.healthWarningActive || this.pauseOpen) return;
    if (this.time.now >= this.nextHeartbeatAt) {
      this.playAudioEffect('heartbeat');
      this.nextHeartbeatAt = this.time.now + 900;
    }
  }

  endPlayerLife() {
    this.playerAlive = false;
    clearKeys();
    this.fireInputHeld = false;
    this.resetMobileControls();
    this.setMobileControlsVisible(false);
    this.setWeaponInventoryVisible(false);
    this.player.body.setVelocity(0, 0);
    this.player.body.setAcceleration(0, 0);
    this.player.setFillStyle(0x7c6570);
    this.playerGun.setVisible(false);
    this.playerReloadText?.setVisible(false);
    this.gameOverText.setVisible(true);
    this.restButton.setVisible(false);
    this.deathRestartButton.setVisible(true);
    this.deathMenuButton.setVisible(true);
    this.deathCheckpointButton.setVisible(Boolean(this.checkpoint));
    this.updateHudLayout();
  }

  playerNearMerchant() {
    return Phaser.Math.Distance.Between(this.player.x, this.player.y, this.merchant.x, this.merchant.y) <= SHOP_INTERACTION_RANGE;
  }

  updateShopPrompt() {
    const visible = this.playerAlive && !this.shopOpen && this.playerNearMerchant();
    this.shopPrompt.setVisible(visible);
  }

  createRadarUi() {
    this.radarArrows = new Set();
  }

  createRadarArrow() {
    const arrow = this.add.triangle(0, 0, 0, -13, -9, 9, 9, 9, 0xff4f5f)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0xffc0c8)
      .setScrollFactor(0)
      .setDepth(22)
      .setVisible(false);
    this.radarArrows.add(arrow);
    return arrow;
  }

  updateRadar() {
    if (!this.radarOwned || !this.playerAlive || this.roundState !== 'active' || this.shopOpen) {
      this.radarArrows.forEach((arrow) => arrow.setVisible(false));
      return;
    }

    const camera = this.cameras.main;
    const worldView = camera.worldView;
    const zoom = camera.zoom || 1;
    const activeArrows = new Set();
    const leftEdge = RADAR_EDGE_MARGIN;
    const rightEdge = this.viewWidth - RADAR_EDGE_MARGIN;
    const topEdge = Math.min(RADAR_TOP_MARGIN, this.viewHeight - RADAR_EDGE_MARGIN);
    const bottomEdge = this.viewHeight - RADAR_EDGE_MARGIN;
    const centerX = this.viewWidth / 2;
    const centerY = this.viewHeight / 2;

    this.enemies.getChildren().forEach((enemy) => {
      if (!enemy.active) return;
      const screenX = (enemy.x - worldView.x) * zoom;
      const screenY = (enemy.y - worldView.y) * zoom;
      const onScreen = screenX >= 0 && screenX <= this.viewWidth && screenY >= 0 && screenY <= this.viewHeight;
      if (onScreen) {
        if (enemy.radarArrow) enemy.radarArrow.setVisible(false);
        return;
      }

      const arrow = enemy.radarArrow ?? this.createRadarArrow();
      enemy.radarArrow = arrow;
      const dx = screenX - centerX;
      const dy = screenY - centerY;
      const scaleX = dx === 0 ? Infinity : (dx > 0 ? (rightEdge - centerX) / dx : (leftEdge - centerX) / dx);
      const scaleY = dy === 0 ? Infinity : (dy > 0 ? (bottomEdge - centerY) / dy : (topEdge - centerY) / dy);
      const scale = Math.min(scaleX > 0 ? scaleX : Infinity, scaleY > 0 ? scaleY : Infinity);
      const arrowX = Phaser.Math.Clamp(centerX + dx * scale, leftEdge, rightEdge);
      const arrowY = Phaser.Math.Clamp(centerY + dy * scale, topEdge, bottomEdge);
      arrow
        .setPosition(arrowX, arrowY)
        .setRotation(Math.atan2(dy, dx) + Math.PI / 2)
        .setVisible(true);
      activeArrows.add(arrow);
    });

    this.radarArrows.forEach((arrow) => {
      if (!activeArrows.has(arrow)) arrow.setVisible(false);
    });
  }

  createJoystickUi() {
    this.joystickUi = this.add.container(0, 0).setScrollFactor(0).setDepth(22).setVisible(false);
    this.joystickBase = this.add.circle(0, 0, JOYSTICK_BASE_RADIUS, 0x214769, 0.72)
      .setStrokeStyle(3, 0x9bd6ff);
    this.joystickKnob = this.add.circle(0, 0, 30, 0x5ca8df, 0.92)
      .setStrokeStyle(3, 0xdaf2ff);
    this.joystickHint = this.add.text(0, 0, '移动', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '14px',
      color: '#eaf7ff',
      stroke: '#0b1b30',
      strokeThickness: 3,
    }).setOrigin(0.5);
    this.joystickUi.add([this.joystickBase, this.joystickKnob, this.joystickHint]);

    this.aimJoystickUi = this.add.container(0, 0).setScrollFactor(0).setDepth(22).setVisible(false);
    this.aimJoystickBase = this.add.circle(0, 0, JOYSTICK_BASE_RADIUS, 0x664b2c, 0.76)
      .setStrokeStyle(3, 0xffd36e);
    this.aimJoystickKnob = this.add.circle(0, 0, 30, 0xffa83d, 0.94)
      .setStrokeStyle(3, 0xfff0b0);
    this.aimJoystickHint = this.add.text(0, 0, '瞄准', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '14px',
      color: '#fff4cb',
      stroke: '#281b0b',
      strokeThickness: 3,
    }).setOrigin(0.5);
    this.aimJoystickUi.add([this.aimJoystickBase, this.aimJoystickKnob, this.aimJoystickHint]);
    this.reloadButton = this.add.container(0, 0).setScrollFactor(0).setDepth(23).setVisible(false);
    this.reloadButtonBg = this.add.rectangle(0, 0, 88, 42, 0x5b2b3d, 0.92)
      .setStrokeStyle(2, 0xffb1bd);
    this.reloadButtonText = this.add.text(0, 0, '换弹', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      color: '#fff1f3',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.reloadButton.add([this.reloadButtonBg, this.reloadButtonText]);
    this.updateJoystickLayout();
  }

  updateJoystickLayout() {
    if (!this.joystickBase) return;
    const x = Math.max(JOYSTICK_BASE_RADIUS + 18, Math.min(112, this.viewWidth * 0.18));
    const y = this.viewHeight - JOYSTICK_BASE_RADIUS - 24;
    this.joystickBase.setPosition(x, y);
    this.joystickKnob.setPosition(x, y);
    this.joystickHint.setPosition(x, y);
    const aimX = this.viewWidth - x;
    this.aimJoystickBase.setPosition(aimX, y);
    this.aimJoystickKnob.setPosition(aimX, y);
    this.aimJoystickHint.setPosition(aimX, y);
    this.reloadButton.setPosition(this.viewWidth / 2, Math.max(56, this.viewHeight - 70));
  }

  isJoystickPointer(pointer) {
    return Phaser.Math.Distance.Between(pointer.x, pointer.y, this.joystickBase.x, this.joystickBase.y)
      <= JOYSTICK_BASE_RADIUS + 18;
  }

  isAimJoystickPointer(pointer) {
    return Phaser.Math.Distance.Between(pointer.x, pointer.y, this.aimJoystickBase.x, this.aimJoystickBase.y)
      <= JOYSTICK_BASE_RADIUS + 18;
  }

  updateJoystick(pointer) {
    if (!this.joystickUi.visible) return;
    const dx = pointer.x - this.joystickBase.x;
    const dy = pointer.y - this.joystickBase.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 8) {
      this.joystickVector = { x: 0, y: 0 };
      this.joystickKnob.setPosition(this.joystickBase.x, this.joystickBase.y);
      return;
    }
    const scale = Math.min(1, JOYSTICK_MAX_DISTANCE / distance);
    this.joystickVector = { x: (dx / distance) * scale, y: (dy / distance) * scale };
    this.joystickKnob.setPosition(
      this.joystickBase.x + dx * scale,
      this.joystickBase.y + dy * scale,
    );
  }

  updateAimJoystick(pointer) {
    if (!this.aimJoystickUi.visible) return;
    const dx = pointer.x - this.aimJoystickBase.x;
    const dy = pointer.y - this.aimJoystickBase.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 8) {
      this.aimJoystickVector = { x: 0, y: 0 };
      this.aimJoystickKnob.setPosition(this.aimJoystickBase.x, this.aimJoystickBase.y);
      return;
    }
    const scale = Math.min(1, JOYSTICK_MAX_DISTANCE / distance);
    this.aimJoystickVector = { x: (dx / distance) * scale, y: (dy / distance) * scale };
    this.aimDirection = { x: dx / distance, y: dy / distance };
    this.aimJoystickKnob.setPosition(
      this.aimJoystickBase.x + dx * scale,
      this.aimJoystickBase.y + dy * scale,
    );
    this.updateAimFromDirection();
  }

  resetJoystick() {
    this.joystickPointerId = null;
    this.joystickVector = { x: 0, y: 0 };
    if (this.joystickBase && this.joystickKnob) {
      this.joystickKnob.setPosition(this.joystickBase.x, this.joystickBase.y);
    }
  }

  resetAimJoystick() {
    this.aimJoystickPointerId = null;
    this.aimJoystickVector = { x: 0, y: 0 };
    if (this.aimJoystickBase && this.aimJoystickKnob) {
      this.aimJoystickKnob.setPosition(this.aimJoystickBase.x, this.aimJoystickBase.y);
    }
  }

  resetMobileControls() {
    this.resetJoystick();
    this.resetAimJoystick();
    this.firePointerId = null;
  }

  setMobileControlsVisible(visible) {
    this.joystickUi?.setVisible(visible);
    this.aimJoystickUi?.setVisible(visible);
    this.reloadButton?.setVisible(visible);
  }

  createShopUi() {
    this.shopUi = this.add.container(0, 0).setScrollFactor(0).setDepth(30).setVisible(false);
    this.shopShade = this.add.rectangle(0, 0, 1, 1, 0x020611, 0.34).setOrigin(0);
    this.shopPanel = this.add.rectangle(0, 0, 1, 1, 0x10253d, 0.96).setOrigin(0.5).setStrokeStyle(3, 0x6eafdf);
    this.shopTitle = this.add.text(0, 0, '商店', { fontFamily: 'system-ui, sans-serif', fontSize: '26px', color: '#eaf7ff', fontStyle: 'bold' }).setOrigin(0.5);
    this.shopPreview = this.add.container(0, 0);
    this.shopDetailTitle = this.add.text(0, 0, '', { fontFamily: 'system-ui, sans-serif', fontSize: '23px', color: '#fff1b0', fontStyle: 'bold' });
    this.shopDetailText = this.add.text(0, 0, '', { fontFamily: 'system-ui, sans-serif', fontSize: '16px', color: '#d9e9f7', wordWrap: { width: 360 } });
    this.shopPriceText = this.add.text(0, 0, '', { fontFamily: 'system-ui, sans-serif', fontSize: '18px', color: '#ffd35a', fontStyle: 'bold' }).setOrigin(1, 0.5);
    this.shopStatusText = this.add.text(0, 0, '', { fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#ffb4b4' });
    this.buyButton = this.add.rectangle(0, 0, 100, 42, 0x328f62).setStrokeStyle(2, 0xb8f5cb).setInteractive({ useHandCursor: true });
    this.buyButtonText = this.add.text(0, 0, '购买', { fontFamily: 'system-ui, sans-serif', fontSize: '17px', color: '#f4fff6' }).setOrigin(0.5);
    this.exitButton = this.add.rectangle(0, 0, 100, 42, 0x6c4c5c).setStrokeStyle(2, 0xf1b6c8).setInteractive({ useHandCursor: true });
    this.exitButtonText = this.add.text(0, 0, '退出', { fontFamily: 'system-ui, sans-serif', fontSize: '17px', color: '#fff5f8' }).setOrigin(0.5);
    this.shopUi.add([this.shopShade, this.shopPanel, this.shopTitle, this.shopPreview, this.shopDetailTitle, this.shopDetailText, this.shopPriceText, this.shopStatusText, this.buyButton, this.buyButtonText, this.exitButton, this.exitButtonText]);

    this.shopCards = shopProducts.map((product) => {
      const background = this.add.rectangle(0, 0, 220, 54, 0x1b3855).setStrokeStyle(2, 0x4d789c).setInteractive({ useHandCursor: true });
      const label = this.add.text(0, 0, `${product.name}\n${product.price} 金`, { fontFamily: 'system-ui, sans-serif', fontSize: '14px', color: '#e9f5ff', align: 'center' }).setOrigin(0.5);
      this.shopUi.add([background, label]);
      return { product, background, label };
    });
    this.updateShopLayout();
    this.selectProduct(shopProducts[0].id);
  }

  updateShopLayout() {
    if (!this.shopUi) return;
    const compact = this.viewWidth < 620;
    const margin = compact ? 12 : 32;
    const width = Math.min(compact ? 560 : 1040, Math.max(280, this.viewWidth - margin * 2));
    const height = Math.min(compact ? 620 : 680, Math.max(compact ? 420 : 460, this.viewHeight - margin * 2));
    const left = (this.viewWidth - width) / 2;
    const top = (this.viewHeight - height) / 2;
    const cardGap = compact ? 6 : 12;
    const cardColumns = compact ? 2 : 4;
    const cardHeight = compact ? 50 : 54;
    const cardRowGap = compact ? 6 : 12;
    const cardRows = Math.ceil(this.shopCards.length / cardColumns);
    const denseCompactShop = compact && cardRows > 4;
    const cardsTop = top + 78;
    const cardsBottom = cardsTop + cardRows * cardHeight + (cardRows - 1) * cardRowGap;
    const contentTop = cardsBottom + (compact ? 18 : 24);
    const cardWidth = (width - 40 - cardGap * (cardColumns - 1)) / cardColumns;
    const cardFontSize = compact ? '11px' : '14px';
    this.shopShade.setPosition(0, 0).setSize(this.viewWidth, this.viewHeight).setScale(1);
    this.shopPanel.setPosition(this.viewWidth / 2, this.viewHeight / 2).setSize(width, height).setScale(1);
    this.shopTitle.setPosition(this.viewWidth / 2, top + 28);
    this.shopCards.forEach((card, index) => {
      const column = index % cardColumns;
      const row = Math.floor(index / cardColumns);
      const x = left + 20 + cardWidth / 2 + column * (cardWidth + cardGap);
      const y = cardsTop + row * (cardHeight + cardRowGap);
      card.background.setPosition(x, y).setDisplaySize(cardWidth, cardHeight);
      card.label.setPosition(x, y).setFontSize(cardFontSize);
    });
    if (compact) {
      this.shopPreview.setPosition(left + width / 2, contentTop + (denseCompactShop ? 30 : 52)).setScale(0.55);
      this.shopDetailTitle.setPosition(left + width / 2, contentTop + (denseCompactShop ? 72 : 96)).setOrigin(0.5, 0).setFontSize(denseCompactShop ? '20px' : '23px');
      this.shopDetailText.setPosition(left + width / 2, contentTop + (denseCompactShop ? 106 : 130)).setOrigin(0.5, 0).setAlign('center').setFontSize(denseCompactShop ? '14px' : '16px').setWordWrapWidth(width - 32);
      this.shopStatusText.setPosition(left + width / 2, top + height - 96).setOrigin(0.5, 0).setAlign('center');
    } else {
      this.shopPreview.setPosition(left + width * 0.25, top + height * 0.62).setScale(0.9);
      this.shopDetailTitle.setPosition(left + width * 0.5, contentTop).setOrigin(0, 0).setFontSize('23px');
      this.shopDetailText.setPosition(left + width * 0.5, contentTop + 45).setOrigin(0, 0).setAlign('left').setFontSize('16px').setWordWrapWidth(Math.max(180, width * 0.42));
      this.shopStatusText.setPosition(left + width * 0.5, top + height - 92).setOrigin(0, 0).setAlign('left');
    }
    this.shopPriceText.setPosition(left + width - 24, top + height - 58);
    const buttonY = top + height - 44;
    const buyX = compact ? left + width / 2 - 52 : left + 88;
    const exitX = compact ? left + width / 2 + 52 : left + 208;
    this.buyButton.setPosition(buyX, buttonY).setDisplaySize(compact ? 92 : 104, compact ? 38 : 44);
    this.buyButtonText.setPosition(buyX, buttonY);
    this.exitButton.setPosition(exitX, buttonY).setDisplaySize(compact ? 92 : 104, compact ? 38 : 44);
    this.exitButtonText.setPosition(exitX, buttonY);
  }

  selectProduct(id) {
    this.selectedProduct = shopProducts.find((product) => product.id === id) ?? shopProducts[0];
    const alreadyOwned = weapons[id] && this.ownedWeapons.has(id);
    this.shopStatusText.setText(alreadyOwned ? '这把武器已经购买过，不能重复购买' : '');
    this.shopDetailTitle.setText(this.selectedProduct.name);
    this.shopDetailText.setText(this.selectedProduct.description);
    this.shopPriceText.setText(`价格：${this.selectedProduct.price} 金`);
    this.shopCards.forEach((card) => {
      const owned = weapons[card.product.id] && this.ownedWeapons.has(card.product.id);
      card.background.setFillStyle(card.product.id === id ? 0x2c638f : (owned ? 0x35533f : 0x1b3855));
    });
    this.createProductPreview(this.selectedProduct.id);
  }

  createProductPreview(id) {
    this.shopPreview.removeAll(true);
    if (id === 'medkit' || id === 'healthGem') {
      const kitColor = id === 'healthGem' ? 0xffd86b : 0xf0f3f5;
      const crossColor = id === 'healthGem' ? 0x4c83d4 : 0xd94a52;
      const kit = this.add.rectangle(0, 0, 100, 72, kitColor).setStrokeStyle(3, 0xb5c4cc);
      const crossV = this.add.rectangle(0, 0, 18, 52, crossColor);
      const crossH = this.add.rectangle(0, 0, 52, 18, crossColor);
      this.shopPreview.add([kit, crossV, crossH]);
    } else if (id === 'radar') {
      const radar = this.add.circle(0, 0, 48, 0x1c5d82).setStrokeStyle(4, 0x8dd1ff);
      const ring = this.add.arc(0, 0, 34, 0, 360, false, 0x7ee7ff, 0.8).setStrokeStyle(3, 0x7ee7ff);
      const sweep = this.add.line(0, 0, 0, 0, 35, -28, 0x8fffe4).setLineWidth(4);
      this.shopPreview.add([radar, ring, sweep]);
    } else if (id === 'magnet') {
      const magnetLeft = this.add.rectangle(-20, 0, 18, 60, 0xd84d61).setStrokeStyle(3, 0xffb4bd);
      const magnetRight = this.add.rectangle(20, 0, 18, 60, 0x4c83d4).setStrokeStyle(3, 0x9bc8ff);
      const magnetBridge = this.add.arc(0, 0, 30, 180, 360, false, 0xffffff, 0).setStrokeStyle(10, 0xffffff);
      this.shopPreview.add([magnetLeft, magnetRight, magnetBridge]);
    } else {
      const visual = WEAPON_VISUALS[id] ?? WEAPON_VISUALS.pistol;
      const preview = this.add.image(0, 0, visual.textureKey)
        .setOrigin(0.5)
        .setFlipX(visual.flipSourceX);
      preview.setDisplaySize(visual.previewWidth, visual.previewWidth * preview.height / preview.width);
      this.shopPreview.add(preview);
    }
    this.shopPreview.setScale(this.viewWidth < 520 ? 0.65 : 0.9);
  }

  openShop() {
    if (!this.playerAlive || !this.playerNearMerchant()) return;
    this.shopOpen = true;
    this.shopUi.setVisible(true);
    this.setWeaponInventoryVisible(false);
    this.shopPrompt.setVisible(false);
    this.restButton.setVisible(false);
    this.setMobileControlsVisible(false);
    // 商店打开期间冻结游戏，关闭时恢复。
    this.freezeGameplay();
    this.updateShopLayout();
  }

  closeShop() {
    this.shopOpen = false;
    this.shopUi.setVisible(false);
    this.unfreezeGameplay();
    this.setWeaponInventoryVisible(this.playerAlive && this.menuMode === null);
    this.restButton.setVisible(this.roundState === 'rest' && this.playerAlive);
    this.setMobileControlsVisible(this.deviceMode === 'mobile' && this.playerAlive);
    this.updateShopPrompt();
  }

  purchaseSelectedProduct() {
    const product = this.selectedProduct;
    if (weapons[product.id] && this.ownedWeapons.has(product.id)) {
      this.shopStatusText.setText('这把武器已经购买过，不能重复购买');
      return;
    }
    if (product.id === 'radar' && this.radarOwned) {
      this.shopStatusText.setText('雷达已经装备，永久生效');
      return;
    }
    if (product.id === 'magnet' && this.magnetOwned) {
      this.shopStatusText.setText('吸铁石已经装备，永久生效');
      return;
    }
    if (!this.cheatMode && this.money < product.price) {
      this.shopStatusText.setText('金钱不足');
      this.playAudioEffect('denied');
      return;
    }
    if (!this.cheatMode) {
      this.money -= product.price;
    }
    this.playAudioEffect('purchase');
    if (product.id === 'medkit') {
      this.playerHealth = this.playerMaxHealth;
      this.updateHealthText();
      this.shopStatusText.setText('医疗包已使用，生命值回满');
    } else if (product.id === 'healthGem') {
      this.playerMaxHealth += 1;
      this.playerHealth = this.playerMaxHealth;
      this.updateHealthText();
      this.shopStatusText.setText(`血量宝已使用，生命上限提升至${this.playerMaxHealth}`);
    } else if (product.id === 'radar') {
      this.radarOwned = true;
      this.shopStatusText.setText('雷达已装备，永久生效');
    } else if (product.id === 'magnet') {
      this.magnetOwned = true;
      this.shopStatusText.setText('吸铁石已装备，永久生效');
    } else {
      this.ownedWeapons.add(product.id);
      this.weaponAmmo.set(product.id, weapons[product.id].capacity);
      this.weaponReloadUntil.set(product.id, 0);
      this.switchWeapon(product.id);
      this.updateWeaponInventory();
      this.setWeaponInventoryVisible(true);
      this.shopStatusText.setText(`已装备${product.name}`);
    }
    this.updateMoneyText();
  }

  createHitFeedback(x, y, damage, color = 0xffbd45, heavy = false) {
    const safeDamage = Math.max(0, damage ?? 0);
    this.createImpactSparks(x, y, color, heavy ? 1.35 : 1);
    if (safeDamage > 0) this.createDamageNumber(x, y, safeDamage, color, heavy);
    this.playAudioEffect(heavy ? 'heavyHit' : 'hit');
    this.triggerCombatShake(heavy ? 105 : 70, heavy ? 0.0055 : 0.0032);
    this.triggerHitStop(heavy ? HIT_STOP_HEAVY_DURATION : HIT_STOP_NORMAL_DURATION);
  }

  createDamageNumber(x, y, damage, color, heavy = false) {
    const value = Number.isInteger(damage) ? damage : damage.toFixed(1);
    const label = this.add.text(
      x + Phaser.Math.Between(-9, 9),
      y - Phaser.Math.Between(20, 28),
      `-${value}`,
      {
        fontFamily: 'system-ui, sans-serif',
        fontSize: heavy ? '22px' : '17px',
        color: `#${color.toString(16).padStart(6, '0')}`,
        stroke: '#230b12',
        strokeThickness: heavy ? 5 : 4,
        fontStyle: 'bold',
      },
    ).setOrigin(0.5).setDepth(18).setScale(0.72);
    this.tweens.add({
      targets: label,
      y: label.y - (heavy ? 46 : 34),
      alpha: 0,
      scale: heavy ? 1.18 : 1,
      duration: DAMAGE_NUMBER_LIFETIME,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  createImpactSparks(x, y, color = 0xffbd45, intensity = 1) {
    const spark = this.add.graphics().setPosition(x, y).setDepth(12);
    spark.lineStyle(3 + intensity, color, 1);
    const rayCount = Math.max(
      4,
      Math.round(MOBILE_QUALITY_PROFILES[mobileQualityTier].sparkRays * (intensity > 1 ? 1.4 : 1)),
    );
    for (let index = 0; index < rayCount; index += 1) {
      const angle = (Math.PI * 2 * index) / rayCount;
      const length = (index % 2 === 0 ? 20 : 13) * intensity;
      spark.lineBetween(0, 0, Math.cos(angle) * length, Math.sin(angle) * length);
    }
    const flash = this.add.circle(x, y, 7 * intensity, 0xffffd0).setDepth(13);
    this.tweens.add({
      targets: [spark, flash],
      alpha: 0,
      scale: 1.45 + intensity * 0.12,
      duration: 260,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        spark.destroy();
        flash.destroy();
      },
    });
  }

  update() {
    this.updateMobileRenderQuality();
    if (this.deviceMode === 'mobile') this.updateAimFromDirection();
    this.updateAimGuide();
    if (this.pauseOpen) return;
    if (this.updateHitStop()) return;
    this.finishPlayerReload();
    let axis = this.deviceMode === 'mobile'
      ? this.joystickVector
      : {
        x: Number(controls.right) - Number(controls.left),
        y: Number(controls.down) - Number(controls.up),
      };
    if (this.storyPhase === 'tunnelChase' && this.playerAlive && !this.storyJumpscareActive) {
      // 隧道追逐自动向深处奔跑，仍可按住左键回头、上下键躲避障碍。
      axis = { x: axis.x < 0 ? axis.x : 1, y: axis.y };
    }
    const canMove = this.playerAlive && !this.pauseOpen && !this.shopOpen &&
      !this.storyPlayerFrozen &&
      (this.roundState === 'active' || this.roundState === 'rest');
    const canFire = this.playerAlive && !this.pauseOpen && !this.shopOpen &&
      !this.storyPlayerFrozen &&
      this.roundState === 'active';
    if (canMove && (axis.x !== 0 || axis.y !== 0)) {
      const length = Math.hypot(axis.x, axis.y);
      this.player.body.setAcceleration((axis.x / length) * PLAYER_ACCELERATION, (axis.y / length) * PLAYER_ACCELERATION);
    } else {
      this.player.body.setAcceleration(0, 0);
    }

    // 半自动武器（手枪）在电脑端只能点击点射，按住不会连发。
    const currentWeapon = weapons[this.player.weaponId];
    const holdToFire = !currentWeapon.semiAuto || this.deviceMode === 'mobile';
    if ((this.fireInputHeld || this.aimJoystickPointerId !== null) && canFire && holdToFire) {
      this.firePlayerBullet();
    }
    if (this.roundState === 'active') this.updateRound();
    this.updatePlayerGun();
    if (this.roundState === 'active') {
      this.updateEnemies();
      this.updateBullets();
    }
    if (this.roundState !== 'menu' && this.roundState !== 'instructions') this.updateCoins();
    this.updateRadar();
    this.updateShopPrompt();
    this.updateWeaponText();
    this.updateStoryMode();
    this.updateFleshProximityWarning();
    this.pauseButton.setVisible(this.deviceMode === 'mobile' && this.playerAlive && this.menuMode === null && !this.shopOpen);
    this.updateHeartbeat();
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#081122',
  render: {
    antialias: MOBILE_QUALITY_PROFILES[mobileQualityTier].antialias,
    antialiasGL: true,
    powerPreference: isMobileHardware ? 'low-power' : 'high-performance',
  },
  input: {
    // Mobile can use movement, aiming, and inventory selection simultaneously.
    activePointers: 3,
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: MainScene,
});
