import * as THREE from 'three';
import { SKY_THEMES, SANDBOX_BLOCKS, AVATAR_EMOTES } from '@/data/shopItems';
import { OBBY_TOTAL_STAGES } from '@/data/levelsConfig';
import { ALL_GAME_MODES } from '@/data/extraGamesConfig';
import { ProceduralTextures } from './ProceduralTextures';
import { AudioSynth } from './AudioSynth';
import { ParticleSystem } from './ParticleSystem';
import { CollisionSystem } from '../physics/CollisionSystem';
import { PhysicsEngine } from '../physics/PhysicsEngine';
import { CharacterController } from '../physics/CharacterController';
import { BlockyAvatar } from '../entities/BlockyAvatar';
import { AIBotPlayers } from '../entities/AIBotPlayers';
import { HubPlaza } from '../worlds/HubPlaza';
import { ObbyLevels } from '../worlds/ObbyLevels';
import { SandboxBuilder } from '../worlds/SandboxBuilder';
import { LavaSurvival } from '../worlds/LavaSurvival';
import { CoinTycoon } from '../worlds/CoinTycoon';
import { ColorBlockWorld } from '../worlds/ColorBlockWorld';
import { GlassBridgeWorld } from '../worlds/GlassBridgeWorld';
import { TowerClimbWorld } from '../worlds/TowerClimbWorld';
import { CoinRushWorld } from '../worlds/CoinRushWorld';
import { LaserArenaWorld } from '../worlds/LaserArenaWorld';
import { MeteorDodgeWorld } from '../worlds/MeteorDodgeWorld';
import { IceSlalomWorld } from '../worlds/IceSlalomWorld';
import { MazeEscapeWorld } from '../worlds/MazeEscapeWorld';
import { SkyDropperWorld } from '../worlds/SkyDropperWorld';
import { BotRaceWorld } from '../worlds/BotRaceWorld';

const EXTRA_WORLD_CONSTRUCTORS = {
  colorblock: ColorBlockWorld,
  glassbridge: GlassBridgeWorld,
  towerclimb: TowerClimbWorld,
  coinrush: CoinRushWorld,
  laserarena: LaserArenaWorld,
  meteordodge: MeteorDodgeWorld,
  iceslalom: IceSlalomWorld,
  mazeescape: MazeEscapeWorld,
  skydropper: SkyDropperWorld,
  botrace: BotRaceWorld,
};

/**
 * Central 3D Game Scene Manager
 * Connects Renderer, Lighting, Textures, Audio, Particles, Physics,
 * CharacterController, BlockyAvatar, AI Bots & all 15 Playable 3D Worlds.
 */
