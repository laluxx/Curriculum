#pragma once
/* Instructions where WebAssembly has them; the rest comes from the page's own Math,
 * under other names so that the compiler does not take them for its library. */
#define FROM_PAGE(name) __attribute__((import_module("math"), import_name(#name)))
FROM_PAGE(sin) double page_sin(double);
FROM_PAGE(cos) double page_cos(double);
FROM_PAGE(exp) double page_exp(double);
FROM_PAGE(tanh) double page_tanh(double);
FROM_PAGE(pow) double page_pow(double, double);
#define sin(x) page_sin(x)
#define cos(x) page_cos(x)
#define sinf(x) ((float)page_sin((double)(x)))
#define cosf(x) ((float)page_cos((double)(x)))
#define expf(x) ((float)page_exp((double)(x)))
#define tanhf(x) ((float)page_tanh((double)(x)))
#define powf(x, y) ((float)page_pow((double)(x), (double)(y)))
#define cbrtf(x) powf(x, 1.0f / 3.0f)
#define sqrtf __builtin_sqrtf
#define sqrt __builtin_sqrt
#define fabsf __builtin_fabsf
#define floorf __builtin_floorf
#define ceilf __builtin_ceilf
#define copysignf __builtin_copysignf
#define isfinite(x) __builtin_isfinite(x)
static inline float fminf(float a, float b) { return a < b ? a : b; }
static inline float fmaxf(float a, float b) { return a > b ? a : b; }
static inline float hypotf(float a, float b) { return sqrtf(a * a + b * b); }
