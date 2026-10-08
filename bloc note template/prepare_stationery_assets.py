"""
Stationery Asset Generator & Batch Image Processor
==================================================
A standalone Python automation tool for customizable stationery print templates
(A5 Main Notepad & A7 To-Do Pad).

Requirements:
    pip install Pillow

Outputs:
    - assets/svg/           : High-precision SVG vector icons for stationery line-art
    - assets/badges/        : 200 x 200 px 300 DPI transparent PNG badges
    - assets/watermarks/    : 1200 x 1200 px 300 DPI ultra-light watermark PNGs
    - quotes_and_assets.json: 50 curated developer quotes paired with asset paths
"""

import os
import json
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageEnhance

# ---------------------------------------------------------------------------
# Configuration & Constants
# ---------------------------------------------------------------------------
DPI = 300
WATERMARK_SIZE = (1200, 1200)   # 1200 x 1200 px @ 300 DPI for A5 center watermark
BADGE_SIZE = (200, 200)         # 200 x 200 px @ 300 DPI for corner icons
DEFAULT_WATERMARK_OPACITY = 0.10 # 10% opacity: ultra-light, safe for 80-100 gsm paper
DEFAULT_STROKE_COLOR = "#2D3748" # Deep slate for SVGs

BASE_DIR = Path(__file__).parent.resolve()
INPUT_RAW_DIR = BASE_DIR / "input_raw"
ASSETS_DIR = BASE_DIR / "assets"
SVG_DIR = ASSETS_DIR / "svg"
BADGES_DIR = ASSETS_DIR / "badges"
WATERMARKS_DIR = ASSETS_DIR / "watermarks"
JSON_OUTPUT_PATH = BASE_DIR / "quotes_and_assets.json"


# ---------------------------------------------------------------------------
# Function 1: SVG Definitions & Generation
# ---------------------------------------------------------------------------

