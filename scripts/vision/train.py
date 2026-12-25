import argparse
import base64
import json
import multiprocessing
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

KINDS = "KQRBNP"
SPRITE = 64
SIDE = 32
WIDTHS = (12, 24, 48)
HIDDEN = 64
CLASSES = 13

np.seterr(divide="ignore", over="ignore", invalid="ignore")


def outside(solid):
    seen = np.zeros_like(solid)
    seen[0], seen[-1], seen[:, 0], seen[:, -1] = 1, 1, 1, 1
    seen &= ~solid
    while True:
        grown = seen.copy()
        grown[1:] |= seen[:-1]
        grown[:-1] |= seen[1:]
        grown[:, 1:] |= seen[:, :-1]
        grown[:, :-1] |= seen[:, 1:]
        grown &= ~solid
        if (grown == seen).all():
            return seen
        seen = grown


def shrink(mask, size):
    image = Image.fromarray((np.clip(mask, 0, 1) * 255).astype(np.uint8))
    return np.asarray(image.resize((size, size), Image.BOX), np.float32) / 255


def depth(mask):
    inside = mask > 0.5
    total = np.zeros(mask.shape, np.float32)
    for _ in range(9):
        total += inside
        padded = np.pad(inside, 1)
        inside = (
            inside
            & padded[:-2, 1:-1]
            & padded[2:, 1:-1]
            & padded[1:-1, :-2]
            & padded[1:-1, 2:]
        )
    return total


def load_sprites(folder):
    families = {}
    for path in sorted(Path(folder).glob("*.png")):
        family, piece = path.stem.split("-")
        families.setdefault(family, {})[piece] = np.asarray(
            Image.open(path).convert("RGBA"), np.float32
        ) / 255
    sprites = {}
    for family, drawings in families.items():
        rows = []
        for kind in KINDS:
            white = drawings["w" + kind]
            black = drawings.get("b" + kind)
            source = black if black is not None else white
            shape = ~outside(source[..., 3] > 0.5)
            dark = white[..., 3] * (1 - white[..., :3].mean(-1))
            if black is None:
                light = np.zeros_like(dark)
            else:
                light = shape * (
                    1 - black[..., 3] * (1 - black[..., :3].mean(-1))
                )
            ys, xs = np.nonzero(shape)
            span = max(np.ptp(ys), np.ptp(xs)) + 1
            top = int((ys.min() + ys.max() + 1 - span) / 2)
            left = int((xs.min() + xs.max() + 1 - span) / 2)

            def crop(layer):
                padded = np.pad(np.asarray(layer, np.float32), span)
                return shrink(
                    padded[
                        top + span : top + 2 * span, left + span : left + 2 * span
                    ],
                    SPRITE,
                )

            whole = crop(shape)
            rows.append(
                np.stack([whole, crop(dark * shape), crop(light), depth(whole)], -1)
            )
        sprites[family] = np.stack(rows)
    return sprites


