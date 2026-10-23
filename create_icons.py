import os
import math
from PIL import Image, ImageDraw

def create_icon(size):
    # Create an image with an alpha channel (RGBA)
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    scale = size / 128.0
    
    # Outer Shield / Rounded Polygon Background
    # High-tech dark shield with vibrant red outline & accent
    # Shield coordinates (centered)
    cx, cy = size / 2, size / 2
    
    # Draw glowing rounded square / shield
    r = int(18 * scale)
    margin = int(4 * scale)
    box = [margin, margin, size - margin, size - margin]
    
    # Background: Deep Charcoal
    draw.rounded_rectangle(box, radius=r, fill=(15, 15, 15, 255), outline=(255, 30, 60, 255), width=max(1, int(4 * scale)))
    
    # Inner badge or play/skip icon
    # Draw a stylized Play triangle crossed with a protective shield/slash or fast-forward chevron
    # Fast forward chevrons + block slash
    
    # Draw two play chevrons in bright red and pure white
    tri_color = (255, 45, 75, 255)
    
    # Play triangle on the left
    p1 = (int(36 * scale), int(38 * scale))
    p2 = (int(36 * scale), int(90 * scale))
    p3 = (int(72 * scale), int(64 * scale))
    draw.polygon([p1, p2, p3], fill=tri_color)
    
    # Second chevron or skip bar
    bar_x = int(78 * scale)
    bar_w = max(2, int(10 * scale))
    bar_top = int(38 * scale)
    bar_bot = int(90 * scale)
    draw.rounded_rectangle([bar_x, bar_top, bar_x + bar_w, bar_bot], radius=max(1, int(3 * scale)), fill=(255, 255, 255, 255))
    
    # Tiny Green Protection indicator dot in top-right
    dot_r = max(2, int(8 * scale))
    dot_cx = int(size - 18 * scale)
    dot_cy = int(18 * scale)
    draw.ellipse([dot_cx - dot_r, dot_cy - dot_r, dot_cx + dot_r, dot_cy + dot_r], fill=(34, 197, 94, 255), outline=(15, 15, 15, 255), width=max(1, int(2 * scale)))
    
    return img

def main():
    os.makedirs('icons', exist_ok=True)
    sizes = [16, 32, 48, 128]
    for s in sizes:
        icon = create_icon(s)
        icon.save(os.path.join('icons', f'icon{s}.png'))
        print(f"Generated icon{s}.png")

if __name__ == '__main__':
    main()
