/// water — the engine's own pool and liquid code, compiled for this page
/* Nothing here moves water or makes sound: src/physics/pool.c and src/audio/liquid.c
 * do. This file opens one basin, lets three balls float in it, and hands both out. */
#include "pool.h"
#include "liquid.h"
#include "audio.h"
#include <math.h>
#include <stdlib.h>
#include <string.h>

#define EXPORT(name) __attribute__((export_name(#name)))
#define GRAVITY 9.81f

/// What a C library would bring

extern unsigned char __heap_base;
static size_t top;
void *calloc(size_t n, size_t size) { /* once, at the start; nothing is given back */
    if (!top) top = (size_t)&__heap_base;
    const size_t at = (top + 15u) & ~(size_t)15u, end = at + n * size, have = __builtin_wasm_memory_size(0) * 65536u;
    if (end > have && __builtin_wasm_memory_grow(0, (end - have + 65535u) / 65536u) == (size_t)-1) return NULL;
    top = end;
    return (void *)at; /* fresh pages are zero */
}
void free(void *p) { (void)p; }
__attribute__((no_builtin)) void *memset(void *to, int value, size_t n) {
    for (unsigned char *p = to; n--;) *p++ = (unsigned char)value;
    return to;
}
__attribute__((no_builtin)) void *memcpy(void *to, const void *from, size_t n) {
    unsigned char *p = to;
    for (const unsigned char *q = from; n--;) *p++ = *q++;
    return to;
}

/// The basin

static ObsPool *pool;
static ObsPoolDesc basin;
EXPORT(open) uint32_t open(float wide, float deep, float depth, uint32_t columns, uint32_t rows) {
    basin = (ObsPoolDesc){.min = {-wide / 2, -deep / 2}, .max = {wide / 2, deep / 2},
                          .depth = depth, .columns = columns, .rows = rows};
    pool = obs_pool_open(&basin);
    return pool != NULL;
}
EXPORT(strike) void strike(float x, float z, float radius, float speed) { obs_pool_strike(pool, x, z, radius, speed); }
EXPORT(cells) const float *cells(void) { return obs_pool_cells(pool)[0]; }
EXPORT(energy) double energy(void) { return obs_pool_energy(pool); }
/* Metres a second at which a wave of this length travels here. */
EXPORT(pace) float pace(float length) {
    const float k = 6.28318531f / length;
    return obs_pool_rate(pool, k) / k;
}

/// Balls

#define BALLS 3
static struct { float at[3], speed[3], radius, mass, sunk; } balls[BALLS];
EXPORT(balls) const float *balls_at(void) { return balls[0].at; }
EXPORT(place) void place(uint32_t i, float x, float y, float z, float radius, float density) {
    if (i >= BALLS) return;
    memset(&balls[i], 0, sizeof(balls[i]));
    balls[i].at[0] = x; balls[i].at[1] = y; balls[i].at[2] = z;
    balls[i].radius = radius;
    balls[i].mass = density * 4.18879f * radius * radius * radius;
}
/* Returns the speed of the hardest entry, for the page to sound. */
EXPORT(step) float step(float dt) {
    float hit = 0;
    for (int i = 0; i < BALLS; ++i) {
        if (!(balls[i].mass > 0)) continue;
        const float r = balls[i].radius;
        ObsPoolBody body = {.axis = {{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}, .half = {r, r, r}, .round = true, .mass = balls[i].mass};
        memcpy(body.position, balls[i].at, sizeof(body.position));
        memcpy(body.velocity, balls[i].speed, sizeof(body.velocity));
        const ObsPoolLift lift = obs_pool_carry(pool, &body, balls[i].sunk, dt);
        balls[i].sunk = lift.sunk;
        hit = fmaxf(hit, lift.entry);
        for (int a = 0; a < 3; ++a) {
            balls[i].speed[a] += (lift.force[a] / balls[i].mass - (a == 1 ? GRAVITY : 0)) * dt;
            balls[i].at[a] += balls[i].speed[a] * dt;
            if (a == 1) continue;
            const float wall = basin.max[a / 2] - r; /* the rim is hard */
            if (fabsf(balls[i].at[a]) > wall) {
                balls[i].at[a] = copysignf(wall, balls[i].at[a]);
                balls[i].speed[a] *= -0.5f;
            }
        }
    }
    obs_pool_step(pool, dt);
    return hit;
}

/// Sound: each returns how many frames of `samples` it filled

static float mono[OBS_FOLEY_FRAMES];
static const ObsLiquid water = OBS_LIQUID_WATER;
static const ObsAir air = OBS_AIR_DEFAULT;
EXPORT(samples) const float *samples(void) { return mono; }
EXPORT(drop) uint32_t drop(float radius, float speed, uint32_t seed) {
    return obs_liquid_drop(&water, &air, radius, speed, &(ObsFoleySeed){seed}, mono);
}
EXPORT(plunge) uint32_t plunge(float radius, float density, float speed, uint32_t seed) {
    return obs_liquid_plunge(&water, &air, radius, density, speed, &(ObsFoleySeed){seed}, mono);
}
/* The note of a bubble this wide (Minnaert), just under the surface. */
EXPORT(note) float note(float radius) { return obs_bubble_hz(&water, &air, radius, 0.0f); }