def load_letters():
    faces = [
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/Menlo.ttc",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    ]
    letters = []
    for face in faces:
        font = ImageFont.truetype(face, 40)
        for text in "abcdefgh12345678!?":
            image = Image.new("L", (48, 48))
            ImageDraw.Draw(image).text((24, 24), text, 255, font, "mm")
            letters.append(np.asarray(image, np.float32) / 255)
    return np.stack(letters)


def sample(layers, which, u, v):
    size = layers.shape[1]
    x = np.clip(u * size - 0.5, -1, size)
    y = np.clip(v * size - 0.5, -1, size)
    x0, y0 = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    padded = np.pad(layers, ((0, 0), (1, 2), (1, 2), (0, 0)))
    index = which[:, None, None]
    top = padded[index, y0 + 1, x0 + 1] * (1 - fx) + padded[index, y0 + 1, x0 + 2] * fx
    low = padded[index, y0 + 2, x0 + 1] * (1 - fx) + padded[index, y0 + 2, x0 + 2] * fx
    return top * (1 - fy) + low * fy


def blend(image, color, alpha):
    return image + (color[:, None, None] - image) * alpha[..., None]


def make_batch(rng, sprites, letters, count, hard=1.0):
    pieces = sprites.reshape(-1, *sprites.shape[2:])
    families = len(sprites)
    label = rng.integers(1, CLASSES, count)
    label[rng.random(count) < 0.24] = 0
    kind = np.where(label > 0, (label - 1) % 6, 0)
    which = rng.integers(0, families, count) * 6 + kind
    black = label > 6

    side = SPRITE
    axis = (np.arange(side, dtype=np.float32) + 0.5) / side
    gx, gy = np.meshgrid(axis, axis)
    gx = np.repeat(gx[None], count, 0)
    gy = np.repeat(gy[None], count, 0)
    each = lambda low, high: rng.uniform(low, high, count).astype(np.float32)[
        :, None, None
    ]
    maybe = lambda chance: rng.random(count) < chance

    square = rng.uniform(0.2, 1, (count, 3)).astype(np.float32)
    gray = square.mean(-1, keepdims=True)
    square = gray + (square - gray) * rng.uniform(0, 1, (count, 1))
    square = np.clip(square, 0.12, 0.97).astype(np.float32)
    image = np.broadcast_to(square[:, None, None], (count, side, side, 3)).copy()
    grain = maybe(0.25)[:, None, None] * each(0, 0.05)
    image += (grain * np.sin(gx * each(4, 60) + gy * each(0, 12) + each(0, 6)))[..., None]
    glow = maybe(0.06)[:, None, None] * np.clip(
        1.2 - 2 * np.hypot(gx - 0.5, gy - 0.5), 0, 1
    )
    image = blend(image, np.tile(np.float32([[0.9, 0.1, 0.1]]), (count, 1)), glow)

    for _ in range(2):
        text = rng.integers(0, len(letters), count)
        size = each(0.16, 0.34)
        px = np.where(maybe(0.5)[:, None, None], each(0.06, 0.14), each(0.86, 0.95))
        py = np.where(maybe(0.5)[:, None, None], each(0.07, 0.16), each(0.84, 0.94))
        ink = sample(
            letters[..., None], text, (gx - px) / size + 0.5, (gy - py) / size + 0.5
        )[..., 0]
        ink *= maybe(0.22)[:, None, None]
        image = blend(image, rng.uniform(0, 1, (count, 3)).astype(np.float32), ink)

    centre = np.hypot(gx - 0.5, gy - 0.5)
    dot = np.clip((each(0.1, 0.2) - centre) * side, 0, 1)
    dot *= (maybe(0.2) & (label == 0))[:, None, None] * each(0.1, 0.6)
    image = blend(image, rng.uniform(0, 0.5, (count, 3)).astype(np.float32), dot)

    height = each(0.62, 0.98)
    stretch = each(1 - 0.17 * hard, 1 + 0.17 * hard)
    flip = np.where(maybe(0.12) & (kind == 4), -1, 1)[:, None, None]
    cx = 0.5 + each(-0.05, 0.05)
    foot = np.minimum(0.99, 0.5 + height / 2 + each(-0.06, 0.08))
    u = (gx - cx) / (height * stretch) * flip
    v = (gy - (foot - height / 2)) / height
    u = u + each(-0.07, 0.07) * hard * v
    u = u * (1 + each(-0.3, 0.3) * hard * v)
    for _ in range(2):
        u = u + hard * each(-0.022, 0.022) * np.sin(v * each(4, 14) + each(0, 6.3))
        v = v + hard * each(-0.022, 0.022) * np.sin(u * each(4, 14) + each(0, 6.3))
    layers = sample(pieces, which, u + 0.5, v + 0.5)
    shape, dark, light, inner = np.moveaxis(layers, -1, 0)
    present = (label > 0)[:, None, None]
    shape = np.clip((shape - 0.5) * 2.2 + 0.5, 0, 1) * present

    shadow = sample(
        pieces, which, u + 0.5 - each(-0.05, 0.05), v + 0.5 - each(0, 0.07)
    )[..., 0]
    shadow *= present * maybe(0.3)[:, None, None] * each(0.1, 0.45)
    image *= (1 - shadow)[..., None]

    tint = rng.uniform(-0.05, 0.05, (count, 3)).astype(np.float32)
    bright = each(0.8, 1)[:, 0] + tint
    dim = each(0.02, 0.42)[:, 0] + tint
    body = np.where(black[:, None], dim, bright)
    shade = 1 + each(-0.22, 0.22) * (gx - 0.5) + each(-0.3, 0.22) * (gy - 0.5)
    piece = body[:, None, None] * shade[..., None]
    side_shade = maybe(0.3)[:, None, None] * each(0.05, 0.25)
    piece *= (1 - side_shade * (gx > cx + each(-0.1, 0.25)))[..., None]

    line_dark = each(0, 0.5)[:, 0] + tint
    line_light = each(0.6, 1)[:, 0] + tint
    softer = np.where(
        black[:, None], dim * each(0.3, 1.9)[:, 0], bright * each(0.5, 0.95)[:, 0]
    )
    detail = np.where(black[:, None, None], light, dark)
    detail = np.clip((detail - 0.35) * 2.5, 0, 1) * maybe(0.65)[:, None, None]
    ink = np.where(black[:, None], line_light, line_dark)
    ink = np.where(maybe(0.3)[:, None], softer, ink)
    piece = blend(piece, ink.astype(np.float32), detail)
    edge = np.clip(each(0.6, 4.2) - inner, 0, 1)
    edge *= np.where(black, maybe(0.6), maybe(0.93))[:, None, None]
    rim = np.where(black[:, None] & maybe(0.35)[:, None], line_light, line_dark)
    rim = np.where(maybe(0.35)[:, None], softer, rim)
    piece = blend(piece, rim.astype(np.float32), edge)
    image += (np.clip(piece, 0, 1) - image) * shape[..., None]

    angle = each(0, 2 * np.pi)
    ax = gx - 0.5 - each(-0.12, 0.12)
    ay = gy - 0.5 - each(-0.12, 0.12)
    ahead = ax * np.cos(angle) + ay * np.sin(angle)
    aside = np.abs(ay * np.cos(angle) - ax * np.sin(angle))
    part = rng.integers(0, 3, count)[:, None, None]
    aside = np.where(part == 2, np.abs(aside - each(0, 0.45)), aside)
    head = each(0.25, 0.5)
    shaft = np.clip((each(0.05, 0.13) - aside) * side, 0, 1)
    shaft *= np.where(part == 0, ahead < -head, np.where(part == 1, ahead > 0, True))
    point = np.clip((-ahead / head * each(0.16, 0.34) - aside) * side, 0, 1)
    point *= (part == 0) & (ahead >= -head) & (ahead <= 0)
    arrow = np.maximum(shaft, point)
    arrow *= maybe(0.2)[:, None, None] * each(0.4, 0.9)
    image = blend(image, rng.uniform(0, 1, (count, 3)).astype(np.float32), arrow)
    ring = np.clip(1 - np.abs(centre - 0.46) * each(12, 30), 0, 1)
    ring *= maybe(0.05)[:, None, None] * each(0.1, 0.5)
    image = blend(image, np.zeros((count, 3), np.float32), ring)
    bx = np.where(maybe(0.7), 1, 0)[:, None, None] + each(-0.08, 0.08)
    by = np.where(maybe(0.7), 0, 1)[:, None, None] + each(-0.08, 0.08)
    badge = np.hypot(gx - bx, gy - by)
    shown = maybe(0.12)[:, None, None]
    radius = each(0.14, 0.26)
    image = blend(
        image,
        rng.uniform(0, 1, (count, 3)).astype(np.float32),
        np.clip((radius - badge) * side, 0, 1) * shown,
    )
    image = blend(
        image,
        np.ones((count, 3), np.float32),
        np.clip((radius * 0.35 - badge) * side, 0, 1) * shown,
    )

    small = image.reshape(count, SIDE, 2, SIDE, 2, 3).mean((2, 4))
    soft = maybe(0.35)[:, None, None, None]
    padded = np.pad(small, ((0, 0), (1, 1), (1, 1), (0, 0)), mode="edge")
    blurred = (
        padded[:, :-2, 1:-1]
        + padded[:, 2:, 1:-1]
        + padded[:, 1:-1, :-2]
        + padded[:, 1:-1, 2:]
        + 2 * small
    ) / 6
    small = np.where(soft, blurred, small)
    small += rng.normal(0, 1, small.shape) * each(0, 0.02)[..., None]
    return describe(np.clip(small, 0, 1).astype(np.float32)), label


LUMA = np.float32([0.299, 0.587, 0.114])


def describe(cells):
    patches = [
        cells[:, y : y + 3, x : x + 3].mean((1, 2))
        for y in (1, SIDE - 4)
        for x in (1, SIDE - 4)
    ]
    ground = np.median(np.stack(patches), 0)
    luma = cells @ LUMA
    away = np.sqrt(((cells - ground[:, None, None]) ** 2).mean(-1))
    return np.stack(
        [luma - (ground @ LUMA)[:, None, None], away, luma - 0.5], -1
    ).astype(np.float32) * 2


def start(rng):
    shapes, before, side = [], 3, SIDE
    for width in WIDTHS:
        shapes += [(9 * before, width), (1, width)]
        before, side = width, side // 2
    shapes += [(side * side * before, HIDDEN), (1, HIDDEN), (HIDDEN, CLASSES), (1, CLASSES)]
    return [
        (rng.normal(0, np.sqrt(2 / a), (a, b)) if a > 1 else np.zeros((a, b))).astype(
            np.float32
        )
        for a, b in shapes
    ]


def forward(weights, x, drop=None):
    saved = []
    for layer in range(3):
        kernel, bias = weights[2 * layer], weights[2 * layer + 1]
        n, h, w, c = x.shape
        padded = np.pad(x, ((0, 0), (1, 1), (1, 1), (0, 0)))
        columns = np.concatenate(
            [padded[:, i : i + h, j : j + w] for i in range(3) for j in range(3)], -1
        )
        out = np.maximum(columns.reshape(-1, 9 * c) @ kernel + bias, 0)
        blocks = out.reshape(n, h // 2, 2, w // 2, 2, -1).transpose(0, 1, 3, 5, 2, 4)
        flat = blocks.reshape(n, h // 2, w // 2, -1, 4)
        best = flat.argmax(-1)
        saved.append((columns, out, best))
        x = np.take_along_axis(flat, best[..., None], -1)[..., 0]
    features = x.reshape(len(x), -1)
    hidden = np.maximum(features @ weights[6] + weights[7], 0)
    if drop is not None:
        hidden = hidden * drop
    return hidden @ weights[8] + weights[9], (saved, features, hidden)


def backward(weights, cache, error, drop):
    saved, features, hidden = cache
    grads = [None] * 10
    grads[8], grads[9] = hidden.T @ error, error.sum(0, keepdims=True)
    back = (error @ weights[8].T) * (hidden > 0) * drop
    grads[6], grads[7] = features.T @ back, back.sum(0, keepdims=True)
    back = back @ weights[6].T
    for layer in (2, 1, 0):
        columns, out, best = saved[layer]
        n, h, w, wide = columns.shape
        c = wide // 9
        small = back.reshape(n, h // 2, w // 2, -1)
        flat = np.zeros((*small.shape, 4), np.float32)
        np.put_along_axis(flat, best[..., None], small[..., None], -1)
        full = flat.reshape(n, h // 2, w // 2, -1, 2, 2).transpose(0, 1, 4, 2, 5, 3)
        full = full.reshape(-1, small.shape[-1]) * (out > 0)
        grads[2 * layer] = columns.reshape(-1, wide).T @ full
        grads[2 * layer + 1] = full.sum(0, keepdims=True)
        if layer == 0:
            break
        spread = (full @ weights[2 * layer].T).reshape(n, h, w, 9, c)
        padded = np.zeros((n, h + 2, w + 2, c), np.float32)
        for index in range(9):
            i, j = divmod(index, 3)
            padded[:, i : i + h, j : j + w] += spread[:, :, :, index]
        back = padded[:, 1:-1, 1:-1]
    return grads


def score(weights, batch):
    x, label = batch
    guess = forward(weights, x)[0].argmax(-1)
    return float((guess == label).mean()), guess


drawings = {}


def prepare(folder, hold_out):
    sprites = load_sprites(folder)
    drawings["kept"] = np.stack([s for f, s in sprites.items() if f != hold_out])
    drawings["letters"] = load_letters()


def produce(task):
    seed, count = task
    return make_batch(
        np.random.default_rng(seed), drawings["kept"], drawings["letters"], count
    )


def save(weights, path):
    layers = []
    for weight in weights:
        scale = float(np.abs(weight).max() / 127) or 1.0
        whole = np.round(weight / scale).astype(np.int8)
        layers.append(
            {
                "shape": list(weight.shape),
                "scale": scale,
                "data": base64.b64encode(whole.tobytes()).decode(),
            }
        )
    Path(path).write_text(json.dumps({"side": SIDE, "layers": layers}) + "\n")


def main():
    options = argparse.ArgumentParser()
    options.add_argument("pieces")
    options.add_argument("--hold-out")
    options.add_argument("--steps", type=int, default=3000)
    options.add_argument("--batch", type=int, default=192)
    options.add_argument("--output")
    options.add_argument("--seed", type=int, default=1)
    options.add_argument("--workers", type=int, default=3)
    given = options.parse_args()

    rng = np.random.default_rng(given.seed)
    sprites, letters = load_sprites(given.pieces), load_letters()
    kept = np.stack([s for f, s in sprites.items() if f != given.hold_out])
    unseen = sprites.get(given.hold_out)
    test = unseen[None] if unseen is not None else kept
    exam = make_batch(np.random.default_rng(99), test, letters, 3000, hard=0.3)

    weights = start(rng)
    mean = [np.zeros_like(w) for w in weights]
    square = [np.zeros_like(w) for w in weights]
    average = [w.copy() for w in weights]
    began, running = time.time(), 0.0
    pool = multiprocessing.Pool(
        given.workers, prepare, (given.pieces, given.hold_out)
    )
    tasks = (((given.seed, step), given.batch) for step in range(given.steps))
    for step, (x, label) in enumerate(pool.imap(produce, tasks), 1):
        drop = (rng.random((given.batch, HIDDEN)) > 0.2).astype(np.float32) / 0.8
        logits, cache = forward(weights, x, drop)
        logits -= logits.max(-1, keepdims=True)
        chance = np.exp(logits)
        chance /= chance.sum(-1, keepdims=True)
        rows = np.arange(given.batch)
        running = 0.98 * running + 0.02 * float(
            -np.log(chance[rows, label] + 1e-9).mean()
        )
        goal = np.full_like(chance, 0.03 / CLASSES)
        goal[rows, label] += 0.97
        error = ((chance - goal) / given.batch).astype(np.float32)
        progress = step / given.steps
        rate = 2.5e-3 * min(1, step / 150) * (0.5 + 0.5 * np.cos(np.pi * progress)) + 1e-5
        for index, grad in enumerate(backward(weights, cache, error, drop)):
            mean[index] = 0.9 * mean[index] + 0.1 * grad
            square[index] = 0.999 * square[index] + 0.001 * grad * grad
            change = (mean[index] / (1 - 0.9**step)) / (
                np.sqrt(square[index] / (1 - 0.999**step)) + 1e-8
            )
            weights[index] = (
                weights[index] - rate * (change + 1e-4 * weights[index])
            ).astype(np.float32)
            average[index] += (weights[index] - average[index]) * 0.005
        if step % max(1, given.steps // 6) == 0:
            print(
                f"{given.hold_out or 'all'} step {step} loss {running:.3f} "
                f"exam {score(average, exam)[0]:.4f} {time.time() - began:.0f}s",
                flush=True,
            )
    pool.terminate()
    assert all(np.isfinite(weight).all() for weight in average)
    _, guess = score(average, exam)
    names = "." + KINDS + KINDS.lower()
    wrong = {}
    for truth, said in zip(exam[1], guess):
        if truth != said:
            pair = names[truth] + ">" + names[said]
            wrong[pair] = wrong.get(pair, 0) + 1
    print(given.hold_out or "all", sorted(wrong.items(), key=lambda item: -item[1])[:12])
    if given.output:
        save(average, given.output)


if __name__ == "__main__":
    main()
