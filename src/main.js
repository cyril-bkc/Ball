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
const PLAYER_SHOT_INTERVAL = 1200;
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
const controls = { up: false, left: false, down: false, right: false };
const gameElement = document.querySelector('#game');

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
    capacity: Infinity,
    fireInterval: PLAYER_SHOT_INTERVAL,
    reloadTime: 0,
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
    description: '每次射击消耗一发，伤害20点，装弹1秒；子弹最多穿透3名敌人。',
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
    this.enemyKillCount = 0;
    this.fireInputHeld = false;
    this.shopOpen = false;
    this.radarOwned = false;
    this.magnetOwned = false;
    this.menuMode = 'main';
    this.deviceMode = 'computer';
    this.pauseOpen = false;
    this.pauseStartedAt = 0;
    this.healthWarningActive = false;
    this.nextHeartbeatAt = 0;
    this.joystickPointerId = null;
    this.joystickVector = { x: 0, y: 0 };
    this.aimJoystickPointerId = null;
    this.aimJoystickVector = { x: 0, y: 0 };
    this.aimDirection = { x: 1, y: 0 };
    this.firePointerId = null;
    this.aimGuideRedUntil = 0;
    this.aimGuideFlashAngles = null;
    this.ownedWeapons = new Set(['pistol']);
    this.weaponAmmo = new Map([['pistol', Infinity]]);
    this.weaponReloadUntil = new Map([['pistol', 0]]);
    this.inventoryWeaponIds = [];
    this.selectedProduct = shopProducts[0];
    this.merchantX = this.mapWidth / 2;
    this.merchantY = this.mapHeight / 2;

    this.createPlayer();
    this.bullets = this.physics.add.group();
    this.enemies = this.physics.add.group();
    this.coins = this.physics.add.group();
    this.createWalls();
    this.createAimGuide();
    this.createMerchantShop();
    this.createHud();
    this.createWeaponInventory();
    this.updateWeaponInventory();
    this.createKillMilestoneUi();
    this.createShopUi();
    this.createRadarUi();
    this.createJoystickUi();
    this.createStartMenu();
    this.createPauseUi();

    this.physics.add.collider(this.player, this.walls);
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
    this.player.ammo = Infinity;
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
    this.healthText = this.add.text(18, 14, '', textStyle).setScrollFactor(0).setDepth(20);
    this.moneyText = this.add.text(18, 42, '', textStyle).setScrollFactor(0).setDepth(20);
    this.weaponText = this.add.text(18, 70, '', {
      ...textStyle,
      fontSize: '16px',
      color: '#d8e8ff',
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
    this.restButton.setPosition(this.viewWidth - 110, 48);
    this.pauseButton.setPosition(this.viewWidth - 38, 34);
    this.healthWarningOverlay.setSize(this.viewWidth, this.viewHeight);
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
    this.playerGun
      .setPosition(this.player.x, this.player.y)
      .setRotation(angle)
      // Keep the side-view weapon upright while it rotates toward the left.
      .setFlipY(aimingLeft);
    this.updateReloadLabel(this.playerReloadText, this.player.x, this.player.y, this.player.reloadUntil);
  }

  isPrimaryPointer(pointer) {
    const nativeEvent = pointer.event;
    return pointer.pointerType === 'touch' || pointer.button === 0 ||
      nativeEvent?.button === 0 || nativeEvent?.which === 1;
  }

  handlePointerDown(pointer) {
    this.updateAim(pointer);
    if (this.pauseOpen) {
      if (this.deviceMode === 'mobile' && this.isPrimaryPointer(pointer) &&
        Phaser.Geom.Rectangle.Contains(this.pauseReturnButton.getBounds(), pointer.x, pointer.y)) {
        this.togglePause();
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
      }
      return;
    }
    if (this.menuMode === 'main') {
      if (!this.isPrimaryPointer(pointer)) return;
      if (Phaser.Geom.Rectangle.Contains(this.startGameButton.getBounds(), pointer.x, pointer.y)) {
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
    if (now < this.player.nextShotAt) return false;
    if (now < this.player.reloadUntil) return false;
    if (Number.isFinite(weapon.capacity) && this.player.ammo <= 0) {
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
      });
    }
    this.aimGuideFlashAngles = shotAngles;
    this.aimGuideRedUntil = now + AIM_GUIDE_FLASH_DURATION;
    this.playAudioEffect('gunshot');

    if (Number.isFinite(weapon.capacity)) {
      this.player.ammo -= 1;
      if (this.player.ammo === 0) {
        this.player.reloadUntil = now + weapon.reloadTime;
        if (weapon.reloadTime > 0) this.playAudioEffect('reload');
      }
    }
    this.player.nextShotAt = now + weapon.fireInterval;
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
    this.roundState = 'active';
    this.roundStartedAt = this.time.now;
    this.nextEnemySpawnAt = this.time.now + 1000;
    this.spawnedEnemyTotal = 0;
    this.player.nextShotAt = this.time.now;
    this.restButton.setVisible(false);
    this.setMobileControlsVisible(this.deviceMode === 'mobile');
    this.updateRoundText(ROUND_DURATION);
    this.updateShopPrompt();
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
    gameElement.focus();
  }

  resetRunState() {
    this.clearCombatObjects();
    this.clearCoins();
    this.pauseOpen = false;
    this.pauseStartedAt = 0;
    this.time.paused = false;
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
    this.weaponAmmo = new Map([['pistol', Infinity]]);
    this.weaponReloadUntil = new Map([['pistol', 0]]);
    this.fireInputHeld = false;
    this.healthWarningActive = false;
    this.nextHeartbeatAt = 0;
    this.player.weaponId = 'pistol';
    this.player.ammo = Infinity;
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

  showMainMenu() {
    this.menuMode = 'main';
    this.menuUi.setVisible(true);
    this.instructionsUi.setVisible(false);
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
    this.selectDeviceMode(this.deviceMode);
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
    this.menuStatusText = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '14px',
      color: '#ffb4b4',
      align: 'center',
      wordWrap: { width: 360 },
    }).setOrigin(0.5);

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
      'W / A / S / D：移动\n鼠标左键或手机点击：向指针方向射击\n\n每回合持续60秒，敌人会从地图外刷新并追击。\n击败敌人可获得金币，靠近商店可购买武器和装备。\n回合结束后点击右上角“结束休息”进入下一回合。\n\n秘籍：K 键消灭当前回合敌人并结束回合；M 键增加10金币。',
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
      this.enterGameButton,
      this.enterGameButtonText,
    ]);
    this.menuUi.add([
      this.menuBackground,
      this.menuShade,
      this.menuTitle,
      this.menuSubtitle,
      this.startGameButton,
      this.startGameButtonText,
      this.exitGameButton,
      this.exitGameButtonText,
      this.menuStatusText,
      this.instructionsUi,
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
    this.pauseUi.add([
      this.pauseShade,
      this.pausePanel,
      this.pauseTitle,
      this.pauseText,
      this.pauseHint,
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
    this.pauseHint.setPosition(width / 2, panelTop + panelHeight - 76);
    this.pauseReturnButton.setPosition(width / 2, panelTop + panelHeight - 40).setDisplaySize(190, 48);
    this.pauseReturnButtonText.setPosition(width / 2, panelTop + panelHeight - 40);
  }

  getInstructionText() {
    const controlRules = this.deviceMode === 'mobile'
      ? '左下角移动摇杆：控制前后左右\n右下角瞄准摇杆：控制面向方向并自动射击\n点击下方武器缩略图：切换已拥有武器'
      : 'W / A / S / D：移动\n鼠标左键：向指针方向射击\n数字键1-4或鼠标滚轮：切换已拥有武器';
    const commonRules = `${controlRules}\n\n每回合持续60秒，敌人会从地图外刷新并追击。\n击败敌人可获得金币，靠近商店可购买武器和装备。\n回合结束后点击右上角“结束休息”进入下一回合。`;
    const cheatRules = '\n\n秘籍：K 键消灭当前回合敌人并结束回合；M 键增加10金币。';
    return commonRules + (this.deviceMode === 'computer' ? cheatRules : '');
  }

  togglePause() {
    if (this.pauseOpen) {
      const pausedDuration = Math.max(0, this.time.now - this.pauseStartedAt);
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
      this.pauseStartedAt = 0;
      this.pauseOpen = false;
      this.pauseUi.setVisible(false);
      this.time.paused = false;
      this.physics.world.resume();
      this.setMobileControlsVisible(this.deviceMode === 'mobile' && this.playerAlive && !this.shopOpen);
      this.pauseButton.setVisible(this.deviceMode === 'mobile' && this.playerAlive && !this.shopOpen);
      gameElement.focus();
      return;
    }
    if (!this.playerAlive || this.shopOpen || this.menuMode !== null ||
      (this.roundState !== 'active' && this.roundState !== 'rest')) return;
    this.pauseOpen = true;
    clearKeys();
    this.fireInputHeld = false;
    this.resetMobileControls();
    this.setMobileControlsVisible(false);
    this.pauseButton.setVisible(false);
    this.pauseText.setText(this.getInstructionText());
    this.pauseHint.setText(this.deviceMode === 'mobile' ? '点击下方“返回游戏”继续' : '再次按 Esc 返回游戏');
    this.pauseReturnButton.setVisible(this.deviceMode === 'mobile');
    this.pauseReturnButtonText.setVisible(this.deviceMode === 'mobile');
    this.pauseUi.setVisible(true);
    this.updatePauseLayout();
    this.pauseStartedAt = this.time.now;
    this.time.paused = true;
    this.physics.world.pause();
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
    this.menuStatusText.setPosition(width / 2, height - 48).setWordWrapWidth(Math.min(420, width - 32));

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
      } else if (this.playerAlive && Phaser.Math.Distance.Between(bullet.x, bullet.y, this.player.x, this.player.y) <= BULLET_RADIUS + PLAYER_RADIUS) {
        this.onEnemyBulletHitPlayer(bullet);
      }
    });
  }

  onPlayerBulletHitEnemy(bullet, enemy) {
    if (!bullet.active || !enemy.active) return;
    if (bullet.hitEnemies.has(enemy)) return;
    bullet.hitEnemies.add(enemy);
    this.createImpactSparks(enemy.x, enemy.y);
    this.cameras.main.shake(90, 0.0035);
    enemy.health -= bullet.damage ?? 1;
    if (enemy.health <= 0) this.destroyEnemy(enemy, true);
    bullet.remainingHits -= 1;
    if (bullet.remainingHits <= 0) bullet.destroy();
  }

  onEnemyBulletHitPlayer(bullet) {
    if (!bullet.active || !this.playerAlive) return;
    bullet.destroy();
    this.playerHealth = Math.max(0, this.playerHealth - (bullet.damage ?? 1));
    this.createImpactSparks(this.player.x, this.player.y, 0xff7777);
    this.updateHealthText();
    if (this.playerHealth === 0) this.endPlayerLife();
  }

  destroyEnemy(enemy, dropCoin) {
    enemy.body.setVelocity(0, 0);
    if (dropCoin) {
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
    this.moneyText.setText(`金钱 ${this.money}`);
  }

  updateWeaponText() {
    const weapon = weapons[this.player.weaponId];
    const ammo = Number.isFinite(weapon.capacity) ? `${this.player.ammo}/${weapon.capacity}` : '∞';
    const isReloading = this.time.now < this.player.reloadUntil;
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
      }
    } catch (error) {
      // Audio is an enhancement; unsupported browser audio must not stop the game.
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
    this.updateShopLayout();
  }

  closeShop() {
    this.shopOpen = false;
    this.shopUi.setVisible(false);
    this.setWeaponInventoryVisible(this.playerAlive && this.menuMode === null);
    this.restButton.setVisible(this.roundState === 'rest' && this.playerAlive);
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
    if (this.money < product.price) {
      this.shopStatusText.setText('金钱不足');
      this.playAudioEffect('denied');
      return;
    }
    this.money -= product.price;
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

  createImpactSparks(x, y, color = 0xffbd45) {
    const spark = this.add.graphics().setPosition(x, y).setDepth(12);
    spark.lineStyle(3, color, 1);
    for (let index = 0; index < 10; index += 1) {
      const angle = (Math.PI * 2 * index) / 10;
      const length = index % 2 === 0 ? 20 : 13;
      spark.lineBetween(0, 0, Math.cos(angle) * length, Math.sin(angle) * length);
    }
    const flash = this.add.circle(x, y, 6, 0xffffd0).setDepth(13);
    this.tweens.add({
      targets: [spark, flash],
      alpha: 0,
      scale: 1.45,
      duration: 260,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        spark.destroy();
        flash.destroy();
      },
    });
  }

  update() {
    if (this.deviceMode === 'mobile') this.updateAimFromDirection();
    this.updateAimGuide();
    if (this.pauseOpen) return;
    const axis = this.deviceMode === 'mobile'
      ? this.joystickVector
      : {
        x: Number(controls.right) - Number(controls.left),
        y: Number(controls.down) - Number(controls.up),
      };
    const canMove = this.playerAlive && !this.pauseOpen && !this.shopOpen &&
      (this.roundState === 'active' || this.roundState === 'rest');
    const canFire = this.playerAlive && !this.pauseOpen && !this.shopOpen && this.roundState === 'active';
    if (canMove && (axis.x !== 0 || axis.y !== 0)) {
      const length = Math.hypot(axis.x, axis.y);
      this.player.body.setAcceleration((axis.x / length) * PLAYER_ACCELERATION, (axis.y / length) * PLAYER_ACCELERATION);
    } else {
      this.player.body.setAcceleration(0, 0);
    }

    if ((this.fireInputHeld || this.aimJoystickPointerId !== null) && canFire) {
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
    this.pauseButton.setVisible(this.deviceMode === 'mobile' && this.playerAlive && this.menuMode === null && !this.shopOpen);
    this.updateHeartbeat();
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#081122',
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
