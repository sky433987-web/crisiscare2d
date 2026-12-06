#!/usr/bin/env python3
"""Generate the CrisisCare 2D PWA icons using only the Python standard library.

Run from the project folder:  python tools/make-icons.py
Writes into icons/ (created if missing).
"""
import os
import struct
import zlib

# 9x9 logo: a white-outlined red medical cross. '.' = transparent (drawn as background).
LOGO = [
    "..wwwww..",
    "..wrrrw..",
    "wwwrrrwww",
    "wrrrrrrrw",
    "wrrrrrrrw",
    "wrrrrrrrw",
    "wwwrrrwww",
    "..wrrrw..",
    "..wwwww..",
]
COLORS = {
    "w": (0xF8, 0xFA, 0xFC),  # #f8fafc
    "r": (0xE1, 0x1D, 0x48),  # #E11D48
}
BACKGROUND = (0x0F, 0x17, 0x2A)  # #0F172A, solid

# (file name, canvas size, logo fraction of canvas width)
TARGETS = [
    ("icon-192.png", 192, 0.60),
    ("icon-512.png", 512, 0.60),
    ("maskable-512.png", 512, 0.40),
    ("apple-touch-180.png", 180, 0.60),
]


def render_rgb(size, fraction):
    """Return raw RGB scanlines (with PNG filter byte 0) using nearest-neighbour scaling."""
    logo_px = round(size * fraction)
    offset = (size - logo_px) // 2
    out = bytearray()
    for y in range(size):
        out.append(0)  # filter type: None
        ly = y - offset
        for x in range(size):
            lx = x - offset
            color = BACKGROUND
            if 0 <= lx < logo_px and 0 <= ly < logo_px:
                cell = LOGO[ly * 9 // logo_px][lx * 9 // logo_px]
                if cell in COLORS:
                    color = COLORS[cell]
            out += bytes(color)
    return bytes(out)


def png_chunk(tag, data):
    crc = zlib.crc32(tag + data) & 0xFFFFFFFF
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)


def write_png(path, size, raw_scanlines):
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)  # 8-bit RGB
    data = (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(b"IHDR", ihdr)
        + png_chunk(b"IDAT", zlib.compress(raw_scanlines, 9))
        + png_chunk(b"IEND", b"")
    )
    with open(path, "wb") as fh:
        fh.write(data)


def main():
    project_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    icons_dir = os.path.join(project_dir, "icons")
    os.makedirs(icons_dir, exist_ok=True)
    for name, size, fraction in TARGETS:
        path = os.path.join(icons_dir, name)
        write_png(path, size, render_rgb(size, fraction))
        print("wrote", os.path.join("icons", name), f"{size}x{size}")


if __name__ == "__main__":
    main()