export class ThreeSceneManager {
  constructor(container, initialSaveData, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.saveData = initialSaveData;

    this.mode = 'hub';
    this.paused = false;
    this.started = false;
    this.disposed = false;

    this.activeWorld = null;
    this.rafId = null;
    this.lastTime = 0;
    this.portalCooldown = 0;
    this.hudSyncTimer = 0;
    this.leaderboardSyncTimer = 0;

    // Obby speedrun tracking
    this.obbyElapsed = 0;
    this.obbyVictoryClaimed = false;

    // Sandbox UI mirror state
    this.sandboxBuildMode = true;
    this.sandboxSelectedBlock = SANDBOX_BLOCKS[0].id;
    this.sandboxBlockCount = 0;

    // Save mirrors
    this.starCoins = initialSaveData?.starCoins ?? 100;
    this.obbyStage = initialSaveData?.obbyStage ?? 1;
    this.lavaWins = initialSaveData?.lavaWins ?? 0;
    this.tycoonUnlocked = initialSaveData?.tycoonUnlocked ?? ['pad_base'];

    this._initRendererAndScene();
    this._initLightingAndSky();
    this._initSubsystems();
    this._initResizeHandling();

    const s = initialSaveData?.settings || {};
    this.setGraphicsQuality(s.graphics || 'medium');
    this.setSkyTheme(s.skyTheme || 'day');
    this.audio.setSoundEnabled(s.soundEnabled !== false);
    this.audio.setMusicEnabled(Boolean(s.musicEnabled));

    this.switchMode('hub', true);

    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  _initRendererAndScene() {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#93c5fd', 55, 195);

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.18, 360);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);
  }

  _initLightingAndSky() {
    this.textures = new ProceduralTextures();

    this.skyGeo = new THREE.SphereGeometry(260, 20, 14);
    this.skyMat = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(this.skyGeo, this.skyMat);
    this.scene.add(this.skyDome);

    this.ambientLight = new THREE.AmbientLight('#ffffff', 0.7);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight('#e0f2fe', '#334155', 0.45);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fffbeb', 1.15);
    this.sunLight.position.set(26, 46, 22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 135;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
  }

  _initSubsystems() {
    this.audio = new AudioSynth();
    this.particles = new ParticleSystem(this.scene, 360);
    this.collision = new CollisionSystem();

    this.physics = new PhysicsEngine(this.collision, {
      onJump: (pos) => {
        this.audio.playJump();
        this.particles.emitJumpDust(pos);
      },
      onLand: (pos) => {
        this.particles.emitJumpDust(pos);
      },
      onBounce: (pos) => {
        this.audio.playBounce();
        this.particles.emitConfetti(pos, 10);
      },
      onSpeedBoost: (pos) => {
        this.audio.playBoost();
        this.particles.emitCoinSparkle(pos);
        this._emitToast('Hyper Speed Boost!', 'emerald');
      },
      onKnockback: (pos) => {
        this.audio.playFail();
        this.particles.emitBlockPuff(pos, '#ef4444');
      },
      onTileStep: (collider) => {
        if (this.activeWorld?.handleTileStep) {
          this.activeWorld.handleTileStep(collider);
        }
      },
      onHazardHit: (pos, reason) => this._handleHazardHit(pos, reason),
      onCheckpoint: (trigger) => this._handleCheckpoint(trigger),
      onCoin: (trigger) => this._handleCoinPickup(trigger),
      onTrophy: (trigger) => this._handleTrophyTrigger(trigger),
      onPortal: (trigger) => this._handlePortalWalkIn(trigger),
      onTycoonPad: (trigger) => this._handleTycoonPad(trigger),
    });

    this.controller = new CharacterController(
      this.camera,
      this.renderer.domElement,
      this.collision,
      {
        onRespawnRequest: () => this.respawnPlayer(),
        onPauseToggle: () => {
          if (this.callbacks.onPauseToggle) this.callbacks.onPauseToggle();
        },
        onCameraModeChange: (isFirstPerson) => {
          this.playerAvatar.setVisible(!isFirstPerson);
          this._emitToast(isFirstPerson ? 'First-Person Camera' : 'Third-Person Camera', 'sky');
        },
        onViewportClick: (clientX, clientY, button) => {
          if (this.mode === 'sandbox' && this.activeWorld?.handleViewportClick) {
            this.activeWorld.handleViewportClick(
              this.camera,
              this.renderer.domElement,
              clientX,
              clientY,
              button,
              this.controller.position
            );
          }
        },
        onSandboxAction: (action) => {
          if (this.mode === 'sandbox' && this.activeWorld?.performAimAction) {
            this.activeWorld.performAimAction(action, this.camera, this.controller.position);
          }
        },
        onHotbarSelect: (index) => {
          if (this.mode === 'sandbox' && SANDBOX_BLOCKS[index]) {
            this.selectSandboxBlock(SANDBOX_BLOCKS[index].id);
          }
        },
      }
    );

    this.controller.setEnabled(false);

    this.playerAvatar = new BlockyAvatar(this.textures, {
      outfitId: this.saveData?.equippedOutfit || 'classic-sky',
      hatId: this.saveData?.equippedHat || 'none',
      trailId: this.saveData?.equippedTrail || 'none',
      castShadow: true,
    });
    this.scene.add(this.playerAvatar.root);

    this.bots = new AIBotPlayers(this.scene, this.textures);
  }

  _initResizeHandling() {
    this._handleResize = () => {
      if (this.disposed || !this.container) return;
      const w = Math.max(1, this.container.clientWidth || window.innerWidth);
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    window.addEventListener('resize', this._handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this._handleResize);
      this.resizeObserver.observe(this.container);
    }
  }

  startGame() {
    this.started = true;
    this.paused = false;
    this.audio.unlock();
    this.audio.playClick();
    this.controller.setEnabled(true);
  }

  setPaused(isPaused) {
    this.paused = Boolean(isPaused);
    this.controller.setEnabled(this.started && !this.paused);
  }

  syncSaveSnapshot(saveData) {
    this.saveData = saveData;
    this.starCoins = saveData.starCoins ?? this.starCoins;
    this.obbyStage = saveData.obbyStage ?? this.obbyStage;
    this.lavaWins = saveData.lavaWins ?? this.lavaWins;
    this.tycoonUnlocked = saveData.tycoonUnlocked ?? this.tycoonUnlocked;

    this.playerAvatar.applyCustomization({
      outfitId: saveData.equippedOutfit,
      hatId: saveData.equippedHat,
      trailId: saveData.equippedTrail,
    });
  }

  setGraphicsQuality(level = 'medium') {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 820;
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

    if (level === 'low') {
      this.renderer.setPixelRatio(Math.min(rawDpr, 1.0));
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.scene.fog.near = 42;
      this.scene.fog.far = 145;
    } else if (level === 'high') {
      this.renderer.setPixelRatio(Math.min(rawDpr, isMobile ? 1.5 : 2.0));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
      this.scene.fog.near = 68;
      this.scene.fog.far = 235;
    } else {
      this.renderer.setPixelRatio(Math.min(rawDpr, isMobile ? 1.35 : 1.6));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
      this.scene.fog.near = 55;
      this.scene.fog.far = 195;
    }
  }

  setSkyTheme(themeId = 'day') {
    const theme = SKY_THEMES[themeId] || SKY_THEMES.day;
    const skyTex = this.textures.createSkyTexture(
      theme.skyTop,
      theme.skyBottom,
      theme.id === 'night'
    );
    this.skyMat.map = skyTex;
    this.skyMat.needsUpdate = true;

    this.scene.fog.color.set(theme.fogColor);
    this.ambientLight.color.set(theme.ambientColor);
    this.ambientLight.intensity = theme.ambientIntensity;
    this.sunLight.color.set(theme.sunColor);
    this.sunLight.intensity = theme.sunIntensity;
  }

  setSoundEnabled(enabled) {
    this.audio.setSoundEnabled(enabled);
  }

  setMusicEnabled(enabled) {
    this.audio.setMusicEnabled(enabled);
  }

  /**
   * Transitions cleanly between any of the 15 worlds (Hub + 4 Core + 10 New Arcade Games).
   */
  switchMode(newMode, silent = false) {
    const validIds = ALL_GAME_MODES.map((m) => m.id);
    const targetMode = validIds.includes(newMode) ? newMode : 'hub';

    if (this.activeWorld && this.activeWorld.dispose) {
      this.activeWorld.dispose();
      this.activeWorld = null;
    }
    this.collision.clear();
    this.particles.clear();
    this.bots.clear();

    this.mode = targetMode;
    this.portalCooldown = 1.6;
    this.controller.cameraPitch = targetMode === 'skydropper' ? 0.85 : 0.34;
    this.controller.cameraYaw = 0;

    if (targetMode === 'hub') {
      const hub = new HubPlaza(this.scene, this.textures, this.collision);
      this.activeWorld = hub;
      this.physics.setVoidLimit(-20);
      this.controller.spawn(hub.spawnPoint.x, hub.spawnPoint.y, hub.spawnPoint.z, hub.spawnPoint.yaw);
      this.bots.spawnForMode('hub', { count: 11, radius: 17 });
    } else if (targetMode === 'obby') {
      const obby = new ObbyLevels(this.scene, this.textures, this.collision, this.particles, this.obbyStage);
      this.activeWorld = obby;
      this.obbyVictoryClaimed = false;
      const sp = obby.getCheckpointSpawn(this.obbyStage);
      this.physics.setVoidLimit(obby.getVoidYForStage(this.obbyStage));
      this.controller.spawn(sp.x, sp.y, sp.z, sp.yaw);
      this.bots.spawnForMode('obby', { spawnPos: obby.getCheckpointSpawn(1) });
    } else if (targetMode === 'sandbox') {
      const sandbox = new SandboxBuilder(
        this.scene,
        this.textures,
        this.collision,
        this.particles,
        this.audio,
        {
          initialBlocks: this.saveData?.sandboxBlocks || [],
          onSave: (blocks) => {
            if (this.callbacks.onSandboxSave) this.callbacks.onSandboxSave(blocks);
          },
          onBlockCountChange: (count) => {
            this.sandboxBlockCount = count;
            this._emitHudUpdate();
          },
        }
      );
      this.activeWorld = sandbox;
      this.sandboxBuildMode = true;
      this.sandboxSelectedBlock = SANDBOX_BLOCKS[0].id;
      this.sandboxBlockCount = sandbox.getBlockCount();
      this.physics.setVoidLimit(-22);
      const sp = sandbox.getSpawnPoint();
      this.controller.spawn(sp.x, sp.y, sp.z, sp.yaw);
    } else if (targetMode === 'lava') {
      const lava = new LavaSurvival(this.scene, this.textures, this.collision, this.particles, this.audio);
      this.activeWorld = lava;
      this.physics.setVoidLimit(-18);
      this.controller.spawn(lava.spawnPoint.x, lava.spawnPoint.y, lava.spawnPoint.z, lava.spawnPoint.yaw);
      this.bots.spawnForMode('lava', { count: 10, waypoints: lava.getBotWaypoints() });
      lava.startNewRound(false);
    } else if (targetMode === 'tycoon') {
      const tycoon = new CoinTycoon(
        this.scene,
        this.textures,
        this.collision,
        this.particles,
        this.audio,
        this.tycoonUnlocked
      );
      this.activeWorld = tycoon;
      this.physics.setVoidLimit(-20);
      this.controller.spawn(tycoon.spawnPoint.x, tycoon.spawnPoint.y, tycoon.spawnPoint.z, tycoon.spawnPoint.yaw);
    } else if (EXTRA_WORLD_CONSTRUCTORS[targetMode]) {
      const WorldClass = EXTRA_WORLD_CONSTRUCTORS[targetMode];
      const world = new WorldClass(this.scene, this.textures, this.collision, this.particles, this.audio);
      this.activeWorld = world;
      const voidY = typeof world.getVoidY === 'function' ? world.getVoidY() : -16;
      this.physics.setVoidLimit(voidY);
      const sp = typeof world.getSpawnPoint === 'function' ? world.getSpawnPoint() : world.spawnPoint;
      this.controller.spawn(sp.x, sp.y, sp.z, sp.yaw);
    }

    if (!silent) {
      this.audio.playPortal();
      this._emitToast(`Entered ${this._getModeLabel(targetMode)}`, 'sky');
    }

    if (this.callbacks.onModeChange) {
      this.callbacks.onModeChange(targetMode);
    }
    this._emitHudUpdate();
    this._emitLeaderboard();
  }

  _getModeLabel(modeId) {
    const found = ALL_GAME_MODES.find((m) => m.id === modeId);
    return found ? found.label : 'BrickVerse World';
  }

  respawnPlayer() {
    if (!this.activeWorld) return;
    if (this.mode === 'obby') {
      const sp = this.activeWorld.getCheckpointSpawn(this.obbyStage);
      this.physics.setVoidLimit(this.activeWorld.getVoidYForStage(this.obbyStage));
      this.controller.spawn(sp.x, sp.y, sp.z, sp.yaw);
    } else if (typeof this.activeWorld.getSpawnPoint === 'function') {
      const sp = this.activeWorld.getSpawnPoint();
      this.controller.spawn(sp.x, sp.y, sp.z, sp.yaw);
    } else if (this.activeWorld.spawnPoint) {
      const sp = this.activeWorld.spawnPoint;
      this.controller.spawn(sp.x, sp.y, sp.z, sp.yaw);
    }
    this.particles.emitJumpDust(this.controller.position);
  }

  resetObbyRun() {
    this.obbyStage = 1;
    this.obbyElapsed = 0;
    this.obbyVictoryClaimed = false;
    if (this.callbacks.onStageChange) {
      this.callbacks.onStageChange(1, 0);
    }
    if (this.mode === 'obby' && this.activeWorld) {
      this.activeWorld.syncCheckpointVisuals(1);
      this.respawnPlayer();
    } else {
      this.switchMode('obby');
    }
    this._emitToast('Fresh Obby Speedrun Started!', 'sky');
  }

  // --- Gameplay Event Handlers ---

  _handleHazardHit(pos, reason) {
    this.audio.playFail();
    if (reason === 'lava') {
      this.particles.emitLavaSplash(pos);
    }

    if (this.mode === 'lava' && this.activeWorld) {
      this.activeWorld.markPlayerEliminated();
      this._emitToast('Eliminated by Lava! Climb higher next round!', 'coral');
      this.controller.spawn(0, 20.1, 0, Math.PI);
      return;
    }

    if (this.activeWorld?.onPlayerHazard) {
      this.activeWorld.onPlayerHazard();
    }

    this.respawnPlayer();
  }

  _handleCheckpoint(trigger) {
    const data = trigger.userData;
    if (!data) return;

    if (this.mode === 'sandbox' && data.isSandboxCheckpoint && this.activeWorld) {
      this.activeWorld.setCheckpointPosition(data.pos);
      this.audio.playCheckpoint();
      this.particles.emitConfetti(this.controller.position, 16);
      this._emitToast('Sandbox Checkpoint Saved!', 'emerald');
      return;
    }

    if (this.mode === 'obby' && data.stage > this.obbyStage) {
      this.obbyStage = data.stage;
      this.activeWorld.syncCheckpointVisuals(this.obbyStage);
      this.physics.setVoidLimit(this.activeWorld.getVoidYForStage(this.obbyStage));
      this.audio.playCheckpoint();
      this.particles.emitConfetti(this.controller.position, 26);

      const reward = data.reward || 20;
      this._awardCoins(reward);
      if (this.callbacks.onStageChange) {
        this.callbacks.onStageChange(this.obbyStage, reward);
      }
      this._emitToast(`Stage ${data.stage}: ${data.name} (+${reward} StarCoins)`, 'emerald');
      this._emitHudUpdate();
      this._emitLeaderboard();
    }
  }

  _handleCoinPickup(trigger) {
    if (!trigger.active) return;
    trigger.active = false;
    if (trigger.mesh) trigger.mesh.visible = false;

    const val = trigger.userData?.value || 10;
    this.audio.playCoin();
    this.particles.emitCoinSparkle(this.controller.position);
    this._awardCoins(val);
    this._emitToast(`+${val} StarCoins`, 'gold');
  }

  _handleTrophyTrigger(trigger) {
    // Handle goal completion for all 10 Expansion Arcade Games
    if (trigger.userData?.modeFinish && this.activeWorld?.handleGoalReached) {
      const res = this.activeWorld.handleGoalReached();
      if (!res) return;
      this.audio.playVictory();
      this.particles.emitConfetti(this.controller.position, 42);
      if (res.reward) this._awardCoins(res.reward);
      if (res.message) this._emitToast(res.message, 'gold');
      if (res.respawn) this.respawnPlayer();
      this._emitHudUpdate();
      return;
    }

    // Handle Mega Obby Stage 25 Grand Victory
    if (this.mode !== 'obby' || this.obbyVictoryClaimed) return;
    this.obbyVictoryClaimed = true;
    const reward = trigger.userData?.reward || 250;

    this.audio.playVictory();
    this.particles.emitConfetti(this.controller.position, 55);
    if (this.activeWorld?.startVictoryCelebration) {
      this.activeWorld.startVictoryCelebration();
    }

    this._awardCoins(reward);
    const finalTime = Math.max(1, Math.round(this.obbyElapsed));
    if (this.callbacks.onObbyVictory) {
      this.callbacks.onObbyVictory({ timeSeconds: finalTime, reward });
    }
    this._emitToast(`CROWN VICTORY! +${reward} StarCoins!`, 'gold');
  }

  _handleMiniGameEvent(evt) {
    if (!evt) return;
    if (evt.type === 'reward') {
      if (evt.coins) this._awardCoins(evt.coins);
      if (evt.message) this._emitToast(evt.message, evt.tone || 'gold');
    } else if (evt.type === 'toast') {
      this._emitToast(evt.message, evt.tone || 'sky');
    } else if (evt.type === 'hazard') {
      this._handleHazardHit(evt.pos || this.controller.position, evt.reason || 'lava');
    }
  }

  _handlePortalWalkIn(trigger) {
    if (this.portalCooldown > 0) return;
    const targetMode = trigger.userData?.targetMode;
    if (!targetMode) return;

    this.portalCooldown = 1.8;
    if (targetMode === 'shop') {
      this.audio.playClick();
      if (this.callbacks.onOpenShop) this.callbacks.onOpenShop();
      return;
    }

    this.switchMode(targetMode);
  }

  _handleTycoonPad(trigger) {
    if (this.mode !== 'tycoon' || !this.activeWorld?.handlePadStep) return;
    const res = this.activeWorld.handlePadStep(trigger, this.starCoins);
    if (!res) return;

    if (res.action === 'collect') {
      this._awardCoins(res.amount);
      this._emitToast(`Collected +${res.amount} StarCoins from Vault!`, 'gold');
    } else if (res.action === 'unlock') {
      this.starCoins = Math.max(0, this.starCoins - res.cost);
      this.tycoonUnlocked = res.unlockedList;
      if (this.callbacks.onTycoonUnlock) {
        this.callbacks.onTycoonUnlock({
          cost: res.cost,
          unlockedList: res.unlockedList,
          title: res.title,
        });
      }
      this._emitToast(`Unlocked ${res.title}!`, 'emerald');
      if (res.allComplete) {
        this.audio.playVictory();
        this._emitToast('Tycoon Island 100% Complete!', 'gold');
      }
    } else if (res.action === 'insufficient') {
      this._emitToast(`Need ${res.needed} more StarCoins for ${res.title}`, 'coral');
    }
    this._emitHudUpdate();
  }

  _awardCoins(amount) {
    if (!amount || amount <= 0) return;
    this.starCoins += amount;
    if (this.callbacks.onCoinsEarned) {
      this.callbacks.onCoinsEarned(amount);
    }
  }

  _emitToast(message, tone = 'sky') {
    if (this.callbacks.onToast) {
      this.callbacks.onToast(message, tone);
    }
  }

  // --- Public UI Controls API ---

  triggerEmote(emoteId) {
    const spec = AVATAR_EMOTES.find((e) => e.id === emoteId) || AVATAR_EMOTES[0];
    this.audio.playEmote();
    this.controller.playEmote(spec.id, spec.duration);
    this.particles.emitCoinSparkle(this.controller.position);
  }

  toggleCameraView() {
    this.audio.playClick();
    return this.controller.toggleCameraView();
  }

  setMobileJoystick(x, y) {
    this.controller.setMobileJoystick(x, y);
  }

  setMobileSprint(active) {
    this.controller.setMobileSprint(active);
  }

  setMobileJumpHeld(held) {
    this.controller.setMobileJumpHeld(held);
  }

  rotateCameraBy(dx, dy) {
    if (!this.started || this.paused) return;
    this.controller.rotateCamera(dx, dy);
  }

  selectSandboxBlock(blockId) {
    this.sandboxSelectedBlock = blockId;
    if (this.mode === 'sandbox' && this.activeWorld?.setSelectedBlock) {
      this.activeWorld.setSelectedBlock(blockId);
      this.audio.playClick();
      this._emitHudUpdate();
    }
  }

  toggleSandboxBuildMode(forceValue = null) {
    if (this.mode !== 'sandbox' || !this.activeWorld?.setBuildMode) return;
    const next = forceValue !== null ? Boolean(forceValue) : !this.sandboxBuildMode;
    this.sandboxBuildMode = next;
    this.activeWorld.setBuildMode(next);
    this.audio.playClick();
    this._emitToast(next ? 'Build Mode Active' : 'Play Test Mode — Hazards Live!', next ? 'sky' : 'emerald');
    this._emitHudUpdate();
  }

  performSandboxAction(action) {
    if (this.mode !== 'sandbox' || !this.activeWorld?.performAimAction) return;
    this.activeWorld.performAimAction(action, this.camera, this.controller.position);
  }

  sandboxUndo() {
    if (this.mode !== 'sandbox' || !this.activeWorld?.undo) return;
    this.activeWorld.undo();
  }

  sandboxClear() {
    if (this.mode !== 'sandbox' || !this.activeWorld?.clearAll) return;
    this.activeWorld.clearAll(true);
    this.audio.playDelete();
    this._emitToast('Sandbox Baseplate Cleared', 'coral');
  }

  sandboxLoadTemplate() {
    if (this.mode !== 'sandbox' || !this.activeWorld?.loadStarterTemplate) return;
    this.activeWorld.loadStarterTemplate(true);
    this.audio.playCheckpoint();
    this._emitToast('Starter Mini-Obby Loaded!', 'emerald');
  }

  // --- Throttled HUD & Leaderboard Sync ---

  _emitHudUpdate() {
    if (!this.callbacks.onHudUpdate) return;
    const isExtraGame = Boolean(EXTRA_WORLD_CONSTRUCTORS[this.mode]);
    const payload = {
      mode: this.mode,
      modeLabel: this._getModeLabel(this.mode),
      firstPerson: this.controller.firstPerson,
      obbyStage: this.obbyStage,
      obbyTotalStages: OBBY_TOTAL_STAGES,
      obbyStageName:
        this.mode === 'obby' && this.activeWorld?.getStageInfo
          ? this.activeWorld.getStageInfo(this.obbyStage).name
          : '',
      obbyElapsed: Math.floor(this.obbyElapsed),
      sandbox: {
        buildMode: this.sandboxBuildMode,
        selectedBlock: this.sandboxSelectedBlock,
        blockCount: this.sandboxBlockCount,
      },
      lava:
        this.mode === 'lava' && this.activeWorld?.getHudState
          ? {
              ...this.activeWorld.getHudState(),
              aliveBots: this.bots.getAliveCount(),
            }
          : null,
      tycoon:
        this.mode === 'tycoon' && this.activeWorld?.getHudState
          ? this.activeWorld.getHudState()
          : null,
      miniGame:
        isExtraGame && this.activeWorld?.getHudState
          ? this.activeWorld.getHudState()
          : null,
    };
    this.callbacks.onHudUpdate(payload);
  }

  _emitLeaderboard() {
    if (!this.callbacks.onLeaderboardUpdate) return;
    const list = this.bots.getLeaderboard(
      this.saveData?.playerName || 'PlayerOne',
      this.obbyStage,
      this.starCoins,
      this.lavaWins
    );
    this.callbacks.onLeaderboardUpdate(list);
  }

  // --- Core 60 FPS Render & Physics Loop ---

  _loop = (now) => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this._loop);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.portalCooldown > 0) {
      this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    }

    if (!this.paused) {
      this.textures.update(dt);

      if (this.started) {
        this.physics.update(dt, this.controller, (fixedDt) => {
          if (this.activeWorld?.stepPhysics) {
            this.activeWorld.stepPhysics(fixedDt);
          }
        });

        if (this.mode === 'obby' && !this.obbyVictoryClaimed) {
          this.obbyElapsed += dt;
        }
      }

      if (this.mode === 'hub' && this.activeWorld) {
        this.activeWorld.update(dt);
        this.bots.update(dt);
      } else if (this.mode === 'obby' && this.activeWorld) {
        this.activeWorld.update(dt);
        this.bots.update(dt);
      } else if (this.mode === 'sandbox' && this.activeWorld) {
        this.activeWorld.update(dt, this.camera, this.controller.position);
      } else if (this.mode === 'lava' && this.activeWorld) {
        this.activeWorld.update(dt, this.controller.position, (evt) => {
          if (evt.type === 'lava_started') {
            this._emitToast(`Round ${evt.round}: Lava is Rising — Climb Up!`, 'coral');
          } else if (evt.type === 'round_survived') {
            this.lavaWins += 1;
            this._awardCoins(evt.reward);
            if (this.callbacks.onLavaWin) this.callbacks.onLavaWin(evt.reward);
            this._emitToast(`Round Survived! Streak x${evt.winStreak} (+${evt.reward} StarCoins)`, 'gold');
          } else if (evt.type === 'new_round') {
            this.bots.resetLavaRound();
            const sp = this.activeWorld.spawnPoint;
            this.controller.spawn(sp.x, sp.y, sp.z, sp.yaw);
            this._emitToast(`Round ${evt.round} Starting!`, 'sky');
          } else if (evt.type === 'meteor_hit') {
            this._handleHazardHit(evt.pos, 'lava');
          }
        });
        this.bots.update(dt, { lavaY: this.activeWorld.getLavaY(), particles: this.particles });
      } else if (this.mode === 'tycoon' && this.activeWorld) {
        this.activeWorld.update(dt);
      } else if (EXTRA_WORLD_CONSTRUCTORS[this.mode] && this.activeWorld) {
        this.activeWorld.update(dt, this.controller.position, (evt) => this._handleMiniGameEvent(evt));
      }

      const animInfo = this.controller.getAnimationState();
      this.playerAvatar.update(
        dt,
        this.controller.position,
        this.controller.facingYaw,
        animInfo,
        this.particles
      );

      this.particles.update(dt);
      this.controller.updateCamera(dt);

      this.skyDome.position.copy(this.camera.position);
      if (this.sunLight.castShadow) {
        const px = this.controller.position.x;
        const py = this.controller.position.y;
        const pz = this.controller.position.z;
        this.sunLight.position.set(px + 26, py + 46, pz + 22);
        this.sunLight.target.position.set(px, py, pz);
      }

      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.2) {
        this.hudSyncTimer = 0;
        this._emitHudUpdate();
      }
      this.leaderboardSyncTimer += dt;
      if (this.leaderboardSyncTimer >= 3.0) {
        this.leaderboardSyncTimer = 0;
        this._emitLeaderboard();
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._handleResize);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }

    if (this.activeWorld && this.activeWorld.dispose) {
      this.activeWorld.dispose();
    }
    this.bots.dispose();
    this.playerAvatar.dispose();
    this.controller.dispose();
    this.particles.dispose();
    this.audio.dispose();
    this.textures.dispose();

    this.skyGeo.dispose();
    this.skyMat.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
