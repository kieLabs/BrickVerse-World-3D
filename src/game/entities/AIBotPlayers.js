import * as THREE from 'three';
import { BlockyAvatar } from './BlockyAvatar';
import { BOT_ROSTER } from '@/data/botNames';

/**
 * Autonomous AI Bot Players System
 * Populates Hub Plaza with lively walking/jumping/emoting explorers,
 * competes dynamically in Floor Is Lava Arena, and powers the live Leaderboard.
 */
export class AIBotPlayers {
  constructor(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.bots = [];
    this.mode = 'hub';
    this.lavaWaypoints = [];
    this.leaderboardState = BOT_ROSTER.slice(0, 12).map((b, idx) => ({
      name: b.name,
      stage: b.baseStage,
      score: b.baseStage * 45 + (idx % 4) * 15,
      alive: true,
    }));
    this.leaderboardTick = 0;
  }

  /**
   * Spawns bots tailored to the active world mode.
   */
  spawnForMode(mode, config = {}) {
    this.clear();
    this.mode = mode;

    if (mode === 'hub') {
      const count = config.count || 11;
      const radius = config.radius || 17;
      this._spawnHubBots(count, radius);
    } else if (mode === 'lava') {
      this.lavaWaypoints = config.waypoints || [];
      this._spawnLavaBots(config.count || 10);
    } else if (mode === 'obby') {
      // Spawn 3 cheerful lobby bots near the Obby starting plaza
      this._spawnObbyGreeters(config.spawnPos || { x: 0, y: 0.5, z: 0 });
    }
  }

  _spawnHubBots(count, maxRadius) {
    const emotes = ['wave', 'dance', 'cheer', 'flip'];

    for (let i = 0; i < Math.min(count, BOT_ROSTER.length); i++) {
      const profile = BOT_ROSTER[i];
      const avatar = new BlockyAvatar(this.textures, {
        outfitId: profile.outfit,
        hatId: profile.hat,
        nameLabel: profile.name,
        nameAccent: '#38bdf8',
        castShadow: false,
      });

      const angle = (Math.PI * 2 * i) / count + 0.3;
      const dist = 6 + (i % 4) * 2.8;
      const pos = new THREE.Vector3(Math.cos(angle) * dist, 0.5, Math.sin(angle) * dist);

      avatar.root.position.copy(pos);
      this.scene.add(avatar.root);

      this.bots.push({
        profile,
        avatar,
        pos,
        velY: 0,
        yaw: angle + Math.PI,
        targetX: pos.x,
        targetZ: pos.z,
        speed: 4.2 + (i % 4) * 0.65,
        state: 'walk',
        stateTimer: 1.5 + Math.random() * 3,
        emoteId: emotes[i % emotes.length],
        maxRadius,
        grounded: true,
        alive: true,
      });

      this._pickNewHubTarget(this.bots[this.bots.length - 1]);
    }
  }

  _pickNewHubTarget(bot) {
    // Pick a point on the plaza avoiding the central monument radius (r < 4.5)
    for (let tries = 0; tries < 6; tries++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 5.2 + Math.random() * (bot.maxRadius - 6.2);
      const tx = Math.cos(angle) * r;
      const tz = Math.sin(angle) * r;
      bot.targetX = tx;
      bot.targetZ = tz;
      return;
    }
  }

  _spawnObbyGreeters(spawnPos) {
    const offsets = [
      [-3.5, 2.2],
      [3.5, 2.0],
      [-2.2, -2.2],
    ];
    for (let i = 0; i < offsets.length; i++) {
      const profile = BOT_ROSTER[i + 2];
      const avatar = new BlockyAvatar(this.textures, {
        outfitId: profile.outfit,
        hatId: profile.hat,
        nameLabel: profile.name,
        nameAccent: '#facc15',
        castShadow: false,
      });

      const pos = new THREE.Vector3(
        spawnPos.x + offsets[i][0],
        spawnPos.y,
        spawnPos.z + offsets[i][1]
      );
      avatar.root.position.copy(pos);
      this.scene.add(avatar.root);

      this.bots.push({
        profile,
        avatar,
        pos,
        velY: 0,
        yaw: Math.PI,
        speed: 0,
        state: 'emote',
        stateTimer: 2 + i,
        emoteId: i % 2 === 0 ? 'cheer' : 'wave',
        grounded: true,
        alive: true,
      });
    }
  }

