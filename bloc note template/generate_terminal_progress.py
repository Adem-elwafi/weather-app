"""
Terminal Progress Bar SVG & Asset Generator (Dark & Light Modes)
================================================================
Generates retro CLI bootloader-inspired progress bars for stationery print templates
with pixel-perfect right alignment flush under the notepad border.
"""

from pathlib import Path

BASE_DIR = Path(__file__).parent.resolve()
OUTPUT_DIR = BASE_DIR / "assets" / "progress_bars"

THEMES = {
    "light": {
        "text_color": "#1e293b",
        "label_color": "#64748b",
        "sub_color": "#059669",
        "border_color": "#1e293b",
        "fill_color": "#1e293b",
        "empty_color": "#cbd5e1",
        "empty_opacity": 0.45
    },
    "dark": {
        "text_color": "#ffffff",
        "label_color": "#94a3b8",
        "sub_color": "#2dd4bf",
        "border_color": "#94a3b8",
        "fill_color": "#2dd4bf",
        "empty_color": "#334155",
        "empty_opacity": 0.50
    },
    "pink": {
        "text_color": "#fdf2f8",
        "label_color": "#d8a4c8",
        "sub_color": "#ff2a8d",
        "border_color": "#ec4899",
        "fill_color": "#ff2a8d",
        "empty_color": "#4d1c44",
        "empty_opacity": 0.55
    },
    "light-pink": {
        "text_color": "#701a47",
        "label_color": "#9d4872",
        "sub_color": "#db2777",
        "border_color": "#f472b6",
        "fill_color": "#db2777",
        "empty_color": "#fbcfe8",
        "empty_opacity": 0.60
    }
}


def generate_terminal_progress_svg(
    page_num: int,
    total_pages: int = 50,
    total_blocks: int = 16,
    mode: str = "light",
    use_css_vars: bool = False
) -> str:
    """
    Generates a minimalist retro terminal bootloader-style progress bar SVG
    engineered so the right edge of the percentage/meter is flush with the bounding box.
    """
    theme = THEMES.get(mode, THEMES["light"])
    
    percentage = int(round((page_num / total_pages) * 100))
    filled_blocks = int(round((page_num / total_pages) * total_blocks))
    
    # SVG ViewBox metrics: Width 160, Height 30
    view_width = 160
    view_height = 30
    
    # Right-aligned geometry:
    # Right edge = 160
    # Percentage (end-aligned at 160)
    # Right bracket ']' at x = 136
    # Frame ends at x = 133
    bar_w = 78
    bar_x = 133 - bar_w  # 55
    bar_y = 9.5
    bar_h = 8.5
    
    # Left bracket '[' at x = 48
    # 'Progress:' at x = 2
    
    block_width = (bar_w - 4) / total_blocks - 0.9
    block_gap = 0.9
    
    text_color = "var(--prog-text, " + theme["text_color"] + ")" if use_css_vars else theme["text_color"]
    label_color = "var(--prog-label, " + theme["label_color"] + ")" if use_css_vars else theme["label_color"]
    sub_color = "var(--prog-sub, " + theme["sub_color"] + ")" if use_css_vars else theme["sub_color"]
    border_color = "var(--prog-border, " + theme["border_color"] + ")" if use_css_vars else theme["border_color"]
    fill_color = "var(--prog-fill, " + theme["fill_color"] + ")" if use_css_vars else theme["fill_color"]
    empty_color = "var(--prog-empty, " + theme["empty_color"] + ")" if use_css_vars else theme["empty_color"]
    empty_opacity = theme["empty_opacity"]
    
    blocks_svg = []
    for i in range(total_blocks):
        bx = bar_x + 1.8 + i * (block_width + block_gap)
        by = bar_y + 1.6
        bw = max(1.0, block_width)
        bh = bar_h - 3.2
        
        if i < filled_blocks:
            blocks_svg.append(
                f'    <rect class="tp-block-filled" x="{bx:.2f}" y="{by:.2f}" width="{bw:.2f}" height="{bh:.2f}" fill="{fill_color}" />'
            )
        else:
            blocks_svg.append(
                f'    <rect class="tp-block-empty" x="{bx:.2f}" y="{by:.2f}" width="{bw:.2f}" height="{bh:.2f}" fill="none" stroke="{empty_color}" stroke-width="0.5" stroke-opacity="{empty_opacity}" />'
            )
    
    blocks_str = "\n".join(blocks_svg)
    pct_str = f"{percentage}%"
    page_str = f"{page_num:02d}/{total_pages:02d}"

    svg_content = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {view_width} {view_height}" width="{view_width}" height="{view_height}" fill="none">
  <style>
    .term-text {{
      font-family: 'SF Mono', 'Fira Code', 'Courier New', Menlo, Consolas, monospace;
      text-rendering: geometricPrecision;
    }}
    .tp-label {{ font-size: 5.2px; font-weight: 700; letter-spacing: 0.08em; fill: {label_color}; text-transform: uppercase; }}
    .tp-main  {{ font-size: 6.5px; font-weight: 800; letter-spacing: 0.03em; fill: {text_color}; }}
    .tp-sub   {{ font-size: 4.8px; font-weight: 600; letter-spacing: 0.05em; fill: {sub_color}; }}
  </style>

  <!-- Line 1: Header Label (Right-aligned to right border) -->
  <text x="{view_width}" y="5.8" text-anchor="end" class="term-text tp-label">SESSION: [PAGE {page_str}]</text>

  <!-- Line 2: Main Progress Bar -->
  <text x="2" y="16.5" class="term-text tp-main">Progress:</text>
  <text x="47" y="16.5" class="term-text tp-main">[</text>
  
  <!-- Dashed outer frame -->
  <rect class="tp-frame" x="{bar_x}" y="{bar_y}" width="{bar_w}" height="{bar_h}" rx="1" fill="none" stroke="{border_color}" stroke-width="0.8" stroke-dasharray="2.5,2.5" />
  
  <!-- Filled / Unfilled Blocks -->
{blocks_str}
  
  <text x="135" y="16.5" class="term-text tp-main">]</text>
  <text x="{view_width}" y="16.5" text-anchor="end" class="term-text tp-main">{pct_str}</text>

  <!-- Line 3: Terminal Cursor & Subline Accent (Right-aligned to right border) -->
  <text x="{view_width}" y="26.8" text-anchor="end" class="term-text tp-sub">&gt; buffer sync ok _</text>
</svg>"""
    return svg_content


def batch_generate_progress_bars(total_pages: int = 50):
    """Generates all 50 standalone SVG files for dark, light, pink, and light-pink modes."""
    modes = ["light", "dark", "pink", "light-pink"]
    generated_count = 0
    
    for mode in modes:
        mode_dir = OUTPUT_DIR / mode
        mode_dir.mkdir(parents=True, exist_ok=True)
        print(f"Generating {total_pages} {mode.upper()} mode retro progress bars in '{mode_dir.relative_to(BASE_DIR)}'...")
        
        for page in range(1, total_pages + 1):
            file_path = mode_dir / f"progress_{page:02d}.svg"
            svg_code = generate_terminal_progress_svg(page, total_pages=total_pages, mode=mode)
            
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(svg_code)
            generated_count += 1
            
            if mode == "light":
                root_path = OUTPUT_DIR / f"progress_{page:02d}.svg"
                with open(root_path, "w", encoding="utf-8") as f:
                    f.write(svg_code)

    print(f"[+] Successfully generated {generated_count} SVG progress bar assets across Dark, Light, Pink & Light-Pink modes.")


if __name__ == "__main__":
    batch_generate_progress_bars(total_pages=50)
