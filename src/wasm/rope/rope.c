/// rope — the published rope.h, compiled for the page so its tree can be drawn
/* Nothing here edits text: it passes edits to rope.h and lists the nodes. */
#define ROPE_NODE_SIZE 16 /* room for a word; the library's default is 1 KB */
#define ROPE_IMPLEMENTATION
#include "rope.h"

#define EXPORT(name) __attribute__((export_name(#name)))
#define MOST 4096

/// Memory

/* Blocks come in powers of two and return to a list of their size. */
extern unsigned char __heap_base;
static unsigned char *top;
static void *spare[32];

static int class_of(size_t size) {
    int c = 4;
    while (((size_t)1 << c) < size + 8) ++c;
    return c;
}
void *malloc(size_t size) {
    const int c = class_of(size);
    unsigned char *block = spare[c];
    if (block) {
        spare[c] = *(void **)(block + 8);
    } else {
        if (!top) top = (unsigned char *)(((size_t)&__heap_base + 15) & ~(size_t)15);
        block = top;
        top += (size_t)1 << c;
        while ((size_t)top > __builtin_wasm_memory_size(0) * 65536u)
            if (__builtin_wasm_memory_grow(0, 1) == (size_t)-1) __builtin_trap();
    }
    *(int *)block = c;
    return block + 8;
}
void free(void *at) {
    if (!at) return;
    unsigned char *block = (unsigned char *)at - 8;
    const int c = *(int *)block;
    *(void **)at = spare[c];
    spare[c] = block;
}
void *calloc(size_t count, size_t size) { return memset(malloc(count * size), 0, count * size); }
void *realloc(void *old, size_t size) {
    void *at = malloc(size);
    if (old) {
        const size_t had = ((size_t)1 << *(int *)((unsigned char *)old - 8)) - 8;
        memcpy(at, old, had < size ? had : size);
        free(old);
    }
    return at;
}
/* Bulk memory instructions; without the attribute these would call themselves. */
__attribute__((no_builtin)) void *memset(void *to, int value, size_t n) {
    for (unsigned char *p = to; n--;) *p++ = (unsigned char)value;
    return to;
}
__attribute__((no_builtin)) void *memcpy(void *to, const void *from, size_t n) {
    unsigned char *p = to;
    for (const unsigned char *q = from; n--;) *p++ = *q++;
    return to;
}

/// Editing

static rope_t *rope;
static char text[MOST];

EXPORT(text) char *text_at(void) { return text; }
EXPORT(insert) void insert(size_t at, size_t bytes) {
    if (!rope) rope = rope_new();
    rope = rope_insert_chars(rope, at, text, bytes);
}
EXPORT(erase) void erase(size_t at, size_t chars) { rope = rope_delete_chars(rope, at, chars); }
EXPORT(length) size_t length(void) { return rope_char_length(rope); }
EXPORT(read) size_t read(void) { return rope_copy_bytes(rope, 0, rope_byte_length(rope), text, MOST); }

/// The tree, parents first

static struct { uint32_t id, parent, red, leaf, start, chars; } nodes[MOST];
static uint32_t count;

static void list(const rope_node_t *n, uint32_t parent, uint32_t start) {
    if (!n || count == MOST) return;
    const uint32_t here = count++;
    nodes[here].id = (uint32_t)(size_t)n;
    nodes[here].parent = parent;
    nodes[here].red = n->color == RB_RED;
    nodes[here].leaf = n->is_leaf;
    nodes[here].start = start;
    nodes[here].chars = (uint32_t)node_char_len(n);
    if (n->is_leaf) return;
    list(n->branch.left, here, start);
    list(n->branch.right, here, start + (uint32_t)n->char_weight);
}
EXPORT(nodes) void *nodes_at(void) { return nodes; }
EXPORT(tree) uint32_t tree(void) {
    count = 0;
    if (rope) list(rope->root, 0, 0);
    return count;
}
