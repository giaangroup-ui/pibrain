#!/usr/bin/env python3
"""Sinh icon PT – Bộ não thứ 2: nền navy → xanh thương hiệu, đĩa trắng chứa chữ "PT" (đỏ, font Be Vietnam Pro)
+ nụ cười cam lấy từ logo Pi của anh (brand/logo-pi.png), vòng cung vàng = "bộ não thứ 2".
Dùng: python3 scripts/gen-icons.py ../brand/logo-pi.png"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter
src = Image.open(sys.argv[1]).convert('RGBA')
W, H = src.size
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons'); os.makedirs(out, exist_ok=True)
# vùng chữ Pi + nụ cười trong logo gốc (tỉ lệ theo ảnh 1024)
crop = src.crop((int(W*.255), int(H*.245), int(W*.735), int(H*.745)))
N = 1024
def master(maskable=False):
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    bg = Image.new('RGBA', (N, N))
    d = ImageDraw.Draw(bg)
    for y in range(N):  # gradient chéo navy → xanh thương hiệu
        t = y / N
        d.line([(0, y), (N, y)], fill=(int(11 + (4 - 11) * t), int(42 + (68 - 42) * t), int(111 + (252 - 111) * t), 255))
    if maskable:
        im = bg
    else:
        m = Image.new('L', (N, N), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, N - 1, N - 1), radius=int(N * .23), fill=255)
        im.paste(bg, (0, 0), m)
    s = .80 if maskable else 1.0  # maskable: thu nhỏ vào vùng an toàn
    cx = cy = N / 2; R = N * .36 * s
    dr = ImageDraw.Draw(im)
    # vòng cung vàng "bộ não thứ 2"
    ring = N * .435 * s; w = int(N * .045 * s)
    dr.arc((cx - ring, cy - ring, cx + ring, cy + ring), start=200, end=520, fill=(255, 196, 0, 255), width=w)
    dot = N * .035 * s; ang_x, ang_y = cx + ring * -0.94, cy + ring * 0.34
    dr.ellipse((ang_x - dot, ang_y - dot, ang_x + dot, ang_y + dot), fill=(255, 140, 0, 255))
    # đĩa trắng
    sh = Image.new('RGBA', (N, N), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse((cx - R, cy - R + 14, cx + R, cy + R + 14), fill=(0, 0, 40, 90)); sh = sh.filter(ImageFilter.GaussianBlur(18))
    im.alpha_composite(sh)
    dr = ImageDraw.Draw(im); dr.ellipse((cx - R, cy - R, cx + R, cy + R), fill=(255, 255, 255, 255))
    # nụ cười cam từ logo gốc (chỉ giữ nét màu)
    k = int(R * 1.42); pi = crop.resize((k, k), Image.LANCZOS)
    px = pi.load()
    for yy in range(k):
        for xx in range(k):
            r, g, b, a = px[xx, yy]
            keep = yy > k * .74 and r > b + 70 and r > 150 and g > 70
            if not keep: px[xx, yy] = (255, 255, 255, 0)
    im.alpha_composite(pi, (int(cx - k / 2), int(cy - k / 2 + R * .10)))
    # chữ "PT"
    from PIL import ImageFont
    fp = '/usr/share/fonts/truetype/sand-box/google/Be Vietnam Pro/BeVietnamPro-ExtraBold.ttf'
    font = ImageFont.truetype(fp, int(R * .98))
    txt = Image.new('RGBA', (N, N), (0, 0, 0, 0)); td = ImageDraw.Draw(txt)
    bb = td.textbbox((0, 0), 'PT', font=font); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    tx, ty = cx - tw / 2 - bb[0], cy - th / 2 - bb[1] - R * .13
    td.text((tx, ty), 'PT', font=font, fill=(230, 0, 18, 255))
    # gradient đỏ → đỏ sẫm theo chiều dọc
    g = Image.new('RGBA', (N, N)); gd = ImageDraw.Draw(g)
    for y in range(N):
        t = max(0, min(1, (y - (cy - R * .6)) / (R * 1.1)))
        gd.line([(0, y), (N, y)], fill=(int(255 - 55 * t), int(16 - 16 * t), int(20 - 10 * t), 255))
    g.putalpha(txt.split()[3]); im.alpha_composite(g)
    return im
m = master(); mm = master(True)
m.save(os.path.join(out, '..', '..', '..', 'brand', 'icon-master.png'))
for size, name in [(512, 'icon-512.png'), (192, 'icon-192.png'), (180, 'apple-touch-icon.png'), (32, 'favicon-32.png'), (16, 'favicon-16.png')]:
    img = m.resize((size, size), Image.LANCZOS)
    if name == 'apple-touch-icon.png': img = mm.resize((size, size), Image.LANCZOS)
    img.save(os.path.join(out, name))
mm.resize((512, 512), Image.LANCZOS).save(os.path.join(out, 'maskable-512.png'))
m.resize((48, 48), Image.LANCZOS).save(os.path.join(out, '..', 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])
print('ok')