SVG_ICONS = {
    "terminal": {
        "title": "Terminal Prompt",
        "description": "Clean CLI prompt >_",
        "svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="{stroke}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
  <rect x="10" y="15" width="80" height="70" rx="8" stroke-width="4.5" />
  <line x1="10" y1="32" x2="90" y2="32" stroke-width="3" />
  <circle cx="20" cy="23.5" r="2.5" fill="{stroke}" stroke="none" />
  <circle cx="28" cy="23.5" r="2.5" fill="{stroke}" stroke="none" />
  <circle cx="36" cy="23.5" r="2.5" fill="{stroke}" stroke="none" />
  <polyline points="24,46 38,57 24,68" stroke-width="5" />
  <line x1="44" y1="68" x2="66" y2="68" stroke-width="5" />
</svg>"""
    },
    "code_brackets": {
        "title": "Code Brackets",
        "description": "Curly code brackets with slash",
        "svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="{stroke}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M 32 20 C 22 20 20 28 20 38 C 20 46 14 50 10 50 C 14 50 20 54 20 62 C 20 72 22 80 32 80" stroke-width="4.5" />
  <path d="M 68 20 C 78 20 80 28 80 38 C 80 46 86 50 90 50 C 86 50 80 54 80 62 C 80 72 78 80 68 80" stroke-width="4.5" />
  <line x1="58" y1="26" x2="42" y2="74" stroke-width="4" stroke-dasharray="0" />
</svg>"""
    },
    "git_branch": {
        "title": "Git Branch Tree",
        "description": "Branching and commit nodes",
        "svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="{stroke}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
  <!-- Main commit spine -->
  <line x1="32" y1="28" x2="32" y2="72" stroke-width="4.5" />
  <!-- Branch fork -->
  <path d="M 32 64 C 32 50 68 54 68 40 L 68 28" stroke-width="4.5" />
  <!-- Commit Nodes -->
  <circle cx="32" cy="24" r="7" fill="#ffffff" stroke-width="4.5" />
  <circle cx="32" cy="76" r="7" fill="#ffffff" stroke-width="4.5" />
  <circle cx="68" cy="24" r="7" fill="#ffffff" stroke-width="4.5" />
  <!-- Inner Dots -->
  <circle cx="32" cy="24" r="2.5" fill="{stroke}" stroke="none" />
  <circle cx="32" cy="76" r="2.5" fill="{stroke}" stroke="none" />
  <circle cx="68" cy="24" r="2.5" fill="{stroke}" stroke="none" />
</svg>"""
    },
    "server_stack": {
        "title": "Server Stack",
        "description": "High-availability database/server rack",
        "svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="{stroke}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  <!-- Top Unit -->
  <rect x="18" y="16" width="64" height="18" rx="4" stroke-width="4" />
  <circle cx="28" cy="25" r="2" fill="{stroke}" stroke="none" />
  <circle cx="36" cy="25" r="2" fill="{stroke}" stroke="none" />
  <line x1="62" y1="25" x2="72" y2="25" stroke-width="3" />
  
  <!-- Middle Unit -->
  <rect x="18" y="41" width="64" height="18" rx="4" stroke-width="4" />
  <circle cx="28" cy="50" r="2" fill="{stroke}" stroke="none" />
  <circle cx="36" cy="50" r="2" fill="{stroke}" stroke="none" />
  <line x1="62" y1="50" x2="72" y2="50" stroke-width="3" />
  
  <!-- Bottom Unit -->
  <rect x="18" y="66" width="64" height="18" rx="4" stroke-width="4" />
  <circle cx="28" cy="75" r="2" fill="{stroke}" stroke="none" />
  <circle cx="36" cy="75" r="2" fill="{stroke}" stroke="none" />
  <line x1="62" y1="75" x2="72" y2="75" stroke-width="3" />
</svg>"""
    },
    "bug_shield": {
        "title": "Bug & Security Shield",
        "description": "Shield with cyber defense bug symbol",
        "svg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="{stroke}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  <!-- Shield Outer -->
  <path d="M 50 14 L 80 24 C 80 58 50 82 50 86 C 50 82 20 58 20 24 Z" stroke-width="4.5" />
  <!-- Bug Body Inside -->
  <ellipse cx="50" cy="54" rx="10" ry="13" stroke-width="3.5" />
  <path d="M 44 41 C 44 37 56 37 56 41 Z" fill="{stroke}" />
  <line x1="50" y1="44" x2="50" y2="67" stroke-width="2.5" />
  <!-- Legs / Traces -->
  <line x1="34" y1="48" x2="42" y2="50" stroke-width="3" />
  <line x1="58" y1="50" x2="66" y2="48" stroke-width="3" />
  <line x1="32" y1="57" x2="40" y2="57" stroke-width="3" />
  <line x1="60" y1="57" x2="68" y2="57" stroke-width="3" />
  <line x1="35" y1="66" x2="43" y2="63" stroke-width="3" />
  <line x1="57" y1="63" x2="65" y2="66" stroke-width="3" />
</svg>"""
    }
}


def generate_svg_files(stroke_color=DEFAULT_STROKE_COLOR):
    """Generates clean standalone SVG files."""
    SVG_DIR.mkdir(parents=True, exist_ok=True)
    generated = {}
    for key, data in SVG_ICONS.items():
        svg_content = data["svg"].replace("{stroke}", stroke_color)
        filepath = SVG_DIR / f"{key}.svg"
        with open(filepath, "w", encoding="utf-8") as f:
            f.write(svg_content)
        generated[key] = filepath
        print(f"  [+] Generated SVG: {filepath.relative_to(BASE_DIR)}")
    return generated


def rasterize_icon_pillow(icon_key, target_size, opacity=1.0, stroke_color=(45, 55, 72)):
    """
    Directly renders high-precision raster badges and watermarks using Pillow
    without requiring external C-libraries (Cairo), guaranteeing cross-platform fidelity.
    """
    scale = target_size[0] / 100.0
    img = Image.new("RGBA", target_size, (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    
    alpha = int(255 * opacity)
    color = (stroke_color[0], stroke_color[1], stroke_color[2], alpha)
    fill_white = (255, 255, 255, alpha)

    def s(val):
        return val * scale

    def s_pts(points):
        return [(pt[0] * scale, pt[1] * scale) for pt in points]

    w_main = max(1, int(round(4.5 * scale)))
    w_sub = max(1, int(round(3.0 * scale)))
    w_heavy = max(1, int(round(5.0 * scale)))

    if icon_key == "terminal":
        draw.rounded_rectangle([s(10), s(15), s(90), s(85)], radius=int(s(8)), outline=color, width=w_main)
        draw.line([s(10), s(32), s(90), s(32)], fill=color, width=w_sub)
        r_c = s(2.5)
        for cx in [20, 28, 36]:
            draw.ellipse([s(cx)-r_c, s(23.5)-r_c, s(cx)+r_c, s(23.5)+r_c], fill=color)
        draw.line(s_pts([(24, 46), (38, 57)]), fill=color, width=w_heavy)
        draw.line(s_pts([(38, 57), (24, 68)]), fill=color, width=w_heavy)
        draw.line(s_pts([(44, 68), (66, 68)]), fill=color, width=w_heavy)

    elif icon_key == "code_brackets":
        left_pts = [(32, 20), (24, 20), (20, 26), (20, 38), (17, 46), (10, 50),
                    (17, 54), (20, 62), (20, 74), (24, 80), (32, 80)]
        right_pts = [(68, 20), (76, 20), (80, 26), (80, 38), (83, 46), (90, 50),
                     (83, 54), (80, 62), (80, 74), (76, 80), (68, 80)]
        draw.line(s_pts(left_pts), fill=color, width=w_main, joint="curve")
        draw.line(s_pts(right_pts), fill=color, width=w_main, joint="curve")
        draw.line(s_pts([(58, 26), (42, 74)]), fill=color, width=w_sub)

    elif icon_key == "git_branch":
        draw.line(s_pts([(32, 28), (32, 72)]), fill=color, width=w_main)
        branch_pts = [(32, 64), (36, 57), (44, 52), (56, 48), (64, 43), (68, 36), (68, 28)]
        draw.line(s_pts(branch_pts), fill=color, width=w_main, joint="curve")
        r_node = s(7)
        r_dot = s(2.5)
        for nx, ny in [(32, 24), (32, 76), (68, 24)]:
            draw.ellipse([s(nx)-r_node, s(ny)-r_node, s(nx)+r_node, s(ny)+r_node], fill=fill_white, outline=color, width=w_main)
            draw.ellipse([s(nx)-r_dot, s(ny)-r_dot, s(nx)+r_dot, s(ny)+r_dot], fill=color)

    elif icon_key == "server_stack":
        for y_top in [16, 41, 66]:
            draw.rounded_rectangle([s(18), s(y_top), s(82), s(y_top + 18)], radius=int(s(4)), outline=color, width=w_main)
            r_c = s(2.0)
            draw.ellipse([s(28)-r_c, s(y_top+9)-r_c, s(28)+r_c, s(y_top+9)+r_c], fill=color)
            draw.ellipse([s(36)-r_c, s(y_top+9)-r_c, s(36)+r_c, s(y_top+9)+r_c], fill=color)
            draw.line(s_pts([(62, y_top+9), (72, y_top+9)]), fill=color, width=w_sub)

    elif icon_key == "bug_shield":
        shield_pts = [(50, 14), (80, 24), (78, 48), (68, 68), (50, 86), (32, 68), (22, 48), (20, 24), (50, 14)]
        draw.line(s_pts(shield_pts), fill=color, width=w_main, joint="curve")
        draw.ellipse([s(40), s(41), s(60), s(67)], outline=color, width=w_sub)
        draw.chord([s(44), s(34), s(56), s(45)], start=0, end=180, fill=color)
        draw.line(s_pts([(50, 44), (50, 67)]), fill=color, width=max(1, int(2.5 * scale)))
        legs = [
            [(34, 48), (42, 50)], [(58, 50), (66, 48)],
            [(32, 57), (40, 57)], [(60, 57), (68, 57)],
            [(35, 66), (43, 63)], [(57, 63), (65, 66)]
        ]
        for leg in legs:
            draw.line(s_pts(leg), fill=color, width=w_sub)

    return img


def generate_raster_stationery_assets(watermark_opacity=DEFAULT_WATERMARK_OPACITY):
    """Generates both 200x200 badges and 1200x1200 watermarks with 300 DPI metadata."""
    BADGES_DIR.mkdir(parents=True, exist_ok=True)
    WATERMARKS_DIR.mkdir(parents=True, exist_ok=True)

    generated_badges = {}
    generated_watermarks = {}

    for key in SVG_ICONS.keys():
        # 1. Corner Badge (200 x 200, crisp stroke, 100% opacity)
        badge_img = rasterize_icon_pillow(key, BADGE_SIZE, opacity=0.85)
        badge_path = BADGES_DIR / f"{key}_badge_200px.png"
        badge_img.save(badge_path, dpi=(DPI, DPI))
        generated_badges[key] = badge_path
        print(f"  [+] Generated Badge:     {badge_path.relative_to(BASE_DIR)} (200x200 @ 300 DPI)")

        # 2. Main Watermark (1200 x 1200, faint line art for notepad background)
        wm_img = rasterize_icon_pillow(key, WATERMARK_SIZE, opacity=watermark_opacity)
        wm_path = WATERMARKS_DIR / f"{key}_watermark_300dpi.png"
        wm_img.save(wm_path, dpi=(DPI, DPI))
        generated_watermarks[key] = wm_path
        print(f"  [+] Generated Watermark: {wm_path.relative_to(BASE_DIR)} (1200x1200 @ 300 DPI, {int(watermark_opacity*100)}% opacity)")

    return generated_badges, generated_watermarks


# ---------------------------------------------------------------------------
# Function 2: Batch Image Processor for User-Supplied Images
# ---------------------------------------------------------------------------

def process_raw_images(input_dir=INPUT_RAW_DIR, output_dir=WATERMARKS_DIR, watermark_opacity=DEFAULT_WATERMARK_OPACITY):
    """
    Scans input_raw/ for raster images (PNG, JPG, WebP, BMP, TIFF),
    center-crops them to 1:1, resizes to 1200x1200 @ 300 DPI,
    converts to duotone/greyscale line-safe watermark, and maps dark pixels to subtle opacity.
    """
    input_dir.mkdir(parents=True, exist_ok=True)
    output_dir.mkdir(parents=True, exist_ok=True)

    supported_exts = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff"}
    image_files = [f for f in input_dir.iterdir() if f.suffix.lower() in supported_exts and f.is_file()]

    if not image_files:
        print(f"  [i] No external images found in '{input_dir.relative_to(BASE_DIR)}'. (Place custom PNG/JPGs here to auto-convert to watermarks)")
        return []

    processed_files = []
    print(f"\nProcessing {len(image_files)} external raw image(s)...")

    for img_path in image_files:
        try:
            with Image.open(img_path) as raw_img:
                # 1. Convert to RGB if RGBA/P/L
                rgb_img = raw_img.convert("RGB")

                # 2. Center crop to 1:1 square
                width, height = rgb_img.size
                min_dim = min(width, height)
                left = (width - min_dim) // 2
                top = (height - min_dim) // 2
                right = left + min_dim
                bottom = top + min_dim
                cropped_img = rgb_img.crop((left, top, right, bottom))

                # 3. High-quality resize to 1200 x 1200 px
                resized_img = cropped_img.resize(WATERMARK_SIZE, Image.Resampling.LANCZOS)

                # 4. Greyscale & Contrast Enhancement for clean lines
                grey_img = ImageOps.grayscale(resized_img)
                enhancer = ImageEnhance.Contrast(grey_img)
                contrast_img = enhancer.enhance(1.8) # Crisp darks, clean lights

                # 5. Build high-quality transparent watermark:
                # Invert luminance so dark parts of image become non-zero alpha, pure white becomes 0 (transparent)
                inverted = ImageOps.invert(contrast_img)
                
                # Apply watermark opacity scaling
                alpha_data = inverted.point(lambda p: int(p * watermark_opacity))

                # Dark charcoal ink color for the watermark lines
                ink_layer = Image.new("RGBA", WATERMARK_SIZE, (40, 45, 55, 0))
                ink_layer.putalpha(alpha_data)

                # 6. Save as transparent 300 DPI PNG
                out_filename = f"user_{img_path.stem}_watermark_300dpi.png"
                out_path = output_dir / out_filename
                ink_layer.save(out_path, format="PNG", dpi=(DPI, DPI))
                processed_files.append(out_path)
                print(f"  [+] Processed User Watermark: {out_path.relative_to(BASE_DIR)} (300 DPI)")

        except Exception as e:
            print(f"  [!] Failed to process {img_path.name}: {e}")

    return processed_files


# ---------------------------------------------------------------------------
# Function 3: Data Schema Generator (50 Curated Quotes & Asset Pairings)
# ---------------------------------------------------------------------------

CURATED_QUOTES = [
    # Philosophy & Clean Code
    {"quote": "Talk is cheap. Show me the code.", "author": "Linus Torvalds", "category": "Code", "icon": "terminal", "accent": "#2563EB"},
    {"quote": "Programs must be written for people to read, and only incidentally for machines to execute.", "author": "Harold Abelson", "category": "Philosophy", "icon": "code_brackets", "accent": "#4F46E5"},
    {"quote": "Any fool can write code that a computer can understand. Good programmers write code that humans can understand.", "author": "Martin Fowler", "category": "Craftsmanship", "icon": "code_brackets", "accent": "#0891B2"},
    {"quote": "Simplicity is prerequisite for reliability.", "author": "Edsger W. Dijkstra", "category": "Architecture", "icon": "server_stack", "accent": "#059669"},
    {"quote": "First, solve the problem. Then, write the code.", "author": "John Johnson", "category": "Problem Solving", "icon": "terminal", "accent": "#D97706"},
    {"quote": "Make it work, make it right, make it fast.", "author": "Kent Beck", "category": "Strategy", "icon": "git_branch", "accent": "#DC2626"},
    {"quote": "Premature optimization is the root of all evil.", "author": "Donald Knuth", "category": "Performance", "icon": "bug_shield", "accent": "#7C3AED"},
    {"quote": "Fix the cause, not the symptom.", "author": "Steve Maguire", "category": "Debugging", "icon": "bug_shield", "accent": "#E11D48"},
    {"quote": "Before software can be reusable it first has to be usable.", "author": "Ralph Johnson", "category": "Architecture", "icon": "server_stack", "accent": "#0D9488"},
    {"quote": "One of my most productive days was throwing away 1,000 lines of code.", "author": "Ken Thompson", "category": "Minimalism", "icon": "code_brackets", "accent": "#475569"},

    # Debugging & Testing
    {"quote": "If debugging is the process of removing software bugs, then programming must be the process of putting them in.", "author": "Edsger W. Dijkstra", "category": "Debugging", "icon": "bug_shield", "accent": "#EA580C"},
    {"quote": "It’s not a bug – it’s an undocumented feature.", "author": "Anonymous", "category": "Humor", "icon": "bug_shield", "accent": "#CA8A04"},
    {"quote": "Testing leads to failure, and failure leads to understanding.", "author": "Burt Rutan", "category": "Testing", "icon": "bug_shield", "accent": "#16A34A"},
    {"quote": "Code never lies, comments sometimes do.", "author": "Ron Jeffries", "category": "Code", "icon": "code_brackets", "accent": "#2563EB"},
    {"quote": "There are only two hard things in Computer Science: cache invalidation and naming things.", "author": "Phil Karlton", "category": "Wisdom", "icon": "server_stack", "accent": "#9333EA"},
    {"quote": "Deleted code is debugged code.", "author": "Jeff Sickel", "category": "Minimalism", "icon": "code_brackets", "accent": "#0284C7"},
    {"quote": "The most effective debugging tool is still careful thought, coupled with judiciously placed print statements.", "author": "Brian Kernighan", "category": "Debugging", "icon": "terminal", "accent": "#4F46E5"},
    {"quote": "Don't comment bad code — rewrite it.", "author": "Brian Kernighan", "category": "Craftsmanship", "icon": "code_brackets", "accent": "#B91C1C"},
    {"quote": "Always code as if the guy who ends up maintaining your code will be a violent psychopath who knows where you live.", "author": "John Woods", "category": "Humor", "icon": "git_branch", "accent": "#C026D3"},
    {"quote": "Walking on water and developing software from a specification are easy if both are frozen.", "author": "Edward V. Berard", "category": "Requirements", "icon": "git_branch", "accent": "#0284C7"},

    # Architecture & Systems
    {"quote": "Good architecture makes the system easy to understand, easy to develop, easy to maintain, and easy to deploy.", "author": "Robert C. Martin", "category": "Architecture", "icon": "server_stack", "accent": "#0D9488"},
    {"quote": "Complexity is the enemy of execution.", "author": "Tony Robbins", "category": "Strategy", "icon": "server_stack", "accent": "#D97706"},
    {"quote": "The function of good software is to make the complex appear to be simple.", "author": "Grady Booch", "category": "Architecture", "icon": "server_stack", "accent": "#2563EB"},
    {"quote": "Everything should be made as simple as possible, but not simpler.", "author": "Albert Einstein", "category": "Philosophy", "icon": "terminal", "accent": "#475569"},
    {"quote": "Controlling complexity is the essence of computer programming.", "author": "Brian Kernighan", "category": "Philosophy", "icon": "code_brackets", "accent": "#4F46E5"},
    {"quote": "The best way to predict the future is to implement it.", "author": "David Heinemeier Hansson", "category": "Innovation", "icon": "git_branch", "accent": "#16A34A"},
    {"quote": "Software is a great combination between artistry and engineering.", "author": "Bill Gates", "category": "Inspiration", "icon": "terminal", "accent": "#0284C7"},
    {"quote": "The only way to go fast, is to go well.", "author": "Robert C. Martin", "category": "Quality", "icon": "git_branch", "accent": "#DC2626"},
    {"quote": "A system should be designed to build trust incrementally.", "author": "Anonymous", "category": "Architecture", "icon": "bug_shield", "accent": "#059669"},
    {"quote": "Modularity is not an option, it is a survival skill.", "author": "Anonymous", "category": "Architecture", "icon": "server_stack", "accent": "#7C3AED"},

    # Git, Collaboration & Workflows
    {"quote": "Commit early, commit often, push with confidence.", "author": "Git Proverb", "category": "Workflow", "icon": "git_branch", "accent": "#EA580C"},
    {"quote": "Branch out fearlessly, merge with clarity.", "author": "Dev Motto", "category": "Workflow", "icon": "git_branch", "accent": "#16A34A"},
    {"quote": "In open source, we feel strongly that to really do something well, you have to get a lot of people involved.", "author": "Linus Torvalds", "category": "Collaboration", "icon": "git_branch", "accent": "#2563EB"},
    {"quote": "Collaboration is the superpower of modern software development.", "author": "Anonymous", "category": "Teamwork", "icon": "git_branch", "accent": "#0D9488"},
    {"quote": "A pull request is a conversation, not just a code drop.", "author": "Dev Wisdom", "category": "Teamwork", "icon": "git_branch", "accent": "#4F46E5"},
    {"quote": "Small iterations compound into monumental transformations.", "author": "Agile Proverb", "category": "Productivity", "icon": "terminal", "accent": "#0891B2"},
    {"quote": "Keep calm and `git rebase -i`.", "author": "Git Community", "category": "Humor", "icon": "git_branch", "accent": "#9333EA"},
    {"quote": "Master your tools so your tools don't master your time.", "author": "Anonymous", "category": "Productivity", "icon": "terminal", "accent": "#D97706"},
    {"quote": "Continuous improvement is better than delayed perfection.", "author": "Mark Twain", "category": "Productivity", "icon": "git_branch", "accent": "#059669"},
    {"quote": "Ship value daily, learn relentlessly.", "author": "Dev Philosophy", "category": "Mindset", "icon": "terminal", "accent": "#2563EB"},

    # Vision, Curiosity & The Craft
    {"quote": "The computer was born to solve problems that did not exist before.", "author": "Bill Gates", "category": "Wisdom", "icon": "server_stack", "accent": "#475569"},
    {"quote": "Learning to write programs stretches your mind and helps you think better.", "author": "Bill Gates", "category": "Inspiration", "icon": "code_brackets", "accent": "#0284C7"},
    {"quote": "The most dangerous phrase in the language is, 'We've always done it this way.'", "author": "Grace Hopper", "category": "Innovation", "icon": "bug_shield", "accent": "#DC2626"},
    {"quote": "That’s the thing about people who think they hate computers. What they really hate is lousy programmers.", "author": "Larry Niven", "category": "Craftsmanship", "icon": "terminal", "accent": "#EA580C"},
    {"quote": "Computers are good at following instructions, but not at reading your mind.", "author": "Donald Knuth", "category": "Wisdom", "icon": "code_brackets", "accent": "#7C3AED"},
    {"quote": "To iterate is human, to recurse divine.", "author": "L. Peter Deutsch", "category": "Philosophy", "icon": "code_brackets", "accent": "#4F46E5"},
    {"quote": "The best error message is the one that never shows up.", "author": "Thomas Fuchs", "category": "UX & Quality", "icon": "bug_shield", "accent": "#059669"},
    {"quote": "Knowledge is power, but sharing code is empowering.", "author": "Open Source Ethos", "category": "Community", "icon": "git_branch", "accent": "#0891B2"},
    {"quote": "Craftsmanship means caring about the unseen details.", "author": "Software Craft", "category": "Craftsmanship", "icon": "server_stack", "accent": "#0D9488"},
    {"quote": "Stay curious, keep building, push the boundaries.", "author": "Developer Creed", "category": "Inspiration", "icon": "terminal", "accent": "#2563EB"}
]


def generate_quotes_and_assets_data():
    """Generates the master quotes_and_assets.json pairing quotes with asset paths."""
    dataset = []

    for idx, item in enumerate(CURATED_QUOTES, start=1):
        icon_key = item["icon"]
        entry = {
            "id": idx,
            "quote": item["quote"],
            "author": item["author"],
            "category": item["category"],
            "accent_color": item["accent"],
            "assets": {
                "icon_key": icon_key,
                "svg_path": f"assets/svg/{icon_key}.svg",
                "badge_png_200px": f"assets/badges/{icon_key}_badge_200px.png",
                "watermark_png_1200px": f"assets/watermarks/{icon_key}_watermark_300dpi.png",
                "progress_bar_svg": f"assets/progress_bars/progress_{idx:02d}.svg"
            },
            "print_specs": {
                "target_sizes": ["A5_Main_Notepad", "A7_Todo_Pad"],
                "dpi": DPI,
                "watermark_dimensions_px": f"{WATERMARK_SIZE[0]}x{WATERMARK_SIZE[1]}",
                "badge_dimensions_px": f"{BADGE_SIZE[0]}x{BADGE_SIZE[1]}"
            }
        }
        dataset.append(entry)

    with open(JSON_OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(dataset, f, indent=2, ensure_ascii=False)

    print(f"\n  [+] Generated Schema Data: {JSON_OUTPUT_PATH.relative_to(BASE_DIR)} ({len(dataset)} items)")
    return dataset


# ---------------------------------------------------------------------------
# Main Orchestrator
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description="Stationery Asset Prep & Generator for A5 / A7 Developer Notepads")
    parser.add_argument("--opacity", type=float, default=DEFAULT_WATERMARK_OPACITY, help="Opacity for watermarks (default: 0.10)")
    parser.add_argument("--stroke-color", type=str, default=DEFAULT_STROKE_COLOR, help="Hex stroke color for SVGs (default: #2D3748)")
    parser.add_argument("--skip-raw", action="store_true", help="Skip processing raw images in input_raw/")
    args = parser.parse_args()

    print("=" * 70)
    print("STATIONERY ASSET & PRINT PREPARATION AUTOMATOR")
    print("=" * 70)
    print(f"Target DPI:           {DPI} DPI")
    print(f"Watermark Dimension:  {WATERMARK_SIZE[0]}x{WATERMARK_SIZE[1]} px")
    print(f"Badge Dimension:      {BADGE_SIZE[0]}x{BADGE_SIZE[1]} px")
    print(f"Watermark Opacity:    {int(args.opacity * 100)}%")
    print("-" * 70)

    # 1. Generate clean SVGs
    print("\n[Step 1/4] Generating 5 Developer-Themed SVGs...")
    generate_svg_files(stroke_color=args.stroke_color)

    # 2. Rasterize Badges & Watermarks
    print("\n[Step 2/4] Generating High-Res Badges and Light Watermarks (300 DPI)...")
    generate_raster_stationery_assets(watermark_opacity=args.opacity)

    # Process external user images if present
    if not args.skip_raw:
        process_raw_images(watermark_opacity=args.opacity)

    # 3. Generate 50 Retro Terminal Progress Bars (Option A)
    print("\n[Step 3/4] Generating 50 Retro Terminal Progress Bars...")
    try:
        from generate_terminal_progress import batch_generate_progress_bars
        batch_generate_progress_bars(total_pages=50)
    except Exception as e:
        print(f"  [!] Progress bar generation error: {e}")

    # 4. Generate Quotes & Data Schema
    print("\n[Step 4/4] Generating 50 Curated Quotes and Asset Mapping...")
    generate_quotes_and_assets_data()

    print("\n" + "=" * 70)
    print("ALL ASSETS PREPARED SUCCESSFULLY!")
    print(f"Assets directory:   {ASSETS_DIR}")
    print(f"Data schema:        {JSON_OUTPUT_PATH}")
    print("=" * 70)


if __name__ == "__main__":
    main()