  _spawnLavaBots(count) {
    for (let i = 0; i < Math.min(count, BOT_ROSTER.length); i++) {
      const profile = BOT_ROSTER[i];
      const avatar = new BlockyAvatar(this.textures, {
        outfitId: profile.outfit,
        hatId: profile.hat,
        nameLabel: profile.name,
        nameAccent: '#fb923c',
        castShadow: false,
      });

      const angle = (Math.PI * 2 * i) / count;
      const r = 3.2 + (i % 3) * 1.4;
      const pos = new THREE.Vector3(Math.cos(angle) * r, 0.5, Math.sin(angle) * r);
      avatar.root.position.copy(pos);
      this.scene.add(avatar.root);

      this.bots.push({
        profile,
        avatar,
        pos,
        velY: 0,
        yaw: angle,
        speed: 5.2 + (i % 5) * 0.55,
        waypointIdx: 0,
        jitterX: (Math.random() - 0.5) * 1.6,
        jitterZ: (Math.random() - 0.5) * 1.6,
        grounded: true,
        alive: true,
        skillTier: 0.45 + Math.random() * 0.55, // Determines how fast bot climbs
      });
    }
  }

  /**
   * Resets all Lava Arena bots to ground floor for a new round.
   */
  resetLavaRound() {
    this.bots.forEach((bot, i) => {
      const angle = (Math.PI * 2 * i) / Math.max(1, this.bots.length);
      const r = 3.2 + (i % 3) * 1.4;
      bot.pos.set(Math.cos(angle) * r, 0.5, Math.sin(angle) * r);
      bot.velY = 0;
      bot.waypointIdx = 0;
      bot.alive = true;
      bot.grounded = true;
      bot.avatar.setVisible(true);
    });
  }

  getAliveCount() {
    return this.bots.filter((b) => b.alive).length;
  }

  /**
   * Advances all AI bots & updates live leaderboard activity every frame.
   */
  update(dt, context = {}) {
    // Gently progress simulated Obby leaderboard ranks so world feels alive
    this.leaderboardTick += dt;
    if (this.leaderboardTick >= 9) {
      this.leaderboardTick = 0;
      const pick = this.leaderboardState[Math.floor(Math.random() * this.leaderboardState.length)];
      if (pick) {
        pick.stage = pick.stage >= 25 ? 1 : pick.stage + 1;
        pick.score += 25;
      }
    }

    if (this.mode === 'hub') {
      this._updateHubBots(dt);
    } else if (this.mode === 'lava') {
      this._updateLavaBots(dt, context.lavaY ?? -10, context.particles || null);
    } else if (this.mode === 'obby') {
      this._updateObbyGreeters(dt);
    }
  }

  _updateHubBots(dt) {
    const emotes = ['wave', 'dance', 'cheer', 'flip'];

    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      bot.stateTimer -= dt;

      let animState = 'idle';
      let horizSpeed = 0;

      if (bot.state === 'walk') {
        const dx = bot.targetX - bot.pos.x;
        const dz = bot.targetZ - bot.pos.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.7 || bot.stateTimer <= 0) {
          bot.state = Math.random() < 0.55 ? 'emote' : 'idle';
          bot.emoteId = emotes[Math.floor(Math.random() * emotes.length)];
          bot.stateTimer = 1.8 + Math.random() * 2.4;
        } else {
          const step = Math.min(dist, bot.speed * dt);
          bot.pos.x += (dx / dist) * step;
          bot.pos.z += (dz / dist) * step;
          horizSpeed = bot.speed;
          animState = 'run';

          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - bot.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          bot.yaw += diff * Math.min(1, 8 * dt);

          // Occasional playful hop
          if (bot.grounded && Math.random() < dt * 0.45) {
            bot.velY = 9.5;
            bot.grounded = false;
          }
        }
      } else {
        animState = bot.state === 'emote' ? `emote_${bot.emoteId}` : 'idle';
        if (bot.stateTimer <= 0) {
          bot.state = 'walk';
          bot.stateTimer = 3.5 + Math.random() * 4;
          this._pickNewHubTarget(bot);
        }
      }

      // Simple ground gravity
      if (!bot.grounded) {
        bot.velY -= 28 * dt;
        bot.pos.y += bot.velY * dt;
        if (bot.pos.y <= 0.5) {
          bot.pos.y = 0.5;
          bot.velY = 0;
          bot.grounded = true;
        } else {
          animState = bot.velY > 0 ? 'jump' : 'fall';
        }
      }

      bot.avatar.update(dt, bot.pos, bot.yaw, {
        state: animState,
        horizSpeed,
        isSprinting: false,
      });
    }
  }

  _updateObbyGreeters(dt) {
    const emotes = ['cheer', 'wave', 'dance'];
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      bot.stateTimer -= dt;
      if (bot.stateTimer <= 0) {
        bot.emoteId = emotes[Math.floor(Math.random() * emotes.length)];
        bot.stateTimer = 2.5 + Math.random() * 2;
      }
      bot.avatar.update(dt, bot.pos, bot.yaw, {
        state: `emote_${bot.emoteId}`,
        horizSpeed: 0,
        isSprinting: false,
      });
    }
  }

  _updateLavaBots(dt, lavaY, particles) {
    const waypoints = this.lavaWaypoints;

    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot.alive) continue;

      // Eliminate bot if molten lava overtakes them
      if (bot.pos.y < lavaY - 0.15) {
        bot.alive = false;
        bot.avatar.setVisible(false);
        if (particles) particles.emitLavaSplash(bot.pos);
        continue;
      }

      let animState = 'idle';
      let horizSpeed = 0;

      if (waypoints.length > 0 && bot.waypointIdx < waypoints.length) {
        const wp = waypoints[bot.waypointIdx];
        const tx = wp.x + bot.jitterX;
        const ty = wp.y;
        const tz = wp.z + bot.jitterZ;

        const dx = tx - bot.pos.x;
        const dy = ty - bot.pos.y;
        const dz = tz - bot.pos.z;
        const horizDist = Math.hypot(dx, dz);

        if (horizDist < 0.75 && Math.abs(dy) < 0.6) {
          if (bot.waypointIdx < waypoints.length - 1) {
            bot.waypointIdx += 1;
          } else {
            animState = 'emote_cheer';
          }
        } else {
          const moveSpd = bot.speed * bot.skillTier;
          if (horizDist > 0.05) {
            const step = Math.min(horizDist, moveSpd * dt);
            bot.pos.x += (dx / horizDist) * step;
            bot.pos.z += (dz / horizDist) * step;
            horizSpeed = moveSpd;
            bot.yaw = Math.atan2(dx, dz);
          }

          // Smooth vertical arc climb onto higher tower tiers
          if (Math.abs(dy) > 0.05) {
            const climbStep = Math.sign(dy) * Math.min(Math.abs(dy), 6.2 * dt);
            bot.pos.y += climbStep;
            animState = dy > 0.25 ? 'jump' : 'run';
          } else {
            animState = 'run';
          }
        }
      }

      bot.avatar.update(dt, bot.pos, bot.yaw, {
        state: animState,
        horizSpeed,
        isSprinting: horizSpeed > 4.5,
      });
    }
  }

  /**
   * Produces a sorted Roblox-style leaderboard merging the human player with active AI Bots.
   */
  getLeaderboard(playerName, playerStage, playerCoins, lavaWins = 0) {
    const entries = this.leaderboardState.map((b) => ({
      name: b.name,
      stage: b.stage,
      score: b.score,
      isPlayer: false,
    }));

    entries.push({
      name: playerName || 'You',
      stage: playerStage || 1,
      score: (playerStage || 1) * 50 + Math.floor((playerCoins || 0) * 0.5) + lavaWins * 80,
      isPlayer: true,
    });

    entries.sort((a, b) => b.stage - a.stage || b.score - a.score);
    return entries.slice(0, 10);
  }

  clear() {
    this.bots.forEach((bot) => {
      this.scene.remove(bot.avatar.root);
      bot.avatar.dispose();
    });
    this.bots = [];
  }

  dispose() {
    this.clear();
  }
}
